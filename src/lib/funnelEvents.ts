/**
 * 購買步驟與會員事件（2026-12-01 加入）：看商品 → 加入購物車 → 前往結帳，以及註冊、登入。
 * 同時送 GA4（建議事件名稱與電子商務參數）和 PostHog，兩邊沿用各自的載入條件
 * （只在正式網域、排除內部流量；PostHog 另排除 DNT 與自動化瀏覽器）。
 * 只送商品編號、名稱、規格、價格、數量與登入方式，不送姓名、Email、電話、地址或訂單編號。
 * 任何錯誤都吞掉：分析工具不能影響購物。
 */
import { trackEvent } from './analytics';
import { capturePosthogEvent } from './posthog';

export const FUNNEL_CURRENCY = 'TWD';
/** 第三方登入（Google、Facebook）與 Email 驗證連結回到 /auth/ 頁面；這些頁面不送分析，先暫存到下一頁再送。 */
export const PENDING_AUTH_EVENT_KEY = 'lucissi_pending_auth_event';

export interface FunnelItem {
  id: string;
  name: string;
  variant?: string;
  price: number;
  quantity?: number;
}

export type AuthMethod = 'email' | 'google' | 'facebook';
export type AuthEventName = 'login' | 'sign_up';

/** Shopify 編號（gid://shopify/Product/123）只留最後的數字，和網址上的商品編號一致。 */
export function shortShopifyId(id: string): string {
  const match = /\/(\d+)$/.exec(id);
  return match ? match[1] : id;
}

function toNumber(value: unknown): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : 0;
}

function gaItem(item: FunnelItem) {
  return {
    item_id: shortShopifyId(item.id),
    item_name: item.name,
    ...(item.variant ? { item_variant: item.variant } : {}),
    price: toNumber(item.price),
    quantity: item.quantity ?? 1,
  };
}

export function cartValue(items: FunnelItem[]): number {
  return Math.round(items.reduce((sum, item) => sum + toNumber(item.price) * (item.quantity ?? 1), 0));
}

function send(name: string, gaParams: Record<string, unknown>, posthogProps: Record<string, unknown>) {
  try {
    trackEvent(name, gaParams);
  } catch {
    // 分析工具不能影響購物
  }
  try {
    capturePosthogEvent(name, posthogProps);
  } catch {
    // 分析工具不能影響購物
  }
}

function ecommerce(name: string, items: FunnelItem[], extra: Record<string, unknown> = {}) {
  const value = cartValue(items);
  const gaItems = items.map(gaItem);
  send(
    name,
    { currency: FUNNEL_CURRENCY, value, items: gaItems, ...extra },
    {
      currency: FUNNEL_CURRENCY,
      value,
      item_count: gaItems.reduce((sum, item) => sum + item.quantity, 0),
      item_ids: gaItems.map((item) => item.item_id),
      ...(gaItems.length === 1 ? { item_name: gaItems[0].item_name, item_variant: gaItems[0].item_variant } : {}),
      ...extra,
    },
  );
}

export function trackViewItem(item: FunnelItem): void {
  ecommerce('view_item', [{ ...item, quantity: 1 }]);
}

/**
 * 點文章內商品卡（2026-12-09 加入，src/domain/articleProducts.ts）。GA4 建議事件 select_item；
 * item_list_id 標出位置（article_intro 開頭結論後的一行文字連結（2026-12-17 起）、article_inline 正文中的商品卡、article_sidebar 側欄；12/9–12/10 曾有 article_early 開頭精簡卡、article_mid 中段完整卡），
 * article_handle 標出文章。
 */
export function trackSelectArticleItem(item: FunnelItem, placement: 'intro' | 'inline' | 'sidebar', articleHandle: string): void {
  ecommerce('select_item', [{ ...item, quantity: 1 }], {
    item_list_id: `article_${placement}`,
    item_list_name: articleHandle,
    article_handle: articleHandle,
  });
}

export type NavClickTarget = 'menu' | 'search' | 'cart' | 'account';

/**
 * 頂部導覽按鈕點擊（2026-12-11 手機底部懸浮列移到頂部時加入）。
 * 只送按的是哪個按鈕、手機或桌機與所在路徑，用來比較導覽的使用情形。
 */
export function trackNavClick(target: NavClickTarget, device: 'mobile' | 'desktop', pagePath: string): void {
  const props = { nav_target: target, nav_device: device, page_path: pagePath };
  send('nav_click', props, props);
}

export function trackAddToCart(item: FunnelItem): void {
  ecommerce('add_to_cart', [item]);
}

/** 已建立 Shopify 結帳、即將前往結帳頁時送出。 */
export function trackBeginCheckout(items: FunnelItem[], checkoutKind: 'member' | 'guest'): void {
  ecommerce('begin_checkout', items, { checkout_kind: checkoutKind });
}

