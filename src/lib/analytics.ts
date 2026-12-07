/**
 * Google Analytics 4（2026-11-19 店主決定先加 GA4）。
 * - 評估 ID 是公開值；可用 VITE_PUBLIC_GA4_MEASUREMENT_ID 覆寫，設成 off 可整個關閉。
 * - 只在正式網域載入，預覽與本機不送資料；管理後台、登入回跳等頁面不送。
 * - 網站是單頁應用程式，所以關閉自動 page_view，改在換頁後自己送（等商品、文章頁更新標題）。
 * - 內部流量（2026-11-25）：GA4 後台以店主網路 IP 標記 traffic_type=internal，並由「Internal Traffic」資料篩選器排除。
 *   IP 會變、手機網路也不在規則內，所以另外提供裝置標記：開一次 `?ga_internal=1` 後，這個瀏覽器之後都送
 *   traffic_type=internal；`?ga_internal=0` 取消。標記存在 localStorage，清除網站資料也會一併取消。
 *   我們自己的帳號（管理員或 app_metadata.analytics_internal）登入後也會自動標記（2026-12-08，見 src/lib/internalAccount.ts）。
 * - 網址去掉查詢字串（2026-11-29）：page_location、page_referrer 只保留商品分類、UTM 與 Google 廣告點擊參數
 *   （gclid 等，GA4 歸因需要），避免訂單編號、搜尋字詞等進入 GA4。用 gtag('set') 設定，自動事件也套用。
 * 隱私權政策已說明使用 Google Analytics 與 Cookie（src/pages/privacy）。
 */

export const DEFAULT_GA4_MEASUREMENT_ID = 'G-8HKZRE72SY';
export const ANALYTICS_HOSTS = new Set(['lucissicare.com', 'www.lucissicare.com']);
/** 換頁後等多久再送 page_view，讓商品與文章頁載入資料後更新的標題被記到。 */
export const PAGE_VIEW_DELAY_MS = 800;

export const INTERNAL_TRAFFIC_PARAM = 'ga_internal';
export const INTERNAL_TRAFFIC_STORAGE_KEY = 'lucissi_ga_internal';

const EXCLUDED_PREFIXES = ['/admin', '/auth/', '/reset-password'];

/** 商品分類與行銷活動參數（UTM）不含個人資料，三個分析工具都保留；其他查詢參數一律去掉。 */
export const KEPT_QUERY_PARAMS = ['category', 'collection', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
/** GA4 另外保留 Google 廣告的點擊參數，廣告成效歸因需要。 */
const GA4_KEPT_PARAMS = [...KEPT_QUERY_PARAMS, 'gclid', 'gbraid', 'wbraid'];

/** 只保留指定參數的查詢字串（含開頭的 ?；沒有時為空字串）。 */
export function keptQuery(search: string | URLSearchParams, keep: readonly string[] = KEPT_QUERY_PARAMS): string {
  const params = typeof search === 'string' ? new URLSearchParams(search) : search;
  const kept = new URLSearchParams();
  for (const key of keep) {
    const value = params.get(key);
    if (value !== null) kept.set(key, value);
  }
  const query = kept.toString();
  return query ? `?${query}` : '';
}

/** 來源網址去掉查詢字串與 #：本站網址保留與 page_location 相同的參數，其他網站只留網域與路徑。 */
export function redactReferrer(referrer: string | undefined): string {
  if (!referrer) return '';
  try {
    const url = new URL(referrer);
    const query = isAnalyticsHost(url.hostname) ? keptQuery(url.searchParams, GA4_KEPT_PARAMS) : '';
    return `${url.origin}${url.pathname}${query}`;
  } catch {
    return '';
  }
}

type Gtag = (...args: unknown[]) => void;
type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag };

export function resolveMeasurementId(configured: string | undefined = import.meta.env.VITE_PUBLIC_GA4_MEASUREMENT_ID): string | null {
  const value = configured?.trim();
  if (value?.toLowerCase() === 'off') return null;
  const id = value || DEFAULT_GA4_MEASUREMENT_ID;
  return /^G-[A-Z0-9]{6,12}$/.test(id) ? id : null;
}

export function isAnalyticsHost(hostname: string): boolean {
  return ANALYTICS_HOSTS.has(hostname.toLowerCase());
}

export function isTrackedPath(pathname: string): boolean {
  return !EXCLUDED_PREFIXES.some((prefix) => pathname === prefix.replace(/\/$/, '') || pathname.startsWith(prefix));
}

/**
 * 依網址參數更新並回傳這個瀏覽器是否標記為內部流量。
 * 讀寫 localStorage 失敗（無痕、封鎖儲存）時只看本次網址參數。
 */
