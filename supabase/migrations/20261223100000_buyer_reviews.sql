-- =============================================================================
-- 評價改成「買過就能留」（2026-12-23，docs/REVIEWS_BUYER_PLAN.md）
--
-- 1. product_reviews 可以沒有會員（訪客訂單），新增顯示名稱與來源。
-- 2. 前台不能再直接新增評價：原本只檢查 user_id 是自己，訂單是否屬於自己、是否已出貨
--    只在瀏覽器檢查。改由 API 以 service_role 呼叫下面兩個函式寫入。
-- 3. lookup_review_order：訂單編號＋結帳 Email 查已出貨訂單，附失敗次數限制。
-- 4. submit_order_review：檢查品項屬於訂單、訂單仍可評價後寫入待審核評價。
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. 評價欄位
-- -----------------------------------------------------------------------------
alter table public.product_reviews
  alter column user_id drop not null,
  add column if not exists reviewer_name text,
  add column if not exists source text not null default 'member';

alter table public.product_reviews
  drop constraint if exists product_reviews_reviewer_name_check,
  add constraint product_reviews_reviewer_name_check
    check (reviewer_name is null or char_length(reviewer_name) between 1 and 40),
  drop constraint if exists product_reviews_source_check,
  add constraint product_reviews_source_check
    check (source in ('member', 'order_lookup')),
  drop constraint if exists product_reviews_member_user_check,
  add constraint product_reviews_member_user_check
    check (source = 'order_lookup' or user_id is not null),
  drop constraint if exists product_reviews_comment_length_check,
  add constraint product_reviews_comment_length_check
    check (char_length(btrim(comment)) between 1 and 1000);

-- -----------------------------------------------------------------------------
-- 2. 收回前台直接新增
-- -----------------------------------------------------------------------------
drop policy if exists reviews_insert_authenticated on public.product_reviews;
revoke insert on table public.product_reviews from authenticated;

