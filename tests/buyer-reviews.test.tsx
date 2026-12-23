import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  handleReviewsRequest,
  signReviewToken,
  verifyReviewToken,
  type ReviewsDeps,
} from '../api/_lib/reviews-handler';
import {
  maskEmailForDisplay,
  normalizeOrderNumber,
  normalizeReviewEmail,
  reviewCommentProblem,
  sanitizeReviewerName,
} from '../src/domain/buyerReviews';
import { lookupFormError, reviewStatusLabel } from '../src/pages/review/page';

const ORDER_ID = '00000000-0000-4000-8000-000000000101';
const ITEM_ID = '00000000-0000-4000-8000-000000000201';
const SECRET = 'review-token-v1:test-secret';
const NOW = Date.UTC(2026, 11, 23, 8, 0, 0);
const cors = { 'Access-Control-Allow-Origin': 'https://lucissicare.com' };

function makeDeps(overrides: Partial<ReviewsDeps> = {}, rpcResult: unknown = { status: 'ok' }) {
  const rpc = vi.fn().mockResolvedValue({ data: rpcResult, error: null });
  const getUser = vi.fn().mockResolvedValue({ data: { user: { id: 'user-1', email: 'Member@Example.com' } }, error: null });
  const deps: ReviewsDeps = {
    db: { rpc, auth: { getUser } },
    secret: SECRET,
    verifyTurnstile: vi.fn().mockResolvedValue('verified'),
    turnstileConfigured: true,
    now: () => NOW,
    ...overrides,
  };
  return { deps, rpc, getUser };
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://lucissicare.com/api/shopify/discounts?resource=reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.9', ...headers },
    body: JSON.stringify(body),
  });
}

describe('買過就能留評價：共用規則', () => {
  it('訂單編號只看數字', () => {
    expect(normalizeOrderNumber(' # 1009 ')).toBe('#1009');
    expect(normalizeOrderNumber('1009')).toBe('#1009');
    expect(normalizeOrderNumber('abc')).toBeNull();
    expect(normalizeOrderNumber(1009)).toBeNull();
  });

  it('Email 統一小寫並檢查格式', () => {
    expect(normalizeReviewEmail(' Guest@Example.COM ')).toBe('guest@example.com');
    expect(normalizeReviewEmail('not-an-email')).toBeNull();
  });

  it('沒填暱稱時只顯示 Email 第一個字與網域', () => {
    expect(maskEmailForDisplay('charlie@gmail.com')).toBe('c***@gmail.com');
    expect(maskEmailForDisplay('broken')).toBe('已購買顧客');
    const longDomain = `${'a'.repeat(40)}.example.com`;
    expect(maskEmailForDisplay(`charlie@${longDomain}`)).toBe('c***');
  });

  it('暱稱去掉標籤與多餘空白，拒絕 Email 和網址，最多 20 字', () => {
    expect(sanitizeReviewerName('  小美  <b> ')).toBe('小美 b');
    expect(sanitizeReviewerName('me@example.com')).toBeNull();
    expect(sanitizeReviewerName('https://spam.example')).toBeNull();
    expect(sanitizeReviewerName('   ')).toBeNull();
    expect(Array.from(sanitizeReviewerName('字'.repeat(30)) ?? '').length).toBe(20);
  });

  it('心得 10–500 字', () => {
    expect(reviewCommentProblem('太短')).toBe('too_short');
    expect(reviewCommentProblem('穿起來很舒服，底襠透氣')).toBeNull();
    expect(reviewCommentProblem('好'.repeat(501))).toBe('too_long');
  });
});

describe('/review 頁的小工具', () => {
  it('查詢前先檢查訂單編號、Email 與驗證', () => {
    expect(lookupFormError('', 'a@b.co', 'token')).toContain('訂單編號');
    expect(lookupFormError('#1001', 'nope', 'token')).toContain('Email');
    expect(lookupFormError('#1001', 'a@b.co', '')).toContain('安全驗證');
    expect(lookupFormError('#1001', 'a@b.co', 'token')).toBeNull();
  });

  it('已評價的商品顯示狀態', () => {
    expect(reviewStatusLabel(null)).toBeNull();
    expect(reviewStatusLabel('pending')).toContain('審核中');
    expect(reviewStatusLabel('published')).toContain('已顯示');
  });
});

