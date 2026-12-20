import { siteContent } from './site.js';
import { promotionFirstOrderText } from './promotionGuide.js';
import type { FirstOrderOffer } from '../domain/firstOrderOffer.js';
import {
  COD_REFUSAL_RULE,
  DISPATCH_PROMISE,
  PICKUP_SIZE_SUMMARY,
  TRANSIT_PROMISE,
  formatTwd,
  hasPickupFreeTier,
  shippingFeeSummary,
  type ShippingMethods,
} from '../domain/shippingMethods.js';

/**
 * 常見問題（/faq）的問答。頁面與伺服器（middleware 的爬蟲備援內容、FAQPage 結構化資料）共用同一份，
 * 兩邊的文字才會一致（2026-12-01：AI 搜尋爬蟲不執行 JavaScript，原本完全讀不到問答）。
 *
 * 配送與運費的答案依 `shipping` 產生。頁面先用程式預設值、讀到 site_settings 後再更新；
 * 伺服器只用程式預設值，所以 site_settings 的運費改了，`src/domain/shipping.ts` 等預設值也要一起改。
 * 首單免運那題只在頁面讀到 Shopify 折扣啟用時才列出；伺服器不查折扣狀態，所以不放，避免停用後仍宣傳。
 * 這個檔案也給伺服器使用，不可引用 React 或瀏覽器專用模組。
 */
export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export const FAQ_CATEGORIES = [
  { id: 'all', name: '全部問題', icon: 'ri-question-line' },
  { id: 'order', name: '訂單相關', icon: 'ri-shopping-cart-line' },
  { id: 'product', name: '產品問題', icon: 'ri-product-hunt-line' },
  { id: 'shipping', name: '配送服務', icon: 'ri-truck-line' },
  { id: 'payment', name: '付款方式', icon: 'ri-bank-card-line' },
  { id: 'account', name: '帳戶管理', icon: 'ri-user-settings-line' },
  { id: 'return', name: '退換貨', icon: 'ri-arrow-go-back-line' },
];

export function buildFaqItems(shipping: ShippingMethods, firstOrderOffer: FirstOrderOffer | null = null): FaqItem[] {
  const pickupServices = shipping.pickupMethods.map((method) => `${method.label}（${method.service}）`).join('、');
  return [
    {
      id: '1',
      category: 'order',
      question: '如何查詢我的訂單狀態？',
      answer: '完成結帳後，已登入會員可在個人頁查看與該帳號連結的訂單與物流追蹤。網站不會顯示示範訂單；若需要人工核對，請只透過本站公告的官方客服管道提供訂單編號。'
    },
    {
      id: '2',
      category: 'order',
      question: '可以修改或取消已下的訂單嗎？',
      answer: '是否能修改或取消，取決於訂單當下的付款與出貨狀態，不保證固定 30 分鐘期限。請儘早來信 ' + siteContent.companyEmail + ' 並提供訂單編號申請；已交寄訂單需依退換貨流程辦理。'
    },
    {
      id: '3',
      category: 'product',
      question: '產品的保存期限是多久？',
      answer: '保存期限、製造日期、開封後使用期限與保存方式均以個別商品正式包裝標示為準。網站不以產品類型推測固定年限；若包裝破損、標示不清或已逾期，請勿使用。'
    },
    {
      id: '4',
      category: 'product',
      question: '如何選擇適合我的產品？',
      answer: '請依正式商品頁的用途、成分、使用方式與注意事項選擇。本站目前沒有線上肌膚檢測或醫療診斷功能；若有持續不適、懷孕、過敏史或正在接受治療，請先詢問合格醫療專業人員。'
    },
    {
      id: '5',
      category: 'shipping',
      question: '配送需要多長時間？',
      answer: `提供台灣地址的黑貓宅急便常溫宅配、順豐宅配${pickupServices ? `，以及超商取貨：${pickupServices}` : ''}。${DISPATCH_PROMISE}；${TRANSIT_PROMISE}。${pickupServices ? '超商取貨到店後會通知取件，請於期限內取件；收件人姓名須與取件時出示的證件相同。' : ''}若遇特殊節日或偏遠離島地區，配送時間可能依物流狀況略有調整。`
    },
    {
      id: '6',
      category: 'shipping',
      question: '配送費用如何計算？',
      answer: `運費依配送方式計算：${shippingFeeSummary(shipping)}。${hasPickupFreeTier(shipping) ? `超商取貨單筆商品金額滿 ${formatTwd(shipping.pickupFreeShippingThreshold)}、宅配單筆商品金額滿 ${formatTwd(shipping.freeShippingThreshold)} 免運。` : `單筆商品金額滿 ${formatTwd(shipping.freeShippingThreshold)} 免運，任何配送方式皆適用。`}${shipping.pickupMethods.length ? `超商取貨包裹限${PICKUP_SIZE_SUMMARY}。` : ''}使用折扣碼時，免運資格與實際運費以結帳頁計算的結果為準。`
    },
    ...(firstOrderOffer ? [{
      id: 'first-order',
      category: 'shipping',
      question: '第一次購買有免運優惠嗎？',
      answer: `有。${promotionFirstOrderText(firstOrderOffer.minSpend)}是否為首次購物，以結帳時填寫的 Email 判斷。`
    }] : []),
    {
      id: '7',
      category: 'payment',
      question: '支援哪些付款方式？',
      answer: `可使用信用卡（Visa、Mastercard、JCB）或 LINE Pay 線上付款、ATM 轉帳，或選擇貨到付款：宅配於收件時付款，超商取貨於取件時付款。${COD_REFUSAL_RULE}`
    },
    {
      id: '8',
      category: 'payment',
      question: '付款後多久會收到確認通知？',
      answer: '訂單完成付款後，系統將即時發送訂單確認電子郵件至您的信箱，您亦可登入會員中心隨時查詢最新訂單狀態。'
    },
    {
      id: '9',
      category: 'account',
      question: '忘記密碼怎麼辦？',
      answer: '請至登入頁點選「忘記密碼」並輸入您的註冊信箱，系統將自動發送重設密碼信函。若未收到信件，請檢查垃圾郵件匣。'
    },
    {
      id: '10',
      category: 'account',
      question: '如何修改個人資料？',
      answer: '登入會員中心後，點選「個人資料」即可輕鬆修改收件姓名、聯絡電話及常用收件地址。'
    },
    {
      id: '11',
      category: 'return',
      question: '退換貨政策是什麼？',
      answer: '收到商品的次日起 7 日內可申請退貨，退回運費由我們負擔。目前不提供直接換貨，如需更換尺寸或款式，請退貨後重新下單。濕巾、凝膠、慕斯、噴霧與包含這些品項的組合，拆除衛生密封後不適用 7 日解除權，商品有瑕疵除外。7 日是猶豫期，不是試用期。'
    },
    {
      id: '12',
      category: 'return',
      question: '如何申請退換貨？',
      answer: '請在退貨前來信 ' + siteContent.companyEmail + '，提供訂單編號與要退回的商品，並保留商品、包裝與交易證明。客服確認後依回覆的方式寄回；我們會在收到退回商品或解除契約通知的次日起 15 日內辦理退款。'
    }
  ];
}