export function resolveInternalTraffic(search: string, storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined): boolean {
  const flag = new URLSearchParams(search).get(INTERNAL_TRAFFIC_PARAM);
  try {
    if (flag === '1') storage?.setItem(INTERNAL_TRAFFIC_STORAGE_KEY, '1');
    else if (flag === '0') storage?.removeItem(INTERNAL_TRAFFIC_STORAGE_KEY);
    if (flag === '1' || flag === '0') return flag === '1';
    return storage?.getItem(INTERNAL_TRAFFIC_STORAGE_KEY) === '1';
  } catch {
    return flag === '1';
  }
}

/**
 * 把這個瀏覽器標記為內部流量（我們自己的帳號登入後呼叫）。之後 GA4 送 traffic_type=internal，
 * Vercel 與 PostHog 不收；要取消一樣開 `?ga_internal=0`。回傳是否這次才標記。
 */
export function markInternalTraffic(win: AnalyticsWindow = window): boolean {
  const storage = safeLocalStorage(win);
  let marked = false;
  try {
    if (storage && storage.getItem(INTERNAL_TRAFFIC_STORAGE_KEY) !== '1') {
      storage.setItem(INTERNAL_TRAFFIC_STORAGE_KEY, '1');
      marked = true;
    }
  } catch {
    // 封鎖儲存時無法記住，仍讓這一頁的 GA4 事件帶內部流量標記
  }
  // 已載入的 GA4：之後自動送的事件（scroll、user_engagement）也帶標記
  if (loadedId && win.gtag) win.gtag('set', { traffic_type: 'internal' });
  return marked;
}

function safeLocalStorage(win: Window): Storage | undefined {
  try {
    return win.localStorage;
  } catch {
    return undefined;
  }
}

let loadedId: string | null = null;
let lastLocation: string | null = null;

/** 載入 gtag.js 並設定評估 ID；同一頁只做一次。回傳是否啟用。 */
export function initAnalytics(win: AnalyticsWindow = window, doc: Document = document): boolean {
  if (loadedId) return true;
  const id = resolveMeasurementId();
  if (!id || !isAnalyticsHost(win.location.hostname)) return false;

  win.dataLayer = win.dataLayer || [];
  // gtag 必須推入 arguments 物件，不能改成陣列
  win.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    win.dataLayer!.push(arguments);
  };
  win.gtag('js', new Date());
  // 在 config 之前設定：gtag 預設會用含查詢字串的完整網址
  win.gtag('set', {
    page_location: `${win.location.origin}${win.location.pathname ?? '/'}${keptQuery(win.location.search ?? '', GA4_KEPT_PARAMS)}`,
    page_referrer: redactReferrer(doc.referrer),
  });
  const internal = resolveInternalTraffic(win.location.search ?? '', safeLocalStorage(win));
  win.gtag('config', id, internal ? { send_page_view: false, traffic_type: 'internal' } : { send_page_view: false });

  const script = doc.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  doc.head.appendChild(script);
  loadedId = id;
  return true;
}

export function trackPageView(pathname: string, search: string, win: AnalyticsWindow = window, doc: Document = document): void {
  if (!loadedId || !win.gtag || !isTrackedPath(pathname)) return;
  const query = keptQuery(search, GA4_KEPT_PARAMS);
  const pageLocation = `${win.location.origin}${pathname}${query}`;
  // 站內換頁的來源是上一頁（已去掉查詢字串）；第一頁用瀏覽器提供的來源網址
  const pageReferrer = lastLocation ?? redactReferrer(doc.referrer);
  lastLocation = pageLocation;
  win.gtag('set', { page_location: pageLocation, page_referrer: pageReferrer });
  const internal = resolveInternalTraffic('', safeLocalStorage(win));
  win.gtag('event', 'page_view', {
    page_location: pageLocation,
    page_referrer: pageReferrer,
    page_path: `${pathname}${query}`,
    page_title: doc.title,
    ...(internal ? { traffic_type: 'internal' } : {}),
  });
}

/**
 * 送出自訂事件（購買步驟、登入註冊，見 src/lib/funnelEvents.ts）。GA4 沒載入時不送。
 * 內部流量明確帶 traffic_type=internal：事件不經過 config 的設定也一樣能被 GA4 篩掉。
 * 明確帶目前頁面網址（去掉查詢字串）：站內換頁後 page_view 要等 PAGE_VIEW_DELAY_MS 才更新 page_location，
 * 商品頁很快載完時 view_item 會比 page_view 早送，不帶的話會記成上一頁。
 */
export function trackEvent(name: string, params: Record<string, unknown> = {}, win: AnalyticsWindow = window): boolean {
  if (!loadedId || !win.gtag) return false;
  const internal = resolveInternalTraffic('', safeLocalStorage(win));
  const pageLocation = `${win.location.origin}${win.location.pathname ?? '/'}${keptQuery(win.location.search ?? '', GA4_KEPT_PARAMS)}`;
  const payload = { ...params, page_location: pageLocation };
  win.gtag('event', name, internal ? { ...payload, traffic_type: 'internal' } : payload);
  return true;
}

/** 測試用：重設載入狀態。 */
export function resetAnalyticsForTest(): void {
  loadedId = null;
  lastLocation = null;
}