/**
 * 購物車選擇配送方式（2026-12-04 加入，用來看出訪客卡在配送或結帳哪一步）。
 * shipping_tier：宅配為 `home:standard`、`home:sf-home`；超商取貨剛選、還沒選門市為 `pickup`，
 * 選好門市後為 `pickup:<超商>`（例如 `pickup:seven-eleven`）。不送門市名稱或地址。
 */
export function trackAddShippingInfo(items: FunnelItem[], shippingTier: string): void {
  const deliveryMethod = shippingTier.startsWith('pickup') ? 'pickup' : 'home';
  ecommerce('add_shipping_info', items, { shipping_tier: shippingTier, delivery_method: deliveryMethod });
}

/** 未登入時按下「訪客結帳」、展開 Email 與安全驗證時送出（GA4 沒有對應的建議事件，用自訂名稱）。 */
export function trackGuestCheckoutStart(items: FunnelItem[]): void {
  ecommerce('guest_checkout_start', items);
}

/** 結帳被擋在哪一步：安全驗證、送出前的欄位檢查、折扣碼檢查、建立 Shopify 購物車。 */
export type CheckoutBlockedStep = 'captcha' | 'validation' | 'discount' | 'create_cart';

export interface CheckoutBlockedDetails {
  checkoutKind: 'member' | 'guest';
  step: CheckoutBlockedStep;
  /** 固定的原因代號，例如 `captcha_error`、`email_invalid`、`api_error`。 */
  reason: string;
  /** 伺服器錯誤代碼（例如 `TURNSTILE_VERIFICATION_FAILED`）或 Turnstile 錯誤碼（例如 `600010`）。 */
  errorCode?: string;
}

const SAFE_CODE_PATTERN = /^[A-Za-z0-9_:-]{1,40}$/;

function safeCode(value: string | undefined): string | undefined {
  if (!value) return undefined;
  return SAFE_CODE_PATTERN.test(value) ? value : 'unknown';
}

/**
 * 結帳沒有成功前往 Shopify 時送出（2026-12-23 加入），用來看出顧客卡在哪一步。
 * 只送原因代號與購物車摘要，不送 Email、錯誤訊息文字或地址。
 */
export function trackCheckoutBlocked(items: FunnelItem[], details: CheckoutBlockedDetails): void {
  const errorCode = safeCode(details.errorCode);
  ecommerce('checkout_blocked', items, {
    checkout_kind: details.checkoutKind,
    block_step: details.step,
    block_reason: safeCode(details.reason) ?? 'unknown',
    ...(errorCode ? { error_code: errorCode } : {}),
  });
}

/**
 * 「留下使用心得」頁（/review，2026-12-23 加入）：查詢訂單與送出評價的結果。
 * result 為 ok 或錯誤代碼（例如 REVIEW_ORDER_NOT_FOUND）；不送訂單編號、Email 或心得內容。
 */
export function trackReviewLookup(result: string, itemCount = 0): void {
  const props = { review_result: safeCode(result) ?? 'unknown', item_count: itemCount };
  send('review_lookup', props, props);
}

export function trackReviewSubmit(result: string, rating: number, source: 'order_lookup' | 'member'): void {
  const props = { review_result: safeCode(result) ?? 'unknown', rating, review_source: source };
  send('review_submit', props, props);
}

export function trackAuthEvent(name: AuthEventName, method: AuthMethod): void {
  send(name, { method }, { method });
}

type SessionStorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function safeSessionStorage(): SessionStorageLike | undefined {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

/** 在 /auth/ 頁面登入成功時呼叫：暫存事件，跳轉到下一頁後由 flushPendingAuthEvent 送出。 */
export function queueAuthEvent(name: AuthEventName, method: AuthMethod, storage: SessionStorageLike | undefined = safeSessionStorage()): void {
  try {
    storage?.setItem(PENDING_AUTH_EVENT_KEY, JSON.stringify({ name, method }));
  } catch {
    // 無痕或封鎖儲存時不記
  }
}

const AUTH_EVENTS: readonly string[] = ['login', 'sign_up'];
const AUTH_METHODS: readonly string[] = ['email', 'google', 'facebook'];

/** 換到會送分析的頁面時呼叫：送出暫存的登入／註冊事件（只送一次）。回傳是否有送。 */
export function flushPendingAuthEvent(storage: SessionStorageLike | undefined = safeSessionStorage()): boolean {
  let raw: string | null = null;
  try {
    raw = storage?.getItem(PENDING_AUTH_EVENT_KEY) ?? null;
    if (raw) storage?.removeItem(PENDING_AUTH_EVENT_KEY);
  } catch {
    return false;
  }
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw) as { name?: unknown; method?: unknown };
    if (typeof parsed.name !== 'string' || !AUTH_EVENTS.includes(parsed.name)) return false;
    if (typeof parsed.method !== 'string' || !AUTH_METHODS.includes(parsed.method)) return false;
    trackAuthEvent(parsed.name as AuthEventName, parsed.method as AuthMethod);
    return true;
  } catch {
    return false;
  }
}
