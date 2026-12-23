begin;

create extension if not exists pgtap with schema extensions;
select plan(26);

-- =============================================================================
-- 權限：前台角色不能直接寫評價，也不能呼叫查詢與寫入函式
-- =============================================================================
select ok(
  not has_table_privilege('authenticated', 'public.product_reviews', 'INSERT'),
  'members can no longer insert reviews directly'
);
select ok(
  not has_table_privilege('anon', 'public.product_reviews', 'INSERT'),
  'visitors cannot insert reviews directly'
);
select ok(
  not has_function_privilege('anon', 'public.lookup_review_order(text,text,text)', 'EXECUTE')
    and not has_function_privilege('authenticated', 'public.lookup_review_order(text,text,text)', 'EXECUTE'),
  'only the server can look up orders for reviews'
);
select ok(
  has_function_privilege('service_role', 'public.lookup_review_order(text,text,text)', 'EXECUTE'),
  'service role can look up orders for reviews'
);
select ok(
  not has_function_privilege('authenticated', 'public.submit_order_review(uuid,uuid,integer,text,text,text,uuid)', 'EXECUTE'),
  'members cannot call the review writer directly'
);
select ok(
  not has_table_privilege('anon', 'private.review_lookup_attempts', 'SELECT')
    and not has_table_privilege('authenticated', 'private.review_lookup_attempts', 'SELECT'),
  'lookup attempts are not readable through PostgREST roles'
);

-- =============================================================================
-- 測試資料：已出貨訪客訂單、未出貨訂單、已取消訂單、會員訂單
-- =============================================================================
insert into auth.users (id, email, email_confirmed_at)
values
  ('00000000-0000-4000-8000-0000000000a1', 'Member@Example.test', now()),
  ('00000000-0000-4000-8000-0000000000a2', 'other@example.test', now());

insert into public.orders (id, order_number, total_amount, status, payment_status, fulfillment_status, checkout_kind, user_id)
values
  ('00000000-0000-4000-8000-000000000101', '#2001', 228, 'paid', 'paid', 'fulfilled', 'guest', null),
  ('00000000-0000-4000-8000-000000000102', '#2002', 57, 'paid', 'paid', 'unfulfilled', 'guest', null),
  ('00000000-0000-4000-8000-000000000103', '#2003', 57, 'cancelled', 'refunded', 'fulfilled', 'guest', null),
  ('00000000-0000-4000-8000-000000000104', '#2004', 89, 'paid', 'paid', 'unfulfilled', 'member', '00000000-0000-4000-8000-0000000000a1');

insert into private.guest_order_contacts (order_id, email_normalized)
values
  ('00000000-0000-4000-8000-000000000101', 'guest@example.test'),
  ('00000000-0000-4000-8000-000000000102', 'guest@example.test'),
  ('00000000-0000-4000-8000-000000000103', 'guest@example.test');

-- 會員訂單 Shopify 出貨狀態還沒更新，但出貨紀錄已成功
insert into public.order_fulfillments (order_id, shopify_fulfillment_gid, status, shopify_created_at, shopify_updated_at)
values ('00000000-0000-4000-8000-000000000104', 'gid://shopify/Fulfillment/1', 'success', now(), now());

insert into public.order_items (id, order_id, product_id, product_name, quantity, price)
values
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000101', 'gid://shopify/Product/7811245015107', '冰絲無痕平口安全褲', 4, 57),
  ('00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000101', 'gid://shopify/Product/7828435107907', '私密淨化凝膠', 1, 89),
  ('00000000-0000-4000-8000-000000000203', '00000000-0000-4000-8000-000000000102', 'gid://shopify/Product/7811245015107', '冰絲無痕平口安全褲', 1, 57),
  ('00000000-0000-4000-8000-000000000204', '00000000-0000-4000-8000-000000000104', 'gid://shopify/Product/7828435107907', '私密淨化凝膠', 1, 89);

-- =============================================================================
-- 查詢
-- =============================================================================
select is(
  public.lookup_review_order(' 2001 ', ' Guest@Example.TEST ', 'ip-a') ->> 'status',
  'ok',
  'order number without # and email with different case and spaces find the shipped guest order'
);
select is(
  jsonb_array_length(public.lookup_review_order('#2001', 'guest@example.test', 'ip-a') -> 'items'),
  2,
  'lookup lists every product in the order'
);
select is(
  public.lookup_review_order('#2001', 'someone@example.test', 'ip-b') ->> 'status',
  'not_found',
  'a different email does not find the order'
);
select is(
  public.lookup_review_order('#2002', 'guest@example.test', 'ip-b') ->> 'status',
  'not_found',
  'an order that has not shipped is reported as not found'
);
select is(
  public.lookup_review_order('#2003', 'guest@example.test', 'ip-b') ->> 'status',
  'not_found',
  'a cancelled order is reported as not found'
);
select is(
  public.lookup_review_order('#2004', 'member@example.test', 'ip-c') ->> 'status',
  'ok',
  'a member order is found by the account email once a fulfillment succeeded'
);
select is(
  public.lookup_review_order('abc', 'guest@example.test', 'ip-c') ->> 'status',
  'invalid',
  'an order number without digits is invalid'
);

