/**
 * 優惠頁固定的說明文字（使用步驟、使用須知）。頁面（src/pages/promotion）與伺服器 HTML 的爬蟲備援內容（middleware.ts）共用。
 * 活動與優惠券本身每次從 Supabase 讀，不放進伺服器 HTML。
 */
import { formatTwd } from '../domain/shippingMethods.js';

export const PROMOTION_FREE_SHIPPING_HEADING = '自動免運，不必領券';
export const promotionFreeShippingText = (rule: string) => `${rule}，結帳頁自動計算運費。使用折扣碼時，免運資格以折扣後的商品金額計算。`;
/** 首單免運最短的說法：手機公告列用。以下三句都只在 Shopify 折扣啟用時使用。 */
export const firstOrderRule = (minSpend: number) => `首次購物${minSpend > 0 ? `滿 ${formatTwd(minSpend)} ` : ''}免運`;
/** 首單免運一句話說明：公告列、商品頁、文章頁商品區與下面的完整說明共用。 */
export const firstOrderSummary = (minSpend: number) => `${firstOrderRule(minSpend)}，不用註冊`;
/** 首單免運完整說明：優惠頁（接在自動免運說明之前）、常見問題與 llms.txt 共用。 */
export const promotionFirstOrderText = (minSpend: number) => `${firstOrderSummary(minSpend)}，購物車自動套用；宅配與超商取貨皆適用，每人一次，不與其他折扣碼併用。`;

export const PROMOTION_STEPS_HEADING = '輕鬆享受折扣 3 步驟';
export const PROMOTION_STEPS_INTRO = '簡單三步，將質感好物以最優價格帶入您的日常。';
export const PROMOTION_STEPS = [
  { title: '登入領券歸戶', description: '註冊或登入 LUCISSI CARE 會員，在本頁面點擊「立即領券歸戶」，票券立即綁定至您的個人中心。' },
  { title: '挑選商品加入購物車', description: '瀏覽各項專屬嚴選商品，系統將即時提示滿額門檻與免運進度。' },
  { title: '結帳自動套用折抵', description: '於購物車展開選取已歸戶的優惠券，或輸入代碼，跳轉至結帳頁即刻折抵！' },
];

export const PROMOTION_FAQ_HEADING = '優惠使用須知與常見問題';
export const PROMOTION_FAQ_INTRO = '關於折抵規則、退換貨原則與代碼使用細則。';
export const PROMOTION_FAQS = [
  {
    q: '每組優惠折扣碼可以使用幾次？',
    a: '每組折扣碼的使用次數完全依照該活動設定的「使用次數限制」即時判定：若活動設定「每位顧客限用一次」，每位會員限用乙次；若活動未設定該項限制，則不加以限制，會員在每次結帳時皆可再次重複享有折抵。若活動有設定「代碼總使用次數上限」，達到全店總限額後即停止兌換。',
  },
  {
    q: '單筆訂單可以同時使用多張優惠券嗎？',
    a: '依據該折扣碼設定的併用規則即時判定：若折扣碼設定為獨立使用，則不可與其他優惠併用；若折扣碼有開放與指定運費優惠或商品折扣組合，系統將於結帳時自動合併折抵。',
  },
  {
    q: '如何使用領取到的優惠券？',
    a: '登入會員領取優惠券後，優惠券將自動存入您的「會員中心 > 我的優惠券」。在購物車側邊欄結帳時，系統會自動列出符合門檻的可用優惠券供您直接點選，跳轉至結帳頁時將自動折抵。',
  },
  {
    q: '訂單取消或辦理退貨時，優惠券會退還嗎？',
    a: '若整筆訂單於付款前取消，系統將自動把已使用的折價券歸還至您的會員錢包，可再次使用；若為已完成付款後的退款或部分退貨，退款金額與是否歸還優惠券請洽 LINE 官方客服協助確認。',
  },
  {
    q: '免運需要領券嗎？',
    a: '不需要。運費達門檻時結帳頁會自動免運，不必輸入代碼；門檻依配送方式不同，請見本頁「免運專區」或常見問題的運費說明。使用折扣碼時，免運資格以折扣後的商品金額計算。',
  },
  {
    q: '優惠券有使用期限嗎？',
    a: '部分優惠券設有明確的有效起訖日期，請以票券卡片標示之到期日為準，已標示期限者逾期將自動失效且無法延長；標示「未設定截止日」者，實際可否使用以結帳頁為準。',
  },
];
