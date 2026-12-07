import { siteContent } from './site.js';

/**
 * 退換貨說明的文字。頁面（src/pages/return-policy）與伺服器 HTML 的爬蟲備援內容（middleware.ts）共用，
 * 兩邊才會一致。2026-12-08 SEO 健檢：這頁的伺服器 HTML 原本只有標題與一句說明。
 */
export interface PolicySection {
  heading: string;
  paragraphs: string[];
  steps?: string[];
  /** 步驟後的段落 */
  after?: string[];
}

export const RETURN_POLICY_NOTICE = {
  title: '收到商品的次日起 7 日內可申請退貨',
  body: `請來信 ${siteContent.companyEmail}，附上訂單編號與要退回的商品，我們會回覆後續的寄回方式。`,
};

export const RETURN_POLICY_SECTIONS: PolicySection[] = [
  {
    heading: '退貨條件',
    paragraphs: ['網路購物的商品，可在收到商品的次日起 7 日內，以退回商品或書面通知的方式解除契約，不需說明理由。7 日是猶豫期，不是試用期；請保留商品、吊牌、配件、贈品與包裝的完整狀態，並先聯絡客服。'],
  },
  {
    heading: '不適用 7 日退貨的商品',
    paragraphs: [
      '濕巾、凝膠、慕斯、噴霧與包含這些品項的組合，屬於因衛生考量而密封的個人衛生用品。依「通訊交易解除權合理例外情事適用準則」，已拆除衛生密封時不適用 7 日解除權；這類商品的商品頁與購物車都會事先告知。',
      '只拆開運送外箱不算拆除衛生密封。商品有瑕疵、寄錯或缺件時，仍可依法主張權利。內著不在此限，可依上述條件申請退貨。',
    ],
  },
  {
    heading: '運費與換貨',
    paragraphs: ['在 7 日內退貨時，退回運費由我們負擔；商品瑕疵、寄錯或缺件時，來回運費由我們負擔。目前不提供直接換貨，如需更換尺寸或款式，請退貨後重新下單。'],
  },
  {
    heading: '申請方式',
    paragraphs: [],
    steps: [
      `收到商品的次日起 7 日內，來信 ${siteContent.companyEmail}。`,
      '提供訂單編號與要退回的商品；如有瑕疵，請附上照片。',
      '客服確認適用條件與退回方式。',
      '依客服回覆的方式寄回商品，並保留寄件憑證。',
      '我們收到並檢查商品後，通知退款結果。',
    ],
    after: [`退貨寄回地址：${siteContent.registeredAddress}，收件人：${siteContent.legalName}。請先等客服回覆再寄出。${siteContent.supportSafetyNotice}`],
  },
  {
    heading: '退款',
    paragraphs: ['我們會在收到退回商品或解除契約通知的次日起 15 日內辦理退款。信用卡付款退回原付款信用卡，實際入帳時間依發卡銀行作業而定；LINE Pay 付款退回原 LINE Pay 付款方式；貨到付款、ATM 轉帳等非線上付款，客服會請您提供本人銀行帳戶，於同一期限內匯款退還。已開立的電子發票會依規定作廢或開立折讓。'],
  },
];
