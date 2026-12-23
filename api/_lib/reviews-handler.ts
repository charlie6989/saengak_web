/**
 * POST /api/reviews（2026-12-23，docs/REVIEWS_BUYER_PLAN.md）
 * Vercel Hobby 函式數量已滿，經 vercel.json 改寫到 api/shopify/discounts.ts?resource=reviews。
 *
 * - action: 'lookup'：訂單編號＋結帳 Email＋Turnstile，查已出貨訂單，回傳商品與 30 分鐘有效的 token。
 * - action: 'submit'：帶 lookup 的 token 送出一件商品的評價（不用登入）。
 * - action: 'submit_member'：會員中心送出，帶 Supabase 登入 token（Authorization: Bearer）。
 *
 * 實際比對與寫入在資料庫函式 lookup_review_order／submit_order_review（只有 service_role 能呼叫）。
 * 評價一律待審核。回應不含 Email；查不到、未出貨、Email 不符都回同一個代碼。
 */
import { createHash, createHmac } from 'node:crypto';
import {
  REVIEW_LOOKUP_TURNSTILE_ACTION,
  maskEmailForDisplay,
  normalizeOrderNumber,
  normalizeReviewEmail,
  reviewCommentProblem,
  sanitizeReviewerName,
  type ReviewableOrderItem,
} from '../../src/domain/buyerReviews.js';
import { getClientIp, jsonResponse, timingSafeStringEqual } from './security.js';
import { getSupabaseAdminClient } from './supabase-admin.js';
import { getTurnstileSecretKey, parseTurnstileToken, verifyTurnstileToken } from './turnstile.js';

const TOKEN_TTL_MS = 30 * 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RpcResult = { status?: string; orderId?: string; orderNumber?: string; items?: ReviewableOrderItem[] };

interface RpcClient {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }>;
  auth: { getUser: (token: string) => PromiseLike<{ data: { user: { id: string; email?: string | null } | null } | null; error: unknown }> };
}

export interface ReviewsDeps {
  db: RpcClient | null;
  /** 簽 token 與雜湊 IP 用的金鑰（伺服器端，不會送到前台）。 */
  secret: string | null;
  verifyTurnstile: typeof verifyTurnstileToken;
  turnstileConfigured: boolean;
  now: () => number;
}

function secretFromEnvironment(env: Record<string, string | undefined> = process.env): string | null {
  const base = env.REVIEW_TOKEN_SECRET?.trim() || env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return base ? `review-token-v1:${base}` : null;
}

export function reviewsDepsFromEnvironment(): ReviewsDeps {
  return {
    db: getSupabaseAdminClient() as unknown as RpcClient | null,
    secret: secretFromEnvironment(),
    verifyTurnstile: verifyTurnstileToken,
    turnstileConfigured: Boolean(getTurnstileSecretKey()),
    now: () => Date.now(),
  };
}

function base64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

interface TokenPayload {
  /** 訂單 UUID */
  o: string;
  /** 沒填暱稱時的顯示名稱（遮蔽後的 Email） */
  n: string;
  /** 到期時間（毫秒） */
  e: number;
}

export function signReviewToken(payload: TokenPayload, secret: string): string {
  const body = base64url(JSON.stringify(payload));
  const signature = base64url(createHmac('sha256', secret).update(body).digest());
  return `${body}.${signature}`;
}

export function verifyReviewToken(token: unknown, secret: string, now: number): TokenPayload | 'expired' | null {
  if (typeof token !== 'string' || token.length > 1024) return null;
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra !== undefined) return null;
  const expected = base64url(createHmac('sha256', secret).update(body).digest());
  if (!timingSafeStringEqual(signature, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) as TokenPayload;
    if (typeof payload.o !== 'string' || !UUID_PATTERN.test(payload.o) || typeof payload.n !== 'string' || typeof payload.e !== 'number') {
      return null;
    }
    return payload.e < now ? 'expired' : payload;
  } catch {
    return null;
  }
}

function hashIp(ip: string, secret: string): string {
  return createHash('sha256').update(`${secret}:ip:${ip}`).digest('hex').slice(0, 32);
}

function fail(code: string, status: number, headers: Record<string, string>): Response {
  return jsonResponse({ error: code, code }, { status, headers });
}

function parseRating(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5 ? value : null;
}

function parseComment(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const comment = value.trim();
  return reviewCommentProblem(comment) ? null : comment;
}

function submitResponse(result: RpcResult | null, headers: Record<string, string>): Response {
  switch (result?.status) {
    case 'ok':
      return jsonResponse({ status: 'ok' }, { status: 200, headers });
    case 'already_reviewed':
      return fail('REVIEW_ALREADY_SUBMITTED', 409, headers);
    case 'not_eligible':
      return fail('REVIEW_NOT_ELIGIBLE', 409, headers);
    case 'not_found':
      return fail('REVIEW_ORDER_NOT_FOUND', 404, headers);
    case 'invalid':
      return fail('REVIEW_INVALID_INPUT', 400, headers);
    default:
      return fail('REVIEW_UNAVAILABLE', 503, headers);
  }
}

async function callRpc(db: RpcClient, fn: string, args: Record<string, unknown>): Promise<RpcResult | null> {
  const { data, error } = await db.rpc(fn, args);
  if (error || !data || typeof data !== 'object') {
    if (error) console.error(`${fn} failed`, error instanceof Error ? error.message : 'rpc error');
    return null;
  }
  return data as RpcResult;
}