-- -----------------------------------------------------------------------------
-- 3. 查詢失敗紀錄（只存在 private，前台讀不到）
-- -----------------------------------------------------------------------------
create table if not exists private.review_lookup_attempts (
  id bigint generated always as identity primary key,
  order_number text not null,
  ip_hash text not null,
  succeeded boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists review_lookup_attempts_order_idx
  on private.review_lookup_attempts (order_number, created_at);
create index if not exists review_lookup_attempts_ip_idx
  on private.review_lookup_attempts (ip_hash, created_at);

revoke all on table private.review_lookup_attempts from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. 訂單是否可以評價：沒有取消、沒有退款，而且已出貨（Shopify 出貨狀態或任一出貨紀錄成功）
-- -----------------------------------------------------------------------------
create or replace function private.review_order_eligible(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.orders as orders
    where orders.id = p_order_id
      and coalesce(orders.status, '') not in ('cancelled', 'refunded')
      and coalesce(orders.payment_status, '') not in ('refunded', 'voided')
      and (
        lower(coalesce(orders.fulfillment_status, '')) in ('fulfilled', 'partial', 'partially_fulfilled')
        or exists (
          select 1
          from public.order_fulfillments as fulfillments
          where fulfillments.order_id = orders.id
            and lower(btrim(fulfillments.status)) in ('success', 'delivered', 'picked_up')
        )
      )
  );
$$;

revoke all on function private.review_order_eligible(uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 5. 訂單編號＋Email 查詢
--    回傳 status：ok／not_found／rate_limited／invalid。查不到與尚未出貨一律回 not_found，
--    不透露是編號、Email 還是出貨狀態不符。
-- -----------------------------------------------------------------------------
create or replace function public.lookup_review_order(
  p_order_number text,
  p_email text,
  p_ip_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_digits text := regexp_replace(coalesce(p_order_number, ''), '[^0-9]', '', 'g');
  v_number text;
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_ip text := btrim(coalesce(p_ip_hash, ''));
  v_order_failures integer;
  v_ip_failures integer;
  v_order_id uuid;
  v_order_number text;
  v_items jsonb;
begin
  if v_digits = '' or char_length(v_digits) > 10
     or v_email = '' or char_length(v_email) > 254 or position('@' in v_email) = 0
     or v_ip = '' or char_length(v_ip) > 128 then
    return jsonb_build_object('status', 'invalid');
  end if;
  v_number := '#' || v_digits;

  select
    count(*) filter (where attempts.order_number = v_number),
    count(*) filter (where attempts.ip_hash = v_ip)
  into v_order_failures, v_ip_failures
  from private.review_lookup_attempts as attempts
  where not attempts.succeeded
    and attempts.created_at > now() - interval '10 minutes'
    and (attempts.order_number = v_number or attempts.ip_hash = v_ip);

  if v_order_failures >= 5 or v_ip_failures >= 10 then
    return jsonb_build_object('status', 'rate_limited');
  end if;

  select orders.id, orders.order_number
  into v_order_id, v_order_number
  from public.orders as orders
  where orders.order_number = v_number
    and (
      exists (
        select 1
        from private.guest_order_contacts as contacts
        where contacts.order_id = orders.id
          and contacts.email_normalized = v_email
      )
      or exists (
        select 1
        from auth.users as users
        where users.id = orders.user_id
          and lower(btrim(users.email)) = v_email
      )
    )
  order by orders.created_at desc
  limit 1;

  if v_order_id is null or not private.review_order_eligible(v_order_id) then
    insert into private.review_lookup_attempts (order_number, ip_hash, succeeded)
    values (v_number, v_ip, false);
    return jsonb_build_object('status', 'not_found');
  end if;

  insert into private.review_lookup_attempts (order_number, ip_hash, succeeded)
  values (v_number, v_ip, true);
  delete from private.review_lookup_attempts
  where created_at < now() - interval '1 day';

  select coalesce(jsonb_agg(jsonb_build_object(
      'orderItemId', items.id,
      'productId', items.product_id,
      'productName', items.product_name,
      'imageUrl', items.image_url,
      'reviewStatus', reviews.status
    ) order by items.created_at, items.id), '[]'::jsonb)
  into v_items
  from public.order_items as items
  left join public.product_reviews as reviews on reviews.order_item_id = items.id
  where items.order_id = v_order_id
    and items.product_id is not null;

  return jsonb_build_object(
    'status', 'ok',
    'orderId', v_order_id,
    'orderNumber', v_order_number,
    'items', v_items
  );
end;
$$;

revoke all on function public.lookup_review_order(text, text, text) from public, anon, authenticated;
grant execute on function public.lookup_review_order(text, text, text) to service_role;

-- -----------------------------------------------------------------------------
-- 6. 寫入評價
--    p_user_id 有值時為會員中心送出：訂單必須屬於這位會員。
--    回傳 status：ok／invalid／not_found／not_eligible／already_reviewed。
-- -----------------------------------------------------------------------------
create or replace function public.submit_order_review(
  p_order_id uuid,
  p_order_item_id uuid,
  p_rating integer,
  p_comment text,
  p_reviewer_name text,
  p_source text,
  p_user_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_comment text := btrim(coalesce(p_comment, ''));
  v_name text := nullif(btrim(coalesce(p_reviewer_name, '')), '');
  v_order_user_id uuid;
  v_product_id text;
  v_review_id uuid;
begin
  if p_order_id is null or p_order_item_id is null
     or p_rating is null or p_rating < 1 or p_rating > 5
     or char_length(v_comment) < 1 or char_length(v_comment) > 1000
     or (v_name is not null and char_length(v_name) > 40)
     or p_source not in ('member', 'order_lookup')
     or (p_source = 'member' and p_user_id is null) then
    return jsonb_build_object('status', 'invalid');
  end if;

  select orders.user_id, items.product_id
  into v_order_user_id, v_product_id
  from public.order_items as items
  join public.orders as orders on orders.id = items.order_id
  where items.id = p_order_item_id
    and items.order_id = p_order_id;

  if not found or v_product_id is null
     or (p_user_id is not null and v_order_user_id is distinct from p_user_id) then
    return jsonb_build_object('status', 'not_found');
  end if;

  if not private.review_order_eligible(p_order_id) then
    return jsonb_build_object('status', 'not_eligible');
  end if;

  begin
    insert into public.product_reviews (
      user_id, order_id, order_item_id, shopify_product_id,
      rating, comment, status, reviewer_name, source
    )
    values (
      coalesce(p_user_id, v_order_user_id), p_order_id, p_order_item_id, v_product_id,
      p_rating, v_comment, 'pending', v_name, p_source
    )
    returning id into v_review_id;
  exception when unique_violation then
    return jsonb_build_object('status', 'already_reviewed');
  end;

  return jsonb_build_object('status', 'ok', 'reviewId', v_review_id);
end;
$$;

revoke all on function public.submit_order_review(uuid, uuid, integer, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.submit_order_review(uuid, uuid, integer, text, text, text, uuid) to service_role;

-- 訪客先用訂單編號留評價、之後註冊認領訂單（claim_guest_orders 會寫入 orders.user_id）：
-- 把這張訂單沒有會員的評價歸到該會員，會員中心才會顯示「已評價」而不是再讓他寫一次。
create or replace function private.attach_order_reviews_to_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.product_reviews
     set user_id = new.user_id,
         updated_at = now()
   where order_id = new.id
     and user_id is null;
  return new;
end;
$$;

revoke all on function private.attach_order_reviews_to_member() from public, anon, authenticated;

drop trigger if exists orders_attach_reviews_to_member on public.orders;
create trigger orders_attach_reviews_to_member
after update of user_id on public.orders
for each row
when (old.user_id is null and new.user_id is not null)
execute function private.attach_order_reviews_to_member();

commit;
