/**
 * 「買過就能留評價」共用規則（2026-12-23，docs/REVIEWS_BUYER_PLAN.md）。
 * 前台 /review 頁、會員中心與 API（api/_lib/reviews-handler.ts）共用，避免兩邊規則不同。
 */

export const REVIEW_COMMENT_MIN_LENGTH = 10;
export const REVIEW_COMMENT_MAX_LENGTH = 500;
export const REVIEWER_NAME_MAX_LENGTH = 20;
/** Turnstile action，伺服器比對 siteverify 回傳的 action。 */
export const REVIEW_LOOKUP_TURNSTILE_ACTION = 'review_lookup';

/** 訂單編號只取數字，「#1001」「1001」「 # 1001 」都視為同一張。 */
export function normalizeOrderNumber(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const digits = value.replace(/[^0-9]/g, '');
  if (!digits || digits.length > 10) return null;
  return `#${digits}`;
}

export function normalizeReviewEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

/** 資料庫 reviewer_name 上限 40 字（migration 20261223100000）。 */
const REVIEWER_NAME_DB_MAX_LENGTH = 40;

/** 沒填暱稱時顯示的名稱：「c***@gmail.com」；網域太長時只留「c***」，不超過資料庫上限。 */
export function maskEmailForDisplay(email: string): string {
  const [local = '', domain = ''] = email.trim().split('@');
  if (!local || !domain) return '已購買顧客';
  const masked = `${Array.from(local)[0]}***@${domain}`;
  return Array.from(masked).length <= REVIEWER_NAME_DB_MAX_LENGTH ? masked : `${Array.from(local)[0]}***`;
}

/** 暱稱：去掉前後空白與控制字元、合併連續空白，不接受 Email 或網址，最多 20 字。 */
export function sanitizeReviewerName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!name) return null;
  if (/@|https?:|www\./i.test(name)) return null;
  return Array.from(name).slice(0, REVIEWER_NAME_MAX_LENGTH).join('');
}

export type ReviewCommentProblem = 'too_short' | 'too_long';

export function reviewCommentProblem(comment: string): ReviewCommentProblem | null {
  const length = Array.from(comment.trim()).length;
  if (length < REVIEW_COMMENT_MIN_LENGTH) return 'too_short';
  if (length > REVIEW_COMMENT_MAX_LENGTH) return 'too_long';
  return null;
}

export const REVIEW_COMMENT_PROBLEM_MESSAGES: Record<ReviewCommentProblem, string> = {
  too_short: `心得至少 ${REVIEW_COMMENT_MIN_LENGTH} 個字。`,
  too_long: `心得最多 ${REVIEW_COMMENT_MAX_LENGTH} 個字。`,
};

/** /api/reviews 查詢成功時回傳的商品 */
export interface ReviewableOrderItem {
  orderItemId: string;
  productId: string;
  productName: string;
  imageUrl: string | null;
  /** 已評價時為評價狀態（pending／published／hidden／deleted），沒評價為 null */
  reviewStatus: string | null;
}

export interface ReviewLookupResult {
  orderNumber: string;
  items: ReviewableOrderItem[];
  token: string;
}

/** API 錯誤代碼對應的中文說明（前台顯示用）。 */
export const REVIEW_ERROR_MESSAGES: Record<string, string> = {
  REVIEW_ORDER_NOT_FOUND: '找不到符合的已出貨訂單。請確認訂單編號與結帳時填寫的 Email；訂單出貨後才能留下心得。',
  REVIEW_RATE_LIMITED: '查詢次數太多，請 10 分鐘後再試。',
  REVIEW_INVALID_INPUT: '請確認訂單編號、Email 與心得內容。',
  REVIEW_TOKEN_EXPIRED: '頁面停留太久，請重新查詢訂單。',
  REVIEW_ALREADY_SUBMITTED: '這件商品已經留過心得了。',
  REVIEW_NOT_ELIGIBLE: '這張訂單目前無法留下心得（可能已取消或退款）。',
  TURNSTILE_VERIFICATION_FAILED: '安全驗證沒有通過，請重新驗證後再試。',
  TURNSTILE_UNAVAILABLE: '安全驗證暫時無法使用，請稍後再試。',
  REVIEW_UNAVAILABLE: '評價服務暫時無法使用，請稍後再試。',
  MEMBER_LOGIN_REQUIRED: '請重新登入後再送出。',
};

export function reviewErrorMessage(code: string | undefined): string {
  return (code && REVIEW_ERROR_MESSAGES[code]) || '送出失敗，請稍後再試。';
}