export async function handleReviewsRequest(
  request: Request,
  corsHeaders: Record<string, string>,
  deps: ReviewsDeps = reviewsDepsFromEnvironment(),
): Promise<Response> {
  if (request.method !== 'POST') return fail('METHOD_NOT_ALLOWED', 405, corsHeaders);
  const { db, secret } = deps;
  if (!db || !secret) return fail('REVIEW_UNAVAILABLE', 503, corsHeaders);

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const action = body?.action;

  if (action === 'lookup') {
    const orderNumber = normalizeOrderNumber(body?.orderNumber);
    const email = normalizeReviewEmail(body?.email);
    const turnstileToken = parseTurnstileToken(body?.turnstileToken);
    if (!orderNumber || !email || !turnstileToken) return fail('REVIEW_INVALID_INPUT', 400, corsHeaders);
    if (!deps.turnstileConfigured) return fail('TURNSTILE_UNAVAILABLE', 503, corsHeaders);

    const hasForwardedIp = Boolean(request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'));
    const ip = getClientIp(request);
    const verification = await deps.verifyTurnstile(turnstileToken, {
      remoteIp: hasForwardedIp ? ip : undefined,
      expectedAction: REVIEW_LOOKUP_TURNSTILE_ACTION,
    });
    if (verification === 'unavailable') return fail('TURNSTILE_UNAVAILABLE', 503, corsHeaders);
    if (verification === 'rejected') return fail('TURNSTILE_VERIFICATION_FAILED', 403, corsHeaders);

    const result = await callRpc(db, 'lookup_review_order', {
      p_order_number: orderNumber,
      p_email: email,
      p_ip_hash: hashIp(ip, secret),
    });
    if (result?.status === 'rate_limited') return fail('REVIEW_RATE_LIMITED', 429, corsHeaders);
    if (result?.status === 'not_found' || result?.status === 'invalid') return fail('REVIEW_ORDER_NOT_FOUND', 404, corsHeaders);
    if (result?.status !== 'ok' || !result.orderId || !UUID_PATTERN.test(result.orderId)) {
      return fail('REVIEW_UNAVAILABLE', 503, corsHeaders);
    }
    const token = signReviewToken({ o: result.orderId, n: maskEmailForDisplay(email), e: deps.now() + TOKEN_TTL_MS }, secret);
    return jsonResponse({
      orderNumber: result.orderNumber ?? orderNumber,
      items: Array.isArray(result.items) ? result.items : [],
      token,
    }, { status: 200, headers: corsHeaders });
  }

  if (action === 'submit') {
    const payload = verifyReviewToken(body?.token, secret, deps.now());
    if (payload === 'expired') return fail('REVIEW_TOKEN_EXPIRED', 401, corsHeaders);
    if (!payload) return fail('REVIEW_INVALID_INPUT', 400, corsHeaders);
    const orderItemId = typeof body?.orderItemId === 'string' && UUID_PATTERN.test(body.orderItemId) ? body.orderItemId : null;
    const rating = parseRating(body?.rating);
    const comment = parseComment(body?.comment);
    if (!orderItemId || !rating || !comment) return fail('REVIEW_INVALID_INPUT', 400, corsHeaders);

    const result = await callRpc(db, 'submit_order_review', {
      p_order_id: payload.o,
      p_order_item_id: orderItemId,
      p_rating: rating,
      p_comment: comment,
      p_reviewer_name: sanitizeReviewerName(body?.reviewerName) ?? payload.n,
      p_source: 'order_lookup',
      p_user_id: null,
    });
    return submitResponse(result, corsHeaders);
  }

  if (action === 'submit_member') {
    const accessToken = request.headers.get('Authorization')?.match(/^Bearer\s+(\S+)$/)?.[1];
    if (!accessToken) return fail('MEMBER_LOGIN_REQUIRED', 401, corsHeaders);
    const { data, error } = await db.auth.getUser(accessToken);
    const user = data?.user;
    if (error || !user?.id) return fail('MEMBER_LOGIN_REQUIRED', 401, corsHeaders);

    const orderId = typeof body?.orderId === 'string' && UUID_PATTERN.test(body.orderId) ? body.orderId : null;
    const orderItemId = typeof body?.orderItemId === 'string' && UUID_PATTERN.test(body.orderItemId) ? body.orderItemId : null;
    const rating = parseRating(body?.rating);
    const comment = parseComment(body?.comment);
    if (!orderId || !orderItemId || !rating || !comment) return fail('REVIEW_INVALID_INPUT', 400, corsHeaders);

    const email = normalizeReviewEmail(user.email ?? '');
    const result = await callRpc(db, 'submit_order_review', {
      p_order_id: orderId,
      p_order_item_id: orderItemId,
      p_rating: rating,
      p_comment: comment,
      p_reviewer_name: sanitizeReviewerName(body?.reviewerName) ?? (email ? maskEmailForDisplay(email) : null),
      p_source: 'member',
      p_user_id: user.id,
    });
    return submitResponse(result, corsHeaders);
  }

  return fail('REVIEW_INVALID_INPUT', 400, corsHeaders);
}
