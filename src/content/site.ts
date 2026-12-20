export const siteContent = {
  brandName: 'LUCISSI CARE',
  legalName: '拜悠衣品有限公司',
  taxId: '90014835',
  registeredAddress: '新北市汐止區長興街1段14號',
  // 結構化資料（Organization.address）用的分欄地址；合起來必須等於 registeredAddress。郵遞區號與 lucissi.com 相同。
  postalAddress: { region: '新北市', locality: '汐止區', street: '長興街1段14號', postalCode: '221', country: 'TW' },
  companyEmail: 'service@lucissi.com',
  lineOfficialId: '@lucissi',
  lineAddFriendUrl: 'https://line.me/R/ti/p/@lucissi',
  supportContact: '如需協助，請來信 service@lucissi.com，並附上訂單編號與問題說明。',
  supportSafetyNotice: '為保護您的帳戶安全，請勿向任何人提供信用卡卡號、簡訊驗證碼或付款密碼。',
  contentReviewedAt: '2026年11月7日',
  // 隱私權政策 2026-11-09 依店主決定新增訪客結帳資料與保存說明；其他政策頁仍沿用 contentReviewedAt。
  privacyUpdatedAt: '2026年12月20日',
  // 條款頁 2026-11-19 改寫結帳相關 4 句，不再提服務商名稱（服務商列於隱私權政策）。
  termsUpdatedAt: '2026年11月19日',
} as const;