describe('評價 token', () => {
  it('簽章正確且未過期才有效', () => {
    const token = signReviewToken({ o: ORDER_ID, n: 'c***@gmail.com', e: NOW + 1000 }, SECRET);
    expect(verifyReviewToken(token, SECRET, NOW)).toEqual({ o: ORDER_ID, n: 'c***@gmail.com', e: NOW + 1000 });
    expect(verifyReviewToken(token, SECRET, NOW + 2000)).toBe('expired');
    expect(verifyReviewToken(token, 'other-secret', NOW)).toBeNull();
  });

  it('改過內容的 token 無效', () => {
    const token = signReviewToken({ o: ORDER_ID, n: 'x', e: NOW + 1000 }, SECRET);
    const [, signature] = token.split('.');
    const forgedBody = Buffer.from(JSON.stringify({ o: '00000000-0000-4000-8000-000000000999', n: 'x', e: NOW + 1000 }))
      .toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(verifyReviewToken(`${forgedBody}.${signature}`, SECRET, NOW)).toBeNull();
    expect(verifyReviewToken('garbage', SECRET, NOW)).toBeNull();
  });
});

describe('POST /api/reviews', () => {
  it('lookup：驗證通過後查訂單，回傳商品與 token，不回傳 Email', async () => {
    const items = [{ orderItemId: ITEM_ID, productId: 'gid://shopify/Product/1', productName: '安全褲', imageUrl: null, reviewStatus: null }];
    const { deps, rpc } = makeDeps({}, { status: 'ok', orderId: ORDER_ID, orderNumber: '#1009', items });

    const res = await handleReviewsRequest(post({
      action: 'lookup', orderNumber: '1009', email: 'Guest@Example.com', turnstileToken: 'turnstile-token',
    }), cors, deps);

    expect(res.status).toBe(200);
    const body = await res.json() as { orderNumber: string; items: unknown[]; token: string };
    expect(body.orderNumber).toBe('#1009');
    expect(body.items).toEqual(items);
    expect(JSON.stringify(body)).not.toContain('example.com');
    expect(deps.verifyTurnstile).toHaveBeenCalledWith('turnstile-token', { remoteIp: '203.0.113.9', expectedAction: 'review_lookup' });
    const args = rpc.mock.calls[0][1];
    expect(rpc.mock.calls[0][0]).toBe('lookup_review_order');
    expect(args.p_order_number).toBe('#1009');
    expect(args.p_email).toBe('guest@example.com');
    expect(args.p_ip_hash).toMatch(/^[0-9a-f]{32}$/);
    expect(args.p_ip_hash).not.toContain('203.0.113.9');
    expect(verifyReviewToken(body.token, SECRET, NOW)).toMatchObject({ o: ORDER_ID, n: 'g***@example.com' });
  });

  it('lookup：驗證沒過不查資料庫', async () => {
    const { deps, rpc } = makeDeps({ verifyTurnstile: vi.fn().mockResolvedValue('rejected') });
    const res = await handleReviewsRequest(post({
      action: 'lookup', orderNumber: '1009', email: 'guest@example.com', turnstileToken: 'bad-token',
    }), cors, deps);
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe('TURNSTILE_VERIFICATION_FAILED');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('lookup：找不到與次數過多分別回傳代碼', async () => {
    const notFound = makeDeps({}, { status: 'not_found' });
    const res1 = await handleReviewsRequest(post({
      action: 'lookup', orderNumber: '1009', email: 'guest@example.com', turnstileToken: 't',
    }), cors, notFound.deps);
    expect(res1.status).toBe(404);
    expect((await res1.json()).code).toBe('REVIEW_ORDER_NOT_FOUND');

    const limited = makeDeps({}, { status: 'rate_limited' });
    const res2 = await handleReviewsRequest(post({
      action: 'lookup', orderNumber: '1009', email: 'guest@example.com', turnstileToken: 't',
    }), cors, limited.deps);
    expect(res2.status).toBe(429);
  });

  it('submit：用 token 裡的訂單寫入，沒填暱稱時用遮蔽 Email', async () => {
    const { deps, rpc } = makeDeps();
    const token = signReviewToken({ o: ORDER_ID, n: 'g***@example.com', e: NOW + 60_000 }, SECRET);
    const res = await handleReviewsRequest(post({
      action: 'submit', token, orderItemId: ITEM_ID, rating: 5, comment: '  穿起來很舒服，底襠透氣  ',
    }), cors, deps);

    expect(res.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith('submit_order_review', {
      p_order_id: ORDER_ID,
      p_order_item_id: ITEM_ID,
      p_rating: 5,
      p_comment: '穿起來很舒服，底襠透氣',
      p_reviewer_name: 'g***@example.com',
      p_source: 'order_lookup',
      p_user_id: null,
    });
  });

  it('submit：有填暱稱時用暱稱', async () => {
    const { deps, rpc } = makeDeps();
    const token = signReviewToken({ o: ORDER_ID, n: 'g***@example.com', e: NOW + 60_000 }, SECRET);
    await handleReviewsRequest(post({
      action: 'submit', token, orderItemId: ITEM_ID, rating: 4, comment: '穿起來很舒服，底襠透氣', reviewerName: ' 小美 ',
    }), cors, deps);
    expect(rpc.mock.calls[0][1].p_reviewer_name).toBe('小美');
  });

  it('submit：token 過期、心得太短、星數錯誤都不寫入', async () => {
    const { deps, rpc } = makeDeps();
    const expired = signReviewToken({ o: ORDER_ID, n: 'x', e: NOW - 1 }, SECRET);
    const valid = signReviewToken({ o: ORDER_ID, n: 'x', e: NOW + 60_000 }, SECRET);

    const r1 = await handleReviewsRequest(post({ action: 'submit', token: expired, orderItemId: ITEM_ID, rating: 5, comment: '穿起來很舒服，底襠透氣' }), cors, deps);
    expect((await r1.json()).code).toBe('REVIEW_TOKEN_EXPIRED');
    const r2 = await handleReviewsRequest(post({ action: 'submit', token: valid, orderItemId: ITEM_ID, rating: 5, comment: '太短' }), cors, deps);
    expect(r2.status).toBe(400);
    const r3 = await handleReviewsRequest(post({ action: 'submit', token: valid, orderItemId: ITEM_ID, rating: 0, comment: '穿起來很舒服，底襠透氣' }), cors, deps);
    expect(r3.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('submit：已評價回 409', async () => {
    const { deps } = makeDeps({}, { status: 'already_reviewed' });
    const token = signReviewToken({ o: ORDER_ID, n: 'x', e: NOW + 60_000 }, SECRET);
    const res = await handleReviewsRequest(post({ action: 'submit', token, orderItemId: ITEM_ID, rating: 5, comment: '穿起來很舒服，底襠透氣' }), cors, deps);
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe('REVIEW_ALREADY_SUBMITTED');
  });

  it('submit_member：用登入 token 找出會員，交給資料庫檢查訂單屬於本人', async () => {
    const { deps, rpc, getUser } = makeDeps();
    const res = await handleReviewsRequest(post({
      action: 'submit_member', orderId: ORDER_ID, orderItemId: ITEM_ID, rating: 5, comment: '穿起來很舒服，底襠透氣',
    }, { Authorization: 'Bearer member-access-token' }), cors, deps);

    expect(res.status).toBe(200);
    expect(getUser).toHaveBeenCalledWith('member-access-token');
    expect(rpc.mock.calls[0][1]).toMatchObject({
      p_source: 'member',
      p_user_id: 'user-1',
      p_reviewer_name: 'm***@example.com',
    });
  });

  it('submit_member：沒有登入 token 回 401', async () => {
    const { deps, rpc } = makeDeps();
    const res = await handleReviewsRequest(post({
      action: 'submit_member', orderId: ORDER_ID, orderItemId: ITEM_ID, rating: 5, comment: '穿起來很舒服，底襠透氣',
    }), cors, deps);
    expect(res.status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('伺服器沒設定金鑰或資料庫時回 503，不是 500', async () => {
    const { deps } = makeDeps({ secret: null });
    const res = await handleReviewsRequest(post({ action: 'lookup' }), cors, deps);
    expect(res.status).toBe(503);
  });

  it('只接受 POST', async () => {
    const { deps } = makeDeps();
    const res = await handleReviewsRequest(new Request('https://lucissicare.com/api/reviews'), cors, deps);
    expect(res.status).toBe(405);
  });
});

describe('接線', () => {
  it('/api/reviews 改寫到既有的 discounts 函式（不新增函式）', () => {
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as { rewrites: Array<{ source: string; destination: string }> };
    expect(vercel.rewrites).toContainEqual({ source: '/api/reviews', destination: '/api/shopify/discounts?resource=reviews' });
    const discounts = readFileSync('api/shopify/discounts.ts', 'utf8');
    expect(discounts).toContain("searchParams.get('resource') === 'reviews'");
  });

  it('會員中心與 /review 都不直接寫 product_reviews', () => {
    const lib = readFileSync('src/lib/reviews-qa.ts', 'utf8');
    expect(lib).not.toMatch(/from\('product_reviews'\)\s*\.insert/);
    const page = readFileSync('src/pages/review/page.tsx', 'utf8');
    expect(page).not.toContain('supabase');
  });

  it('migration 收回會員直接新增評價的權限', () => {
    const sql = readFileSync('supabase/migrations/20261223100000_buyer_reviews.sql', 'utf8');
    expect(sql).toContain('drop policy if exists reviews_insert_authenticated');
    expect(sql).toContain('revoke insert on table public.product_reviews from authenticated');
  });
});