-- 同一張訂單 10 分鐘內失敗 5 次後鎖住（ip-b 已失敗 3 次，另一張訂單算在 ip 上）
select public.lookup_review_order('#2001', 'x1@example.test', 'ip-d');
select public.lookup_review_order('#2001', 'x2@example.test', 'ip-e');
select public.lookup_review_order('#2001', 'x3@example.test', 'ip-f');
select public.lookup_review_order('#2001', 'x4@example.test', 'ip-g');
select is(
  public.lookup_review_order('#2001', 'guest@example.test', 'ip-h') ->> 'status',
  'rate_limited',
  'five failed attempts on one order lock it for a while, even with the right email'
);

-- =============================================================================
-- 寫入
-- =============================================================================
select is(
  public.submit_order_review(
    '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000201',
    5, '  很舒服，底襠透氣  ', '小美', 'order_lookup', null
  ) ->> 'status',
  'ok',
  'a guest can review a product from a shipped order'
);
select results_eq(
  $$ select user_id is null, status, comment, reviewer_name, source, shopify_product_id
     from public.product_reviews where order_item_id = '00000000-0000-4000-8000-000000000201' $$,
  $$ values (true, 'pending'::text, '很舒服，底襠透氣'::text, '小美'::text, 'order_lookup'::text, 'gid://shopify/Product/7811245015107'::text) $$,
  'guest reviews wait for moderation with a trimmed comment and the product from the order'
);
select is(
  public.submit_order_review(
    '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000201',
    4, '再寫一次', null, 'order_lookup', null
  ) ->> 'status',
  'already_reviewed',
  'each product line can only be reviewed once'
);
select is(
  public.submit_order_review(
    '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000204',
    5, '不屬於這張訂單', null, 'order_lookup', null
  ) ->> 'status',
  'not_found',
  'a product line from another order is rejected'
);
select is(
  public.submit_order_review(
    '00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000203',
    5, '還沒出貨', null, 'order_lookup', null
  ) ->> 'status',
  'not_eligible',
  'a product from an order that has not shipped cannot be reviewed'
);
select is(
  public.submit_order_review(
    '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000202',
    6, '星數錯誤', null, 'order_lookup', null
  ) ->> 'status',
  'invalid',
  'ratings outside 1-5 are rejected'
);
select is(
  public.submit_order_review(
    '00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000204',
    5, '別人的訂單', null, 'member', '00000000-0000-4000-8000-0000000000a2'
  ) ->> 'status',
  'not_found',
  'a member cannot review another member''s order'
);
select is(
  public.submit_order_review(
    '00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000204',
    4, '好用', null, 'member', '00000000-0000-4000-8000-0000000000a1'
  ) ->> 'status',
  'ok',
  'a member can review their own shipped order'
);
select is(
  (public.lookup_review_order('#2004', 'member@example.test', 'ip-z') -> 'items' -> 0 ->> 'reviewStatus'),
  'pending',
  'lookup shows that a product has already been reviewed'
);
select throws_ok(
  $$ insert into public.product_reviews (order_id, order_item_id, shopify_product_id, rating, comment, source)
     values ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000202', 'x', 5, 'ok', 'member') $$,
  '23514',
  null,
  'member reviews must name the member'
);

-- 訪客先留評價、之後註冊認領訂單：評價歸到會員
update public.orders
   set user_id = '00000000-0000-4000-8000-0000000000a2', guest_claimed_at = now()
 where id = '00000000-0000-4000-8000-000000000101';
select is(
  (select count(*)::int from public.product_reviews
    where order_id = '00000000-0000-4000-8000-000000000101' and user_id = '00000000-0000-4000-8000-0000000000a2'),
  1,
  'claiming a guest order attaches its earlier reviews to the member'
);
select is(
  public.submit_order_review(
    '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000201',
    5, '認領後再寫一次', null, 'member', '00000000-0000-4000-8000-0000000000a2'
  ) ->> 'status',
  'already_reviewed',
  'the member cannot review the same product again after claiming'
);

select * from finish();
rollback;
