# 項目記憶

## Shopify 內建店面刻意開放（2027-01-01）

- CARE Shopify 內建店面（`gh2xgs-zf.myshopify.com`，Online Store 通路）不設密碼保護是店主 2027-01-01 的決定，維持開放、不要上鎖。當日 Admin `onlineStore.passwordProtection.enabled=false`。舊文件若寫「線上商店有密碼保護」或以「店面上鎖」為前提，以本條為準。官網 lucissicare.com 仍從 Storefront API 讀商品，與內建店面是否上鎖無關。

## 物流與金流比照 LUCISSI 的長期規則（2026-11-17）

- 店主決定 CARE 的物流與金流一律比照 LUCISSI website（`LUCISSI_website` `config/brands/lucissi.manifest.json` 的 `shippingDisplay`、`purchaseBlock`）。LUCISSI 改了運費、方式或付款，CARE 要跟著改。
- 配送方式、運費、Shopify 運費名稱、出貨時效與付款文字的單一來源是 `src/domain/shippingMethods.ts`；label 必須等於 Shopify 運費名稱（建立結帳時依名稱預選，ShipAny 規則、Shipy、Flow 也用完整名稱比對）。正式運費可由 `site_settings`（`default_shipping_fee`、`sf_home_shipping_fee`、`pickup_shipping_fee`、`free_shipping_threshold`、`pickup_free_shipping_threshold`）覆寫。
- 付款：信用卡（Visa、Mastercard、JCB）、LINE Pay（2026-11-18 開通，TapPay 商家 `charlieliu0809_00001`、MGID 備援收單、Shopify Line Pay 供應商啟用）、ATM 轉帳（TapPay）、貨到付款。ATM 是比照 LUCISSI 的唯一例外：2026-11-17 店主先選停用，同日改為保留，因此網站文字加回 ATM、`verify:content` 不再封鎖「ATM 轉帳」。Shopify TapPay 卡別只開 Visa、Mastercard、JCB（2026-11-18 關掉 AmEx、銀聯，與網站文字一致）。超商取貨的顧客文字不寫承運服務名稱，SiteGiant／綠界上線後再決定是否加回。
- 商品重量（2026-11-18 補上）：Shopify 規格重量是估算值，含商品包裝、不含出貨外箱。一般內褲 40 g；生理褲和安全褲 50 g；運動內衣 100 g；保養品依容量估算。新商品上架時要一起填重量，因為綠界和 ShipAny 運單要用。三個套裝組合的重量欄無法編輯，讀回為 0。完整表格見 `docs/PROJECT_STATUS.md`「商品重量補上」。
- 拒收停權：Shopify 訂單標籤「拒收」「未取件」累計 2 筆停止購買（`src/domain/purchaseBlock.ts`、`api/_lib/purchase-block.ts`）。CARE 另存訂單 Email，以便建立結帳時擋下；檢查放在訪客 Turnstile 驗證之後，查詢失敗時放行。拒收紀錄依訂單 `updated_at` 排序（`order_refusal_versions`），晚到或重送的舊快照不能新增或移除拒收，也不能觸發取消。Shopify 接受 `orderCancel` 只代表排入背景工作，所以先記 `cancel_pending`；要等訂單 webhook 帶 `cancelled_at` 才記 `cancelled`（不可被改回）。PR #121 Codex 審查意見，2026-11-17。
- 超商取貨由 SiteGiant 開綠界 C2C 運單（店主 11-17 決定比照，11-18 決定全部改綠界：SiteGiant 綠界物流已啟用、3 條超商 COD Flow 已停用；店主要求貨到付款全自動標記已付款：黑貓、順豐宅配各有 Flow 自動標記，超商暫手動，全自動方案見 `docs/COD_AUTO_PAID_PLAN.md`；正式切換步驟見 `docs/LOGISTICS_PAYMENTS_PLAN.md`）；門市清單仍取自 ShipAny；ShipAny 超商規則保留（黑貓規則無條件，刪除會讓超商單套黑貓），超商單的順豐草稿不要確認。
- 外部系統比對運費名稱的位置（改名時要一起改，2026-11-17 回讀）：Shopify 運費（Domestic 台灣）、Shipy 隱藏規則、Shopify Flow COD 條件、ShipAny CARE 設定檔 `shopify-gh2xgs-zf` 規則（「包括」是清單完全相符）。ShipAny 規則順序：全家店到店 → 7-11店取（順豐）→ 宅配（順豐，包括「順豐宅配」）→ 萊爾富店取（順豐）→ 宅配（黑貓常溫，無條件、當備援）。超商規則與三個超商 COD Flow 要等 SiteGiant／綠界上線後才移除或停用。
- Migration 檔名要等於正式資料庫套用時的版本號（例如 `20261117124456`、`20261117125105`），套用後若不同就改檔名。

## SEO 架構的長期規則（2026-11-17）

- 路由表在 `src/lib/seo.ts`（`seoForLocation`）：每個公開路由的標題、說明、robots、canonical。伺服器與瀏覽器共用；新增路由要登記，否則 middleware 回 404。不收錄：會員／登入／訂單查詢／後台為 `noindex,nofollow`；`/products` 帶 q、query、keyword、search、tag 為 `noindex,follow`。固定頁的分頁標題用 `STATIC_PAGES[path].seoTitle`（2026-11-23 起實際套用），可收錄頁的標題至少 20 字、說明至少 50 字且不得重複（測試會檢查）；固定頁的伺服器 HTML 會附常用頁面連結（`middleware.ts` `SERVICE_LINKS`）。canonical 一律 `https://lucissicare.com`、無結尾斜線、去掉查詢字串，只保留 `/products` 的 `category`、`collection`。
- `middleware.ts`（Node.js runtime）對所有訪客取本次部署的 `/index.html`，寫入 head、JSON-LD 與 #root 內的隱藏爬蟲文字（`api/_lib/document-head.ts`）；查無商品／文章／路由回 404，`/index.html`、結尾與重複斜線及只會轉址的舊網址回 308；任何失敗退回 `next()`。商品、文章、首頁結構化資料在 `src/lib/structuredData.ts`，商品頁與文章頁用同一組函式。運費宣告只改 `src/domain/structuredDataShipping.ts`。
- middleware 的 import 鏈一律寫 `.js` 副檔名（與 `api/` 函式相同）。不新增 `api/` 函式（12 個已滿）。
- 搜尋引擎爬蟲絕不能送到 `api/share/product.ts`（回 `X-Robots-Tag: noindex`）；只有社群預覽爬蟲改寫過去。所有 User-Agent 拿到同一份 HTML。殼層 `index.html` 刻意不放 canonical／og:url。
- 文章：站內精選文章在 `src/content/curatedArticles.ts`；`publicArticleSet` 規定 Shopify 有公開文章時只用 Shopify 文章，否則用精選文章。網站、sitemap、middleware、分享預覽共用這個規則。2026-11-17 建置時 Shopify 已有 6 篇公開文章，所以精選文章的網址目前是 404。
- 流量分析（2026-11-28）：GA4（`src/lib/analytics.ts`）＋ Vercel Web Analytics 與 Speed Insights（`src/lib/vercelInsights.ts`、`src/components/system/VercelInsights.tsx`）。Vercel 兩者只在 `lucissicare.com` 啟用，不送 `/admin`、`/auth/`、`/reset-password` 與標記為內部流量（`?ga_internal=1`）的瀏覽器，送出前去掉查詢字串（只留 `category`、`collection`），商品頁與文章頁分組為 `/product/[id]`、`/blog/[handle]`。腳本與收集端點是同網域 `/_vercel/…`，middleware 放行（`isPassthroughPath`、matcher）。正式站 Vercel 專案是 `saengak-web-d2ux`。PostHog（`src/lib/posthog.ts`，2026-11-28 比照 LUCISSI 母站）：美國區、金鑰 `DEFAULT_POSTHOG_KEY` 或 `VITE_PUBLIC_POSTHOG_KEY`，沒有有效 phc_ 金鑰就不載入（2026-11-29 起預設金鑰是專案 774518 `phc_rt3rj8…`；原本為 CARE 專用，但母站 `LUCISSI_website` 同日 commit `8e8a94f` 也改用這把金鑰，2026-11-30 確認兩站資料在同一專案，店主決定維持共用，報表用網域篩選；專案 2026-11-30 改名為「LUCISSI + LUCISSI CARE」；正式站已驗證事件與錄影送達，2026-11-30 正式站驗證 `/profile` 不錄、手機選單姓名與 Email 不入錄影）。錄影自己記的網址不經過 `before_send`，要靠 `session_recording.maskCapturedNetworkRequestFn`（`maskReplayRequest`）遮蔽；與 GA4／Vercel 同樣只在正式網域、排除內部流量，另排除 DNT 與自動化瀏覽器；畫面錄影遮蔽所有輸入與 `.ph-mask`，登入、註冊、會員、訂單查詢、重設密碼、後台、`/welcome` 不錄。三個工具送出的本站網址都只保留 `category`、`collection` 與 `utm_*` 參數（共用 `src/lib/analytics.ts` 的 `KEPT_QUERY_PARAMS`；GA4 另留 `gclid`、`gbraid`、`wbraid`，並用 `gtag('set')` 設定去掉查詢字串的 `page_location`、`page_referrer`；PostHog 錄影中的外站請求網址整個去掉查詢字串）。GA4 後台（2026-11-29）：已關掉「依瀏覽器歷史記錄偵測換頁」（網站自己送 page_view，開著會重複且帶完整網址）；「遮蓋資料 → 網址查詢參數」已開，名單 14 個（`order_id`、`q`、`ga_internal` 等）。頁面載入時 GA4 會自動多送一筆帶完整網址的 page_view：來源是 Google 代碼容器 `GTM-NWQ7T6L7` 的 GA 代碼（Initialization 觸發），網站程式的 config 對它無效；容器版本 3（2026-11-29）取消「忽略重複設定」與「自動偵測使用者提供的資料」，版本 4 在 GA 代碼 Configuration settings 加 `send_page_view = false` 後重複消失；page_view 全由 `trackPageView` 送。站內搜尋關鍵字刻意保留（GA4 `view_search_results` 的 search_term 與搜尋頁標題，2026-11-29 店主決定），隱私權頁已說明。PostHog 組織「Charlie and Eric」中店主帳號不是管理員，不能建新專案。購買步驟與會員事件（2026-12-01）集中在 `src/lib/funnelEvents.ts`，同時送 GA4（`trackEvent`）和 PostHog（`capturePosthogEvent`）。事件有 `view_item`、`add_to_cart`、`add_shipping_info`（2026-12-04，購物車選配送方式，`shipping_tier` 如 `home:standard`、`pickup`、`pickup:seven-eleven`）、`guest_checkout_start`（2026-12-04，按「訪客結帳」）、`begin_checkout`、`sign_up`、`login`，只帶商品、金額、配送方式與登入方式。我們自己的帳號（管理員或 `app_metadata.analytics_internal = true`，2026-12-08 標記 10 個測試／公司帳號）登入後自動把瀏覽器標記為內部流量（`src/lib/internalAccount.ts`）。GA4 資源是「LUCISSI CARE 網站」565124221（563238706 是母站），重要事件：`add_to_cart`、`sign_up`（`begin_checkout` 待首次收到後補標）。`/auth/` 回跳頁的第三方登入事件暫存 sessionStorage（`lucissi_pending_auth_event`），下一頁再送。
- 文章頁瀏覽器端的 robots（2026-11-23，PR #174）：用 `lookupShopifyArticleByHandle`（found／not-found／unavailable），規則與 middleware `articleHead` 相同，Shopify 有回應才能斷定文章不存在。只有 not-found 才設 noindex；Shopify 讀取失敗（unavailable）時顯示「文章暫時無法載入」並保留原 robots。起因：2026-11-22 Google 轉譯冰絲文章時瀏覽器端讀不到文章，頁面被改成 noindex，要求建立索引被拒。不要再讓「讀不到」直接變成 noindex。2026-11-23 補充（`src/lib/servedDocument.ts`）：第一份 HTML 的 robots 一律由 middleware 決定（找不到的文章回 404＋noindex），瀏覽器端不再改；伺服器回 200 而瀏覽器查不到文章時當成暫時讀不到。瀏覽器端只在站內換頁到確定不存在的文章時設 noindex。`applyRouteSeo` 第一次載入時保留伺服器的 noindex，不放寬成路由預設。起因：除毛、生理期清潔兩篇在 #174 上線後，Google 於上架後幾分鐘檢索仍看到 noindex（伺服器 HTML 是 index）。
- 商品頁瀏覽器端的 robots（2026-11-28）：與文章頁同一規則（`lookupPageState`）。用 `lookupShopifyProduct`（found／not-found／unavailable，ID 查詢失敗且 handle 也沒有結果時算 unavailable）；第一份 HTML 不由瀏覽器改 robots，伺服器回 200 而瀏覽器讀不到時顯示「商品暫時無法載入」；只在站內換頁到確定不存在的商品時設 noindex。起因：修護組商品頁 `/product/7829164785731` 2026-11-25 被 Google 判為「已由 noindex 標記排除」，伺服器 HTML 是 index（原本商品頁只要讀不到商品就改 noindex）。
- GEO（AI 搜尋，2026-12-01）：多數 AI 爬蟲（GPTBot、ClaudeBot、PerplexityBot）不執行 JavaScript，只讀 middleware 送出的 HTML。爬蟲備援區塊（`api/_lib/document-head.ts` 的 `PageFallback.content`）放頁面本文：文章頁取 Shopify `contentHtml`（`fetchPublicArticles(options, { withContent: true })`），經 `api/_lib/crawler-content.ts` 轉成標題／段落／清單／表格列／安全連結並一律跳脫；常見問題的問答在 `src/content/faq.ts`（`buildFaqItems`），頁面與伺服器共用，伺服器另加 `FAQPage`。商品頁（2026-12-03）另放「商品詳情」頁籤的 metafield 文字：`subtitle`、`highlights`（產品特點）、`lifestyle_showcase`（kind=feature 列「產品特色」，其餘列「使用情境」）、`craft_details`、`care_instructions`，順序同商品頁，由 `productDetails`（document-head.ts）解析、`productFallbackBlocks`（crawler-content.ts）排版；細節卡與說明的區塊標題依商品類型而不同，所以只列內容不加標題；`care_specs`（2026-12-04 起）放商品頁實際顯示的規格，排在使用情境之後：服飾列「基本商品資訊」的材質與製造國別，其他商品列規格卡（保養品含成分），區塊標題與欄位名稱同商品頁；care_specs 一欄都沒填時不放。使用／洗滌說明前加商品頁同樣的標題（服飾「洗滌與保養說明」，其他「使用方式與保存注意事項」），避免爬蟲把步驟讀成規格。商品頁與伺服器共用 `src/domain/productSpecs.ts`（`isApparelProduct`、`specCardRows`、`productSpecSection`），改規格卡欄位時兩邊一起變。照護面向分類頁（2026-12-04 起）在商品之後一律列 3 篇 LUCISSI Talk 相關文章，爬蟲備援內容放同樣的標題、引言、文章標題連結與摘要；文章依 `CARE_PILLARS[].articleHandles` 指定順序，不足時依 `articleTags` 補，頁面（`PillarArticles`）與 middleware 共用 `src/domain/pillarArticles.ts`；換文章改 `articleHandles`，handle 要是公開文章。固定頁（2026-12-08 起）：退換貨說明、關於我們、客服中心、優惠活動的本文也放進備援區塊，文字在 `src/content/returnPolicy.ts`、`about.ts`、`customerService.ts`、`promotionGuide.ts`，頁面與 `api/_lib/static-page-content.ts` 共用；優惠頁只放免運說明、使用步驟與使用須知，活動與優惠券（Supabase）不放。首頁 Organization 結構化資料（`siteJsonLd`）含統一編號、分欄地址（`siteContent.postalAddress`，合起來須等於 `registeredAddress`）、客服 `contactPoint` 與 `parentOrganization`（`https://lucissi.com/#organization`，與母站首頁的 @id 相同）。精選商品頁（2026-12-10 起）依頁面同樣的規則（`src/domain/featuredProducts.ts`，精選標籤 → 核心商品 → 其他有貨商品，暢銷排序）列商品名稱連結、價格與商品卡上的一句說明（`src/domain/productCardText.ts` 的 `cardDescription`，商品卡共用）；全部商品、分類與精選頁另有 `CollectionPage`（`collectionPageJsonLd`，ItemList 只放名稱與網址）。文章「最後更新」（2026-12-10 起）：Storefront 的 Article 沒有 `updatedAt`，middleware 與建置時的 sitemap 用 `SHOPIFY_APP_CLIENT_ID`／`SECRET` 讀 Admin API（`api/_lib/article-updates.ts`，middleware 執行個體快取 10 分鐘、總逾時 1.5 秒），`dateModified` 與 `lastmod` 取發布與更新中較晚者（`src/domain/articleDates.ts`）；瀏覽器讀不到 Admin，文章頁重建結構化資料時沿用第一份 HTML 的 `dateModified`（`servedArticleModified`）。沒有金鑰（本機、預覽）或讀取失敗時退回發布時間；sitemap 只在部署時重建，Shopify 改文章後要等下次部署才更新 lastmod。**備援內容只能放頁面上同樣顯示的文字**，否則會被當成隱藏內容。伺服器用程式預設運費；site_settings 運費改了，`src/domain/shipping.ts` 等預設值要一起改（FAQ、llms.txt、商品結構化資料都用預設值）。
- `/llms.txt` 由 `vite build` 與 sitemap 一起產生（`src/domain/llmsTxt.ts`），只用網站已有的文字（路由表說明、分類說明、商品名稱、文章 SEO 標題與說明、預設運費）。不要加 `public/llms.txt`。
- `vercel.json` 的 SPA 改寫排除有副檔名的路徑：不存在的檔案回 404（2026-12-01 前回 200 加殼層）。新增有副檔名的頁面網址前要先改這條規則。
- Bing IndexNow：金鑰檔 `public/1ef4c0132396ef415cb2a3f9269d845c.txt`，`npm run submit:indexnow` 一次送出 sitemap 全部網址；不要刪改金鑰檔，否則要換金鑰並重送。Google 不支援 IndexNow。
- 文章圖片：`src/content/editorialImages.ts` 依文章 handle 登記一組圖（預覽 `thumb-`、主圖 `article-`、分享 `share-` 1200×630 JPG、結構化資料用 `card-` 4:3 與 `square-` 1:1）與描述圖片內容的 alt；登記優先於 Shopify 文章圖。Shopify 文章目前都沒有設定圖片，未登記的文章會退回通用圖（每篇看起來一樣）。**新增 Shopify 文章時要依內容生成一組圖並登記**；提示詞與來源放 `creative/talk-v1/`，圖檔放 `public/images/talk/`。

## 上線前程式修正的長期規則（2026-11-07）

- `scripts/verify-public-content.mjs` 的 `forbiddenContent` 可加第三欄路徑前綴，只檢查該路徑；測試檔不掃描。`Shopify Checkout` 只封鎖優惠頁，因為條款與管理後台仍使用，且 `tests/admin-portal.test.tsx` 要求後台顯示；`Shopify 結帳頁` 已全站封鎖。
- `/promotion` 的公開規則集中在 `src/domain/promotionPresentation.ts`：隱藏代碼清單與文案覆寫都註明了移除條件，店主更新 Shopify 後要回頭刪除。Shopify 的英文 `summary` 不顯示。
- `LUCISSI_PUBLIC_URL`（`src/content/carePillars.ts`）是母站連結的唯一開關；`lucissi.com` 2026-11-07 回應 401。
- 內部驗收商品的判斷規則在 `src/domain/testProducts.ts`，前台與 sitemap 共用。`/blog` 是 `/community` 的轉址，文章網址是 `/blog/:handle`；只會轉址的路徑不列入 sitemap。
- Shopify 商店預設語言是繁體中文（2026-11-07 由英文改），結帳頁與顧客通知信的語言由此決定。商店聯絡信箱是 `service@lucissi.com`。Shopify 寄件網域 `lucissi.com` 於 2026-11-19 驗證完成（GoDaddy 6 筆 CNAME：`mailerm5s`、`m5s`／`m5s2._domainkey`、`mailer6h3`、`pdk1`／`pdk2._domainkey.mailer6h3`；第二組目標曾因 Shopify 端未建立而 NXDOMAIN，由 Shopify 支援修正）；`lucissi.com` 在本店只用於寄信，DMARC 為 `p=reject`，不要刪改這些記錄。
- 退換貨規則比照 LUCISSI（2026-11-07 店主決定）。密封護理品的判斷在 `src/domain/returnPolicy.ts`，用品名比對；新增這類商品時要確認品名符合，告知才會顯示。
- 伺服器失敗回報一律走 `api/_lib/server-monitoring.ts`，只能傳穩定代碼，不可傳 Error message、資料庫 details 或 payload。DSN 讀 `SENTRY_DSN`，沒有時沿用 `VITE_PUBLIC_SENTRY_DSN`。
- `/sitemap.xml` 由 `vite build` 產生（`src/domain/sitemap.ts`），商品清單在每次部署時更新；三個照護入口分類頁（`CATEGORY_PATHS`，由 `CARE_PILLARS` 產生，網址與 canonical 同為 `URLSearchParams` 編碼）也列入；讀不到 Shopify 時只列固定頁面並在建置 log 警告。不要加 `public/sitemap.xml`。Vercel Hobby 上限 12 個函式（`api/` 加 `middleware.ts`，2026-11-17 前為 `middleware.js`），目前已滿，`tests/vercel-function-limit.test.ts` 會擋下超額。
- Google Merchant Center 商品資料 `/merchant-feed.xml`：`vercel.json` 改寫到既有函式 `api/share/product?feed=merchant`（函式額度已滿，不另開函式），內容在 `api/_lib/merchant-feed.ts`。每次請求讀 Shopify 現況（CDN 快取 1 小時），一個商品一筆，價格用商品頁預設規格（`pickInitialVariant`），品牌與結構化資料共用 `productBrand`；Shopify 失敗或沒有商品時回 503，不回空清單（空清單會讓 Merchant Center 下架全部商品）。名稱與說明（2026-12-04 起）只用 Shopify 已填內容組合：名稱＝商品名稱＋副標（`custom.subtitle`，以「｜」分隔）裡名稱沒有的詞；說明＝商品說明＋產品特點（`custom.highlights`，說明已有的句子不重複）＋規格（`custom.care_specs`：規格、質地／材質、用途、產地、成分、保存）＋使用與保養（`custom.care_instructions`）。特色與細節卡（`lifestyle_showcase`、`craft_details`）是配合圖片寫的，不放進商品資料。服飾（`isApparelProduct`，2026-12-08 起）另標 `g:color`（商品頁預設規格的顏色，取自 Shopify 規格選項「顏色」，或「規格／款式」值逗號前、最後一個「-」後的部分）與 `g:material`（`care_specs.texture` 的主布纖維，去掉比例，最多 3 種以「/」分隔；沒填就不標），說明在產品特點後列「可選顏色」。商品結構化資料的退貨政策（`src/lib/structuredData.ts`）：一律標 7 日免運費退貨；密封護理品（`isSealedCareProduct`）同一份政策加 `itemCondition: NewCondition`（未拆封才能退），不可標成不接受退貨。運費與退貨政策設在 Merchant Center 帳戶（LUCISSI CARE 子帳戶 `5923769575`，進階帳戶 `5924311793`，帳號 company@lucissi.com）。
- 隱私權與條款頁的現行文字由店主於 2026-11-07 核准（未經律師審閱）。`OWNER-REVIEW` 註記標示仍待決定的內容；不可自行補上具體保存年限或電話。
- 顧客文字不提內部服務與後台設定；例外是隱私權頁的服務商揭露、條款頁（店主核准的法律文字）與 `src/pages/admin/`。`scripts/verify-public-content.mjs` 只封鎖完整句段，新增文案仍要自行避開。

## 商品內容恢復與分類呈現（2026-10-25）

修復商品功能介紹在圖片整理時被縮減的問題：情境欄位新增選填 `kind`，依產品特色 → 商品細節 → 使用情境排列，並依品類調整標題；原描述圖改稱「商品詳細圖文」。保留價格、SKU、庫存與既有圖片。資料更新與正式上線驗證仍分別記錄，不把本機通過視為已發布。見 [內容修復紀錄](audits/2026-10-25-product-content-restoration.md)。

更新日期：2026-10-23（Asia/Taipei）。歷史段落保留當時證據；最新驗收以本輪紀錄為準。

## ShipAny API 試用與唯讀實測（2026-10-23，最新）

- 使用者確認開始使用後，直接回讀 API Pro 為「使用中」，完整官方文件已可取得。後台顯示 2026-11-06 自動續期，方案為 NT$398／月、14 天試用；未取消續期。
- 已確認官方規格有獨立指定代收額，與商品申報價值分開；運單列表及既有 Shopify 匯入原運單的單筆查詢均回 HTTP 200。查詢期間為 2026-08-01 至 2026-10-23，列表共 14 筆且沒有下一頁。
- 14 筆均為草稿／取消，沒有 COD 金額或託運號。CARE #1007 單筆讀回與後台相符，但仍是非 COD 全家草稿；商品價值 2,720 元不能代替代收額，不能作黑貓正向驗收。
- 已解除「沒有 API／不知道是否可讀 App 原單」的疑問。仍缺真正 COD 原單、生效／改額／送達時金額保證、跨店可靠識別及實際黑貓服務映射；目前程式尚未接入 ShipAny 讀取器。本輪沒有變更正式功能旗標、Webhook、訂單或金流。
- 公開 repository 僅記錄查核結論，不保存完整受限 API 文件、原始回應、個資或憑證。詳見 [逐單來源與剩餘驗收](SHIPANY_COD_AMOUNT_SOURCE.md)。

## ShipAny API 文件接續查核（2026-10-23）

- 台灣後台 API Overview v0.1.0 已可閱讀，明列 `GET /v3/shipments/{id}` 與 `X-ShipAny-AUTH-HMAC-SHA256` Webhook 簽章；更新先前未取得 endpoint／簽章的判斷。
- 完整文件仍提示訂閱門檻；沒有讀到 COD 金額欄位、生效／鎖定規則及現有 Shopify 匯入運單可查證據。客服追問仍無新回覆。僅文件查核，沒有 API 呼叫、試用訂閱、金鑰或正式設定變更；詳見 [來源紀錄](SHIPANY_COD_AMOUNT_SOURCE.md)。

## COD 關閉狀態部署（2026-10-23，接續）

- 使用者要求處理合併與部署；功能關閉不再作為保留 Draft 的理由。PR #73 已合併至 main `7362920d04a8c45b6eed051d2a36f4e7c48bbbd1`；[main CI 39860327330](https://github.com/charlie6989/saengak_web/actions/runs/39860327330) 成功。
- 已先在正式 Supabase 套用 repository 的兩份 COD migration，版本對齊 `20261021000000`、`20261022000000`。回讀 policy：`enabled=false`、`collection_enabled=false`、`starts_at=null`；新 RPC 僅 service_role 可執行。舊 webhook 呼叫仍可省略有預設值的新參數。
- Vercel Production 光貿 release=false，四個新 COD 旗標未設定，依程式預設關閉。移除尚未啟用的五分鐘 COD cron，保留既有每日發票排程；啟用時需另驗證並加入 COD 排程及告警。
- 正式 Vercel 部署 `dpl_828qF5PhmSVSWHxvCkw6GHG8gYZP` READY，SHA 為上述 merge commit，`lucissicare.com`／`www.lucissicare.com` alias 已指向此部署；crons 回讀只有既有每日光貿工作。公開站檢查 24 pass／0 fail，COD API 未授權請求回 401。這只證明部署及存取邊界，不是收款或開票驗收。
- Supabase Edge `amego-invoice-dispatch` v3、`shopify-orders-webhook` v9 已部署 ACTIVE，保留既有驗證模式及程式內 token／HMAC 檢查；前者新增禁止 Edge 首次開立 COD 的防護。DB 回讀 collection evidence=0、COD invoice jobs=0，關閉政策下 claim 回 null。
- 本輪新增變更只有排程配置與文件，相關 22 項 API／webhook／訂閱測試通過。沒有新增 Shopify 物流訂閱、修改 Flow、建立訂單、收款或開票。正式實單及供應商金額條件仍待完成。

## 本次部署前紀錄：main 修復、PR #73 審查與正式驗收邊界（2026-10-23）

- Vite 7.3.7 已由 PR #74 合併 main `b3ed008`，main push CI `39857072277` 成功；正式 CARE 部署 READY、24 項公開站檢查通過。這不代表真實付款／物流／發票驗收。
- PR #73 已整合 main、解決三份文件衝突，維持 Draft／不部署。一般 webhook 同步維持六個 topic；COD 物流訂閱改須明確 `--include-cod-collection`，避免例行維運提前啟用。新增 RPC 參數要求先準備 migration，再部署新版 webhook。
- 本輪分支 63 檔／622 項 Vitest、286 項隔離 pgTAP、10 項多連線競態通過，typecheck／build／content／Supabase 靜態檢查與 audit 通過。正式 guest=false、光貿 release=false、新 COD flags 未設定、COD 表不存在；Shopify 最新仍 #1010，沒有新實單。ShipAny 金額 API 技術追問後尚無新回覆。
- 完整來源、歷史狀態限制與正式收款／同步／發票／通知／退款證據表見 [本輪驗收紀錄](RELEASE_ACCEPTANCE_2026-10-23.md)。條件完成前不推進訪客結帳或全家啟用；缺實單不能以 fixture／沙盒替代。
- 修正提交 `5c731e7` 的遠端 PR／branch CI 已成功，GitHub 回讀無衝突、Draft=true；已發布審查紀錄，尚未合併。隔離驗證 DB 已刪除。

## main CI 的 Vite 修補（2026-10-23）

- main `b6dffb6` 的 CI run `39585929256` 在完整 moderate audit 因 Vite 7.3.6 的 launch-editor 高風險漏洞失敗；其餘步驟成功。將 PR #73 的 Vite 7.3.7 與對應 lock 修補獨立移入，不連帶啟用 COD 或變更付款／發票流程。
- 本機 npm 11 乾淨 `npm ci`、typecheck、57 檔／528 項 Vitest、build、content（179 檔）、Supabase 靜態檢查通過，audit 為 0 vulnerabilities；保留既有大 chunk 警告。遠端 PR／main CI 仍以 GitHub 實際結果為準。
- 正式 Supabase 本輪唯讀回查：`guest_checkout_enabled=false`；COD policy／evidence 表不存在，最新 migration 為 `20261019215834`。沒有套用新 migration、切換 Flow 或開啟訪客／COD 新功能。正式交易、發票及物流實單尚未驗收。

## 2026-10-22 ShipAny 指定代收額來源接入方向

- 一般物流查單 API 與收款／結算對帳 API 分開：後者客服說沒有，不代表前者一定沒有 COD 欄位。API 文件目前需 API Pro 訂閱；本輪未開通。五類訂單 Webhook 可見但無 schema／簽章證據，沒有註冊端點。
- CARE #1007 官方訂單 CSV 共 22 欄，沒有 COD 額；不採此匯出補缺口。優先確認官方 API 能否讀原 Shopify 匯入運單、黑貓已接受的生效 COD 額及版本／送達時金額。後台最新表單值不一定等於送達時收款額。
- 規格取得前保持新流程關閉，不猜 API、不依賴後台 cookie、不將方案存在當成金額驗收通過。技術詢問已於 10/22 18:44 經使用者授權寄送並回讀確認，等待回覆；API Pro 試用未開通；見 [來源調查](SHIPANY_COD_AMOUNT_SOURCE.md)。

## 2026-10-22 ShipAny 後台欄位驗證與首單阻擋

- CARE 黑貓規則、草稿匯入及物流回寫已現場讀回；使用者確認尚無真實黑貓 COD 訂單。CARE 10 筆訂單沒有已出貨履約，ShipAny 全狀態 COD 查詢無紀錄，不能填入真實 service GID／tracking company／shipping code 或宣稱實單驗收完成。
- #1007 Shopify ID 與 ShipAny Order ID 相符，商品總值 2,720；但為舊測試非 COD 全家草稿。編輯畫面展開後有獨立可編輯 COD 數值欄位、預帶 2,720，已取消未儲存。包裹總值不是代收金額；含運／折扣／改額控制未驗證，不能開啟 `COD_SHIPANY_AMOUNT_MAPPING_VERIFIED`。
- 舊送達 → paid Flow 仍作用中、無執行紀錄，首筆交運前先處理新舊來源切換。沒有改正式設定、DB 或建立交易；正式 env 未取得本輪回讀。詳見 [後台證據與首單步驟](SHIPANY_COD_LIVE_VERIFICATION.md)。

## 2026-10-22 黑貓 COD 自動收款後開票已實作（本機驗證，未上線）

- 依使用者「開始修改」完成 PR #73 重構：ShipAny 書面契約的 DELIVERED 語意＋Shopify Admin 即時貨件／訂單核對 → 保存不可變 collection evidence／唯一發票工作 → 光貿先查後開／回查；Shopify paid 獨立 lease／回讀／重試。正常流程不需要人工核准、人工 paid 或匯入檔案。
- 舊人工 POST／確認 RPC 退役，管理頁改為唯讀進度；新增簽章物流事件耐久 inbox、撤回 tombstone、五分鐘補查程式設定，保留原發票每日 catchup。沒有新 ShipAny 收款 API；證據明確標示 contract_inferred。
- 上線阻擋：尚未取得實際 service ID／tracking company／shipping code 與運單 COD 金額映射驗收。Shopify 此查詢不含實際運單代收額；若運單能獨立改額且無可信查核，本版須保持關閉。分包裹、部分付款、退款及更正保持等待／查核。
- 本機驗證：62 檔／619 Vitest、286 pgTAP（COD 50）、10 真實多連線競態；typecheck 入口、build、180-file content、Supabase 靜態檢查通過。直接 app／node tsconfig 仍有 24／41 既有診斷，與 HEAD 基準相同。Vite 7.3.7 修補 audit 阻擋，0 vulnerabilities。
- 本輪僅在 `cod_invoice_tests_20261022` 本機拋棄副本套 migration；未改正式 DB／Flow／設定，未開票、合併或部署。所有新開關維持 false；分支自動部署關閉。正式需物流金額映射、會計／唯一 writer、排程方案與告警、首單通知／存證驗收。
- 詳細檔案、限制、配置與切換順序：[COD 實作與啟用條件](COD_COLLECTION_IMPLEMENTATION.md)。下方舊方向／測試／後台觀察均保留其日期，不當成當前正式狀態。


## 2026-10-22 ShipAny 黑貓 COD 書面回覆（已確認語意，待實作驗收）

- 已讀取 cs@shipany.io 於 15:59（台灣時間）的[最新回覆](https://mail.google.com/mail/#all/1a162a0033a0f79f)，對 CARE 商店 gh2xgs-zf 的黑貓常溫 COD 明確確認：回寫 Shopify DELIVERED 代表已收足託運單指定代收款，完成付款並取件才會轉為此狀態。
- 不會自動回寫 Shopify 財務狀態；黑貓 COD 同樣沒有獨立收款／對帳 API。未提供狀態對照表、延遲數值及誤掃更正細節。
- 這補上全自動開票方案路徑 C 的核心收款語意依據；下一步仍需辨識實際黑貓常溫 COD、核對託運單金額／整單履約、事件驗證／去重／更正與真實訂單驗收。現行 Flow 的配送名稱「標準」條件不能單獨證明服務與金額皆符合。
- 本輪未修改程式、Flow、正式設定或開票；未寄送追問。詳見 [全自動收款後開票方案](COD_COLLECTION_INVOICE_PROPOSAL.md) 最新補充；10/21「尚無書面保證」判斷已由新信更新。

## 2026-10-22 TapPay 開通前置缺口

- 登入後唯讀查核：信用卡、ATM、超商取貨審核通過；CARE 已安裝 TapPay、TapPay(ATM)、LINE Pay、JKO Pay，但正式收單只有信用卡／ATM／超商取貨付款 3 筆，正式 MGID 為 0 組。
- 開通頁的基本資訊與 MGID 設定仍灰色未完成；正式收單、Shopify 設定與測試交易為綠色。服務審核通過及套件已安裝均不等於正式交易可用。
- 使用者已指定追加 LINE Pay、街口支付。表單分別需要 Channel ID／Secret、Store ID；蝦皮簡訊驗證已完成，錢包確認綁定本公司的街口企業帳戶且有已完成交易，未顯示 Store ID。街口商家後台已登入，僅列蝦皮綁定；官方 FAQ 明定新增平台須申請另一組 Store ID。已依使用者授權以 LUCISSI 名稱提交新增官網 Shopify／TapPay 串接需求，完成頁確認將以 company@lucissi.com 及原聯絡電話回覆。見 [開通查核與客服草稿](TAPPAY_WALLET_ACTIVATION.md)。街口送件不代表正式開通；未同意收費開通或改 Shopify 測試模式，LINE Pay 申請與 TapPay 客服草稿尚未送出。不得保存登入密碼、驗證碼或串接金鑰。

## 2026-10-21 後續方向：全自動收貨付款後開票（方案，未實作）

- 使用者選定 ShipAny 黑貓 COD、客人收貨付款後由光貿全自動開票，不採逐單人工核准，waaship 不列入流程；此方向取代下文的出貨前開票方案，但 PR #73 `7cba3f1` 程式仍是舊方向，本輪只更新文件與 PR 描述。
- 本次 ShipAny 唯讀確認有獨立 COD 紀錄與「已收取款項／準備付款／已付」等狀態；未取得實單或完整事件定義，不能把 DELIVERED 直接當實收證據，也不能猜「已收取款項」是客人付款或 ShipAny 收到物流撥款。
- 新找到 10/16 ShipAny 人工客服回覆：收款／對帳不提供 API 或 webhook，也不自動回寫 Shopify paid。原問題是母站全家 COD，黑貓／直接 API 商業方案是否例外尚未確認。官網物流 webhook 宣傳及門市 API 開放時程不證明 COD 收款介面可用。
- 光貿已有正式開立／查詢 API，現有 worker 可作下游基礎；全自動方案須先取得可信收款 webhook／查詢 API，或有嚴格書面保證的黑貓全額代收狀態映射。現階段尚無可直接啟用的完整路徑。移除人工核准 10 分鐘業務期限、保留 lease／防重／取消改單競態保護的方案尚未實作。
- 本輪遠端文件 commit `20de2cf` 的 CI 被既有 Vite 7.3.6 中度公告 GHSA-698v-4r3x-3vcv 阻擋（修補版 7.3.7）；其餘驗證步驟通過。舊 audit 零弱點紀錄不代表目前相依套件狀態，本輪未升級套件。
- CARE Flow 本次仍回讀為作用中，DELIVERED＋COD＋PENDING＋標準 → paid；此 paid 不是獨立代收證據。方案、來源、供應商問題草稿與會計待確認詳見 [全自動代收開票方案](COD_COLLECTION_INVOICE_PROPOSAL.md)。只更新文件與 PR；未改程式、正式服務或建立交易，未合併／部署，未代發客服詢問。


## 2026-10-21 PR #73 複審修正（未合併／未部署）

- 修正 COD 快照 trigger 擋住成功／終態收尾，以及 worker 忽略 completion RPC error 的問題；寫回失敗明確回 503，保留原工作回查，不宣稱已完成。
- mutation 最後放行與 webhook 共用訂單鎖，並核對付款、履約、來源 revision 與核准快照。核准期限改以實際時鐘判斷，等鎖不延長 10 分鐘期限；到期／改單停止新開票，已送出結果仍可回查。
- 核准後發票內容變更會保留人工核對標記，即使 provider 已確認或訂單改回原值也不清除；一般 paid／履約回寫不誤標。管理頁顯示期限與履約阻擋；終態／void 工作不會由出貨重試按鈕送出。ShipAny／waaship 若在取得託運號時已建立 fulfillment，仍是正式啟用阻擋，沒有為此放寬限制或改設定。
- 驗證：Vitest 581 項、pgTAP 299 項、獨立多連線競態 8 項通過；typecheck／build／內容與 Supabase 靜態檢查／npm audit 通過。直接 app/node tsc 與 main 同為既有 24／41 個診斷，沒有新增。
- 所有 DB 操作僅在拋棄式本機副本；正式 migration、Flow、光貿／waaship 未變更，沒有外部實單或發票。會計與正式作業驗收繼續保留；物流 worktree 保留。詳細限制與證據見 [COD 方案第 10 節](COD_INVOICE_CHANGE_PLAN.md#10-pr-73-複審修正2026-10-21仍未上線)。


## 2026-10-21 黑貓 COD 整單出貨實作（未上線）

- 分支 `codex/cod-dispatch-invoicing`：整單出貨核准 → 未付款也可建立唯一發票工作；paid 不重開，ShipAny 入帳仍外部對帳。新範圍由資料庫切換時間界定，API／前端／資料庫預設關閉。詳細檔案、部署順序與限制見 [方案第 9 節](COD_INVOICE_CHANGE_PLAN.md#9-第一階段實作與審查邊界2026-10-21)。
- 僅在獨立本機測試資料庫套用 migration；不改原本機 Supabase 的 postgres 資料庫。單元／API 測試使用 mock，沒有建立真實訂單或發票。
- 會計、Flow 代收證據、光貿／waaship 唯一來源、實際交運及銀行對帳仍待確認。沒有合併、部署、套用正式 migration 或變更 Flow／供應商設定；物流 worktree 保留。
- 本 PR 分支以 `vercel.json` 關閉自動部署。核准僅有效 10 分鐘，過期／改單轉人工，沒有重新核准入口或自動延長。本機驗證：Vitest 567 項、隔離資料庫 pgTAP 275 項、專案 typecheck、build、verify:content、verify:supabase、npm audit 通過。另直接檢查 app/node tsconfig：與 main 相同的既有 24／41 個診斷，沒有新增；一般 typecheck 指令不會遍歷這兩份 references，因此不宣稱完整型別檢查零錯誤。

## 黑貓 COD 開票修改方案（2026-10-21，第一階段待審查）

- 使用者要求整理「發貨時開票、代收完成確認付款、ShipAny 入帳獨立對帳」的具體修改方案，見 [修改方案](COD_INVOICE_CHANGE_PLAN.md)。第一階段已新增整單核准 API／管理畫面、預設關閉 migration 與測試；正式設定及資料庫未改。
- 依買賣業一般開票規定提出設計，契約例外、發貨認定、部分預收／分批出貨、退回折讓及帳務仍待會計確認。不能再把送達與匯款入帳視為可任選的開票時點。
- 建議第一階段限黑貓整單 COD：獨立出貨核准建立發票工作；代收證據未驗證前採人工核對付款；撥款另行對帳。光貿／waaship 唯一開票來源、正式憑證／放行及完整首單仍未驗收，現行 Flow 尚未變更。
## ShipAny 客服證據界線（2026-10-21）

- 客服視窗 17:22 未標示 AI 的 ShipAny 回覆只補充 COD 每月月結後寄 Email 確認金額、月結明細可核對訂單；不能推定運費可月結出單、固定撥款日或 `DELIVERED` 已代表收足貨款。
- 17:10 ShipAnyGO AI 所述「Created 草擬單不自動同步改單」與 10/16 人工 Email 衝突，待人工釐清及實單驗證；不能因 AI 回答改採手動調額。出單前逐筆比對 Shopify 與 ShipAny，金額不一致先停止。詳見物流清單 A6；本輪未變更物流設定或 Flow。

## 發票服務決策（2026-10-21）

- 使用者確認「waaship 不需要，只需要光貿」：CARE 發票由自有 API／outbox 串接光貿，waaship 不列為整合或客服確認的上線前置項目。程式搜尋未發現 waaship 開票實作；僅有物流驗收工具拒絕 waaship 的測試。這是方案決策與本機查核，不代表已操作外部 app 停用／卸載。

## 光貿 API 與正式設定界線（2026-10-21）

- 使用者提供的公司 App Key 與統編 90014835 已通過本機 `/json/track_all` 唯讀查詢（兩期均 code=0），不等於 Vercel／Supabase 正式開票通過。金鑰未寫入 repo 或環境檔。
- Vercel 原七個光貿欄位皆為不可讀值的 Sensitive 且共用三環境。使用者核准後，已把 seller／key／mode／allowed seller／issuer note／release 分成 Production 專用項目：90014835、使用者提供的 App Key、production、90014835、LUCISSI CARE 商店開立、false。五個非機密值用 encrypted 儲存並逐項讀回一致；App Key 為 Sensitive，寫入成功但不能讀回值。
- 原六筆只移除 Production target，Preview／Development 保留原值與 ID；DispatchToken 及其他合計 54 筆設定未變，Supabase secrets 未改。使用者指示繼續後，已重部署同一 SHA `3ed8861`，新部署 `dpl_EysSSrLdh4J4HnBJNTsXLLBq8vVn` READY，Production target 與 lucissicare.com alias 均指向該部署；部署前五個非機密值再度讀回一致，release=false。
- 部署後首頁與優惠 API 均 HTTP 200，運費回讀 1500／146；發票端點未授權請求回 401。沒有可讀的派送授權 token，未做帶授權的 gate 503 測試；亦未驗證 Vercel 對光貿出站連線、正式開票或通知寄達。不得把已部署或 401 當成完整發票驗收，詳見物流清單 C2。

## 光貿後台唯讀查核（2026-10-21）

- 使用者完成登入後，已查看拜悠衣品有限公司（90014835）公司資訊、字軌、帳務、環境設定及帳號列表。公司開通日期顯示 2024-03-05，API 資訊提供 App Key；此階段僅查閱，後續憑證驗證、Production 設定與重部署見上節。
- 後台提示服務期限已到，將於 2026-11-01 鎖定開立功能，帳務有待繳費項目；續用及入帳回讀列為上線前待辦。未繳費或購買方案。
- 2026 年 09–10 月字軌 FT 為自動配號、使用中，當時剩餘 10,003 張；11–12 月可用字軌查無資料，HV 共 21,850 張列在「未授權給光貿」。不可把下一期已配號視為光貿已可使用。
- 環境設定說明開立／作廢會使用所設通知信主旨，但尚未驗證 CARE 正式寄信成功。帳號列表不是 API 使用者／串接來源清單；開票方案以同日使用者確認的「僅光貿」決策為準。
- 此後台唯讀查核階段未修改設定、金鑰或 release，未開立／作廢發票、未部署；後續 Vercel 變更見上節。具體來源及剩餘驗收見 `docs/LOGISTICS_PAYMENTS_PLAN.md` C1。

## 本機歷史工作保存（2026-10-20）

- 商品文案歷史草稿及舊整合 worktree 的未提交差異已歸檔到本機專案外 `~/Documents/Project Archives/saengak_web/2026-10-20-worktree-cleanup/`，附原檔與雜湊；未推送公開 repository。草稿部分內容已採用，後續使用須對照 `docs/shopify/` 最新紀錄，不可整份重貼後台。
- 舊結帳架構防回歸及 Webhook 授權測試已挑選、調整到現行 API 並在本機驗證。未移植過時的 npm 固定版本及 Supabase／發票簡化方案。兩個已完成目錄移除後，保留物流 `product-details-review-645cd2` worktree。詳見 `PROJECT_STATUS.md`；此紀錄不代表新變更已合併或正式服務已驗收。

## 正式服務補充（2026-10-17）

- 正式 SMTP 已獨立驗證可寄送：Resend `smtp.resend.com:465`、寄件地址 `noreply@auth.saengak.com.tw`，正式 site_url／回跳白名單為 lucissicare.com。顯示名稱已從 SAENGAK 更新為 LUCISSI CARE；未更換正式 SMTP key。實際驗證信 HTTP 200、Resend Delivered；使用者確認收信且成功回到正式站，正式 Auth 回讀 Email 已驗證、最後登入為 2026-10-17 01:33:40（Asia/Taipei）。
- TapPay Shopify 設定仍為測試模式；TapPay Portal 與光貿登入待使用者完成。Vercel Amego sensitive 欄位存在但不可解密讀回，不能把存在當成正式配置驗收。
- 正式 outbox 的 #1006、#1007 已由正確 Shopify 商店 API 確認為 test=true。已將兩筆發票工作由 pending 改為 manual_review，標記 SHOPIFY_TEST_ORDER，回讀 attempts=0／未開票；排除自動派送，未變更 Shopify 訂單或退款。
- Vercel 發票 release gate 必須與 Edge Function 一致，只有字串 `true` 才可派送；缺值／其他值不得默認啟用。b26667a 已部署正式並回讀 alias，CI 通過；本輪回讀訪客開關仍為 false。

## 會員登入（2026-10-18）

- Google 登入使用 Supabase 轉址流程（`GoogleLoginButton` → `signInWithOAuth` → `/auth/confirm` → `/welcome`），OAuth client `293650056136-joulemc5ltdtfqlb9pb65c7n0rg7v1bg`（Google Cloud 專案 `lucissi-care-auth`）。2026-10-18 05:05（台灣時間）使用者實測正式站登入成功；先前失敗原因是 Supabase 儲存的 client secret 與 client 不一致。
- Google 同意畫面仍顯示 `tmqzkagkrzhioftvwbqo.supabase.co`，品牌化尚未處理。
- `src/lib/googleAuth.ts`（GIS 按鈕）目前未被引用；若重新啟用，必須使用同一個 client。顧客看到的登入錯誤不得包含後台設定或金鑰說明。

## 品牌與網域

- 商店品牌為 **LUCISSI CARE**；SAENGAK 仍是商品品牌，不能把商品品牌歸屬一律替換成商店名稱。`src/lib/brandOwnership.ts` 負責品牌歸屬判斷，`src/content/site.ts` 保存商店公開資料。
- 主要網域設定為 `lucissicare.com`，repository 名稱仍為 `saengak_web`。
- `vercel.json` 將 `saengak.com.tw` 與 `www.saengak.com.tw` 一般頁面永久轉址至新網域；排除 `/api`、`/auth/confirm`、`/reset-password`，以保留服務回呼。修改時須一起檢查相關測試、CSP、Origin 白名單、sitemap 與 robots。

- **子品牌定位（2026-10-17 使用者確認，同日收斂）**：LUCISSI CARE 是「LUCISSI 的日常照護系列」，主張「貼近身體的日常照護」。導覽為私密保養、舒適內搭兩個核心面向，加跨分類的「生理期照護」；身體保養商品併入私密保養，運動內衣併入舒適內搭，肌膚保養與輕盈運動不做分類（理由：沒有或只有 1 件商品、母站 lucissi.com 已有對應分類、台灣臉部保養與女性運動服市場擁擠、PIF 自 2026-07-01 全面實施）。設定集中在 `src/content/carePillars.ts`。不承接情趣與性健康品類。重新加回面向的條件：至少 6–8 件非母站同款商品、能用貼身照護說清楚的角度、化粧品已完成 PIF。會員互通第 1 階段：CARE 端已於 2026-10-18 上線並以實單驗證（兩站 migration、Vercel 環境變數、Shopify 權限完成；測試單 #1009 免運生效後代碼結算為 `used`，已取消退款；CARE 前台領取卡片已開，詳見 `docs/PROJECT_STATUS.md`）；母站權益 `CARE_MEMBER_PERK_ENABLED` 已於 2026-10-18 開啟；「首單未用代碼 → `expired`」分支已於 2026-10-18 以主帳號測試單 #1010 驗證（折扣已停用、已取消退款；#1010 的 ShipAny 端當時待確認，2026-10-20 已有「訂單取消」回讀紀錄（見物流上線清單）；#1009 在 ShipAny 端已確認取消）。Calm Care 色票已於 2026-10-18 套用（`blush`／`ivory` 名稱保留、值為 `stone`／`porcelain`，信任色 `eucalyptus`，粉色只留 `rose-tint`；規範見設計系統「色彩重新定位」）。現有 v5 攝影已於 2026-10-18 以 `scripts/regrade-brand-photos.mjs` 重新調色為暖灰米（新增照片也應以同一腳本處理或直接拍中性背景）。母站品類分工已於 2026-10-17 同意（見下方母站段落）。
- **Logo（2026-10-17）**：已選定方向 A「家族字標」（LUCISSI 沿用母站 Cormorant Garamond 400、字距 0.32em，下方細線夾 CARE，單色 plum #5B3D48）。規格與設計師需求在設計系統 artifact（https://claude.ai/artifact/LuJEPWJzPNbHwEe5UgDaKp）；網站使用依規格以 OFL 字型（Cormorant Garamond 400、Noto Sans TC 500）轉外框的字標，2026-11-19 店主決定直接作為正式字標，不再等設計師重繪：`src/components/base/brandLogoPaths.ts`（small／primary／horizontal）、`public/images/brand/lucissi-care-*.svg`、`public/favicon.svg`、`favicon-32x32.png`、`apple-touch-icon.png`（180px）與 Open Graph 分享圖 `public/images/brand/og-image.png`（1200×630；2026-11-19 起由 `scripts/build-og-image.mjs` 以 `home-brand.webp` 加左側 Primary 字標與系列說明產生，`index.html` 已設 og／twitter 標籤）；舊 PNG 已移除。日後若修改字標，替換路徑資料並重跑 `node scripts/build-og-image.mjs`。

- **母站 lucissi.com（2026-10-17 唯讀檢視 `~/Documents/GitHub/LUCISSI_website`）**：與本站完全分開——Shopify `j97kr5-7b`、Supabase `dhktmpcvtoxcicqkwgpn`、Vercel `lucissi-website`；會員以 Supabase Auth 為準（程式中保留已關閉的 Shopify 客戶帳號登入，正式站實際使用哪一套未驗證）；點數／等級已寫好但未啟用，且綁 LUCISSI 的 Shopify 客戶編號；免運滿 NT$1,500、運費 NT$146。母站程式與測試刻意拒絕使用本站的商店與資料庫。兩站同屬拜悠衣品有限公司。使用者已同意品類分工（照護化粧品只在 CARE；機能貼身衣物可兩站並列、CARE 為主；性感款只在母站；CARE 品名不用「性感」），並決定需要會員互通、互認對象只限 lucissi.com 官網會員（蝦皮買家不含）。建議分階段（Email 權益互認 → 以 LUCISSI 帳號登入 → 共用點數），不合併資料庫或商店；第 1 階段權益已決定為雙向首單免運（CARE 端見 `docs/LUCISSI_MEMBER_PARTNER_API.md`；2026-12-04 母站、2026-12-05 CARE 先後改為開放各自所有新會員，不再互相確認會員資格），母站「女性護理私密凝膠」改為連到 CARE。細節見設計系統「母站分工與會員互通」。

## 架構與整合

- 前端：React 19、TypeScript、Vite 7、React Router、Tailwind CSS 4（`@tailwindcss/postcss`，主題在 `src/index.css` 的 `@theme`，沒有 `tailwind.config`）；入口與頁面位於 `src/`。
- `src/index.css` 的 Tailwind v3 相容設定是刻意保留的：預設邊框／placeholder／按鈕游標／表單底色、v3 預設色票與 rem 行高、`space-x/y` 舊選擇器，以及把網站自訂樣式放在 `@layer utilities` 末端（維持 v3 的 cascade）。刪除前須逐頁比對畫面。全站採扁平設計（`* { border-radius: 0 !important }`、`.shadow-*` 為 none），新增陰影名稱時要同步更新該清單。
- `api/` 是 Vercel API，包含管理員、購物車、優惠券、Shopify webhook 及光貿發票入口。
- Shopify 提供商品、分類、文章與 Checkout；主要客戶端在 `src/lib/shopify.ts`，結帳與導頁另有專用模組及測試。
- 商品評價（2026-12-23 起）：前台不能直接寫 `product_reviews`。會員中心與不用登入的 `/review`（訂單編號＋結帳 Email＋Turnstile）都經 `POST /api/reviews`（改寫到 `api/shopify/discounts.ts?resource=reviews`，處理在 `api/_lib/reviews-handler.ts`），再呼叫只有 service_role 能用的 `lookup_review_order`／`submit_order_review`。出貨即可評價，一律待審核。
- Supabase 承載會員、訂單、評價／問答、優惠券、發票投影與相關授權；`supabase/migrations/`、`supabase/functions/`、`supabase/tests/database/` 保存 schema 變更、Edge Functions 及資料庫測試。
- 光貿發票採 outbox／派送流程；缺少必要憑證時拒絕處理。不可為了讓測試通過而補入正式憑證或取消防護。
- ShipAny 出貨由 Shopify 後台的 ShipAny App 管理。網站伺服器只為超商門市清單呼叫 ShipAny API（`api/_lib/shipany-pickup-points.ts`，`SHIPANY_CLIENT_KEY`＋輪替的 merchant／refresh token，加密存在 `private.shipany_api_tokens`）。
- ShipAny 帳號與母站共用，訂閱（API 系統對接服務 Pro、物流服務點列表）是帳號層級。母站的標籤頁、自動出貨、門市清單都依賴 API，CARE 單方面改選店方式省不到訂閱費；2026-11-19 結論是兩個都保留（見 `docs/PROJECT_STATUS.md`「ShipAny 訂閱是否保留」）。
- Sentry 的事件處理與資料清理在 `src/lib/sentry.ts`。
- 品名不寫「乳酸菌」（2026-11-20 店主更正）：MEDION 凝膠成分是乳酸桿菌發酵溶胞產物，不是活菌，品名為「MEDION 女性私密護理凝膠」，只賣單支。成分可照 INCI 寫「發酵溶胞產物」。密封護理品的退貨告知依品名字詞判斷（`src/domain/returnPolicy.ts`），改名時要保留「凝膠」「濕巾」等字。
- 盒裝 SKU 以 SKU 管理表（Google 試算表 `SKUs_list`）為準：舒緩凝膠盒裝 7 支 `ICC-ICG-6877-GRE-U-NA-LO`、養膚濕巾盒裝 15 片 `ICC-IWS-6878-GRE-U-NA-LO`（2026-11-10 定案，舊 `…-BX7` 已停用）。盒裝是獨立實體庫存，Shopify 售價＝件數 × 單價（2026-11-20 店主決定）。
- CARE 庫存由 SiteGiant 依 SKU 連接同步：Shopify 規格 SKU 要等於 SiteGiant 庫存 SKU。新增規格後要在 SiteGiant「Shopify 列表」同步該商品，再到「庫存連接」選 Shopify - LUCISSI CARE 連接，並在「審核草稿列表」確認保存，否則 CARE 顯示的是 Shopify 自己的數字（2026-11-20 濕巾單片曾顯示 557、實際 106）。
- 網站伺服器以 Shopify 自訂 App「SAENGAK Order Sync」（Dev Dashboard app 411199766529）的 `SHOPIFY_APP_CLIENT_ID`／`SHOPIFY_APP_CLIENT_SECRET` 走 client credentials 取得 Admin API token（`api/shopify/discounts.ts` 的 `getShopifyAdminAccessToken`），用於折扣、顧客、訂單取消與 COD 貨件核對。網站不讀寫運送設定；2026-11-19 起 App 版本 v4 已移除 `read_shipping`、`write_shipping`（2027-07-01「市場」運送移轉），之後不要加回，也不要用這組金鑰呼叫 `deliveryProfile*`。
- Vercel CLI 不再是 devDependency（其 `@vercel/*` → ts-morph → fast-glob 會帶入沒有修補版本的 `braces`，最新 64.x 仍是如此）；`npm run dev:vercel` 以 `npx --yes vercel@64 dev` 執行。原本只為 Vercel CLI 依賴樹存在的 `overrides` 已全部移除。
- 若之後需要 `overrides`，必須同時被 npm 10（CI 的 Node 22）與 npm 11 的 `npm ci` 接受：npm 10 對部分以版本為鍵的 override 會誤判 lock 不同步。修改後以乾淨目錄的 `npx npm@10.9.4 ci --ignore-scripts` 與 `npm ci` 驗證，不要用 npm 10 重建 lock。
- CI 已恢復完整 `npm audit --audit-level=moderate`；2026-10-16 本機乾淨安裝回報 0 項漏洞，見 `PROJECT_STATUS.md`。

## 既有商品與介面決策

- 保留新版 LUCISSI CARE 視覺、首頁主題與各頁 EditorialHero。
- 文字色最淺用 `gray-500`（#655859）；`gray-400` 只用於圖示與停用狀態。商品價格顯示 `NT$`，商品標籤用品牌紫底。首頁區塊以底色交替區隔，不放空白間隔 section。（2026-10-17）
- 精選商品支援 Shopify featured 等標籤，核心護理商品包含舒緩凝膠。
- 首頁 Solution 支援超值組合、經典單品、全部分類；商品細節依 Shopify 資料呈現。
- 圖片在 `public/images/`。`editorial-v2`、`lucissi-v3`、`lucissi-v4`、`lucissi-v5` 是既有版本目錄，不能未查引用就刪除。

## 商品資訊與宣稱原則（2026-10-15）

- 商品頁的成分、產地、檢驗、認證、專利與品牌授權只能來自 Shopify 實際填寫的資料；程式碼不得補預設宣稱、評分、NEW 標籤或 mock 商品。回歸字串列在 `scripts/verify-public-content.mjs`。
- SAENGAK 原廠文件（產品說明書、CPNP/SCPN 與安全評估含成分表、純素／Halal／MOCRA、ISO 22716）存放在公司 NAS 的 `saengak_kr` 共用資料夾，不在 Git。內褲類目前沒有檢測報告。
- 2026-10-15 比對結果：Made in Korea 有依據；Dermatest 僅見於原廠說明書（濕巾 Excellent、泡沫潔淨露 confirmed）；純素證書效期至 2026-03-19；凝膠與慕斯在 Shopify 的成分及慕斯 pH 與原廠不符；無專利文件。
- 列表與推薦一律有貨優先；商品頁預設第一個有貨規格。
- 商品頁的分頁標題、meta／og description 與分享預覽讀 Shopify 的 SEO 標題／說明（2026-10-19 起），沒填時退回品名與說明摘要。新增商品時要一併填寫 SEO，只寫有依據的事實。網站會自動加「｜LUCISSI CARE」後綴，SEO 標題不要自己加品牌後綴（`formatPageTitle` 也會去掉結尾的「｜LUCISSI CARE／Talk」以防重複）；2026-11-19 起所有上架商品都有 SEO 標題。
- 尺寸表（2026-10-19）：`custom.size_chart` 用 `{ columns, rows, note }` 格式，欄位跟著原廠尺寸圖走，不要硬套腰圍／臀圍／襠深。數值來源是 NAS 上的 LUCISSI 原廠尺寸圖（`/新品設計圖-eva/<SKU>/02-產品尺寸圖&細節圖&體驗圖/`，部分款在蝦皮／MOMO 設計資料夾），不是試算表；原圖沒給的量測就不填。
- 上架規格必須開啟庫存追蹤（`inventory_management` = shopify）且售完停止販售；2026-10-19 曾因 9 個規格未追蹤而零庫存仍可下單。新增商品或規格時要一併檢查。
- 商品圖的件數要和實際內容物一致（2026-10-19）：舒緩凝膠單支商品與組合只放單支包裝袋，不放 7 支裝外盒；濕巾放實際片數。Saengak 原廠商品照（凝膠單支袋、濕巾單片、慕斯）在 NAS `/saengak_kr/innersaengak image (2).zip`，其他原廠照在 `/saengak_kr/產品1`–`產品5`。使用者要求凝膠圖用原廠照，AI 只能用在合成或空景。
- 使用者已接受（2026-10-19）：描述圖中過期的純素認證與非本站顧客的五星評價截圖可保留。
- 內褲材質用詞（2026-12-04 店主決定）：主布非 100% 棉一律不寫「純棉」，寫「棉質」；棉低於一半寫「棉混紡」；沒有成分資料不寫棉。底襠確為 100% 棉才可寫「純棉雙層底襠」。腰線依實際版型（860、861 為中腰），不寫高腰才成立的「腹部包覆」。舒適內搭子分類「棉質內褲」靠品名含「棉質／棉混紡」比對（`matchesCareSubcategory`），改品名時要留意。

## 營運決策（2026-10-16）

- 全站免運門檻為 NT$1,500（2026-10-17 決定比照 LUCISSI 母站，原為 NT$1,499；migration `20261016195154` 已套用正式 Supabase，Shopify 運費規則與 FREESHIP 已改為 1,500）。程式碼預設值在 `src/domain/shipping.ts`（`DEFAULT_FREE_SHIPPING_THRESHOLD`），但 API 與購物車優先採用 Supabase `site_settings.free_shipping_threshold`；三處（程式碼、Supabase、Shopify 運費規則）必須一起改。2026-12-05 店主決定免運比照 lucissi.com：宅配維持 NT$1,500，超商取貨改為滿 NT$699（`DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD`、`site_settings.pickup_free_shipping_threshold`、Shopify 三個超商運費的免運條件，同樣三處一起改；頂部公告列用程式預設值，也要一起改）。FREESHIP（滿 NT$1,500 免運券）在自動免運下沒有額外效果，2026-12-05 店主決定網站隱藏（`HIDDEN_PROMOTION_CODES`），Shopify 折扣未動。購物車配送方式按鈕的免運顯示要各自依門檻判斷（`homeFree`／`pickupFree`），不可共用一個。
- 未達門檻的基本運費為 NT$146（黑貓宅急便常溫宅配，參照 LUCISSI 網站）。`DEFAULT_SHIPPING_FEE` 只是後備值，顧客看到的是 Supabase `site_settings.default_shipping_fee`；改運費時程式碼、Supabase、Shopify 運費三處一起改。
- 首單免運（2026-12-20 店主決定）：不用註冊、滿 NT$199、訪客與會員都能用，只在 CARE。以 Shopify 免運折扣 `FIRSTSHIP` 的啟用狀態與最低消費為準，停用折扣即關閉；改代碼要同步 `src/domain/firstOrderOffer.ts`。訪客只能使用這一組代碼。首單以結帳 Email 在 CARE 的 Shopify 訂單數判斷。舊的會員首單免運（個人代碼、不限金額）已於 2026-12-20 由店主決定關閉：Vercel production 的 `LUCISSI_MEMBER_PERK_ENABLED` 與 `VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED` 都是 `false`，程式保留；改這兩個值要重新部署才生效。
- 配送方式比照 LUCISSI（2026-10-17 讀取兩店 Shopify 後台）：兩店都只有台灣「標準」宅配（NT$146、滿 NT$1,500 免運；CARE 標示 3 至 5 個工作天、出貨地點汐止倉庫），沒有超商取貨運費；國際運費存在但國家未加入市場、實際不開放。母站設定檔已列 7-11（黑貓 NT$118）、全家（NT$65）、萊爾富（順豐 NT$82）但皆關閉。CARE 文案只寫黑貓宅急便常溫宅配，`verify:content` 擋超商取貨宣稱；開通超商取貨前須先建立 Shopify 運費與 ShipAny 門市選擇。
- 付款方式（2026-11-07）：TapPay 信用卡、Tappay ATM、黑貓貨到付款。PayPal、LINE Pay、街口已在 Shopify 停用，等設定完成或審核通過再開。貨到付款流程見 `docs/INVOICE_STANDARD.md`。
- 電子發票開立方法與 LUCISSI 統一（2026-11-07 使用者要求），標準與剩餘差異見 `docs/INVOICE_STANDARD.md`；個人發票不得開空載具。
- 客服使用 Email（`service@lucissi.com`，2026-11-07 與 LUCISSI 統一；它是 GoDaddy 上 `company@lucissi.com` 的別名，信進同一個信箱）與 LINE 官方帳號 `@lucissi`（2026-11-07 使用者指定，新購買的 ID；取代已失效的 `@saengak`）。帳號單一來源在 `src/content/site.ts`，QR code 是 `public/images/line-qr.svg`，內容為 `https://line.me/R/ti/p/@lucissi`；更換帳號時兩者要一起改，商品頁另讀 Supabase `site_settings.line_oa_url`。
- 訪客結帳已決定開放；登入改為會員優惠入口。前後端已隨 PR #37／#38 合併至 `main`，2026-10-16 正式 Vercel API 確認 `530b2c3` 為 Production／Ready／Current，綁定 `lucissicare.com`。正式 Supabase 已存在 migration `20261016024415`，但當日回讀 `guest_checkout_enabled=false`，尚未對外開放。
- 2026-10-16 已建立正式 Turnstile widget 並設定訪客專用 `VITE_PUBLIC_GUEST_CHECKOUT_TURNSTILE_SITE_KEY`／`TURNSTILE_SECRET_KEY`；會員 CAPTCHA 的 `VITE_PUBLIC_TURNSTILE_SITE_KEY` 必須與 Supabase Auth 獨立配置，避免訪客設定誤影響登入。自動瀏覽器出現 300030，仍待真人成功與端到端驗收。
- 正確 app 的六項實際 webhook 已由舊 `www.saengak.com.tw` 原地更新至 `https://lucissicare.com/api/webhooks/shopify`，ID 不變、無重複；新舊端點簽章 smoke 通過。該 app 不使用舊 Supabase Edge Function v8，本次未更新該函式；不能推論所有其他來源均停用它。
- Vercel Firewall 已發布結帳 API 每 IP 每 60 秒 10 次限速；完整付款／發票／認領與營運規則完成前，正式訪客開關維持 false。
- 當日確認 Supabase Auth `mailer_autoconfirm=false`；正確 Shopify 商店 `gh2xgs-zf` 後台的聯絡方式為 Email，且不要求登入結帳。Shopify connector 當時連到另一間 `j97kr5-7b`，不可用該 connector 的結果代替本店設定。完整查核與剩餘步驟見 `docs/GUEST_CHECKOUT_LAUNCH_CHECKLIST.md`。

## 隔離訪客驗收（2026-10-16）

- 指定組織 `tvahbnsbwsnlmwfessvf` 的測試分支 ref 為 `cpgdxvqywuhredsdgvrd`（branch ID `51c87dc4-0fbe-4956-be52-ff3dc19ccc8e`），無正式資料；不可合併測試資料或把測試 Preview 直接提升正式。費用 US$0.01344／小時另加用量。
- 初次分支建立因正式 migration 歷史缺 baseline 失敗；只在分支補 baseline／缺漏 migration 後 rebase 成功。新增明確 service_role coupon CRUD migration 後 hosted pgTAP 213 項通過；正式庫原有權限，尚未套用該新 migration。
- Shopify 真實 TapPay 沙盒訂單 #1008（gid 18952978923587）付款 166 元，測試 webhook 寫入分支；使用者確認訂單信收到。驗證信是另一條 Supabase Auth／Resend 路徑，分支 SMTP 535 已以核准的測試寄信金鑰修復；Resend Delivered、使用者已點信且 Auth email_confirmed_at 有值，使用者在手機受 Vercel 保護阻擋，已寄限時測試存取連結及新登入信，20:22 已確認手機登入，DB 回讀 #1008 已認領且 correct_owner=true。
- `api/invoice/guangmao.ts` 的 Vercel default.fetch 第二參數是 runtime context，不能當 injected fetch。已改直接用 global fetch，新增回歸測試，449 項單元測試通過；修正已透過 `530b2c3` 上正式部署，CI 成功且正式 alias 回讀確認。
- Resend `auth.saengak.com.tw` 網域 Verified；既有 SAENGAK 金鑰僅寄信權限、完整值不可取回。已核准建立僅該網域寄信的測試金鑰並設定分支，驗證信送達。正式 SMTP 是否可用未測；隔離分支原錯誤不能直接當成正式故障。
- #1008 已取消，TapPay 測試 REFUND SUCCESS；發票 AB12361301 開立及作廢皆回讀 99。五項測試 webhook 已刪除，正式六項回讀未變。
- 正式 guest flag 維持 false；TapPay 正式後台仍為測試模式。驗證後認領已通過；真人 Turnstile 已通過隔離桌機前端＋API，手機截圖確認驗證成功；正式設定及營運資料保留規則尚未完成。

- 真人驗證使用 `saengak-web-d2ux-guest-acceptance.vercel.app`（Preview `dpl_HY7KGcAykeeTqqrSKpofn6xE6uDb`），真實 widget 的 Cloudflare／server whitelist 都已加入精確測試 alias；測試完移除該 hostname、alias 與短效分享連結。

## 素材製作記憶

- `creative/` 保存提示詞、manifest、provenance 與改版說明；現在納入 Git。
- `creative/hero-image-review.md` 是 2026-09-08 的歷史工作紀錄，包含當時檢查結果，不能視為本次或目前正式環境驗證。
- `scripts/hero-image-api.mjs` 保存既有 Gemini／Photoroom 製圖流程；金鑰由本機環境取得，工作輸出寫入 `.tmp/image-audit/`。
- 來源紀錄中的歷史本機路徑只是製作出處；對應原始工作檔可能未包含在 Git，不能保證所有圖片可僅憑 repository 完整重製。
- 商品圖應保留真實包裝、標籤、比例，公開網站不可使用 Sandbox 浮水印輸出；具體歷史規格見素材紀錄。
- 商品主圖規範（2026-10-18）：`docs/PRODUCT_IMAGE_STYLE.md`（Ivory Studio：象牙 #F8F5F1 背景、左上柔光、1:1、商品約 70%、無文字貼紙道具）。工具在 `scripts/product-images/`（macOS Vision 去背 + Python 合成）；AI 重繪圖也要再去背合成到同一背景。第一批 27 張在 `creative/product-v1/`，2026-10-18 已上傳 Shopify 並設為第一張（第 14 件因與第 20 件重複改為草稿，第 10 件改為 MEDION 私密淨化凝膠）。主圖顏色以網站預設規格（第一個有庫存的規格）為準；沒有該色實拍照時，改調整規格順序而不是 AI 改色。本機 `.env.local` 的 GEMINI／PHOTOROOM 金鑰目前為空，2026-10-18 改用 Canva generate-image（以原圖為參考）。
- 商品命名與副標（2026-10-18）：同類商品以「腰高＋版型＋材質」區分品名，不可多件同名；副標格式「腰高｜版型／構造｜尺寸或重點」，不用「性感」「暖腹／暖宮」「抗菌」，材質只寫有依據的部分。商品內容 metafield（`lifestyle_showcase`／`craft_details`）的圖片網址要指向仍存在的 Shopify 檔案，重整相簿或刪檔後須一併檢查（2026-10-18 曾有 96 張 404）。
- 商品第二張圖（Daylight Linen，2026-10-18）：26 件已上傳 Shopify 並排第二張（原圖保留在後，第 14 件草稿略過），檔案、來源與參數在 `creative/product-v1/second/`，流程與提示詞在 `creative/product-v1/second/PROMPT_TEMPLATE.md`。使用者決定：內著用 AI 整張重繪（主圖為參考，原廠照只在同色時才給），瓶罐、組合與小物用實品去背合成到 AI 空景（`scripts/product-images/scene.py`），讓包裝字樣維持原廠像素。AI 會改腰頭與包裝小字（13 的 CHESSOLYMPIAD 被寫成小寫 i，主圖 13 同樣問題待對照實品），每張都要逐字核；剪裁特殊的款式（04 低腰比基尼）要平放並明寫版型。Canva generate-image 只回 200px 縮圖，全尺寸要放進自己的暫存設計再 export。

## 商品資料與後台維護（2026-10-19）

- 商品資料在 Shopify，不在程式碼。歷次後台修改的內容與來源記錄在 `docs/shopify/`；修改後執行 `node scripts/shopify-product-snapshot.mjs` 更新 `docs/shopify/products-snapshot.json` 並提交，讓 Git 能比對後台的變動。
- 後台自動化做法（雜湊防錯、shadow DOM、儲存確認、SEO／類別／圖片／JSON 欄位）見 `docs/SHOPIFY_ADMIN_RUNBOOK.md`。寫入前先給使用者看清單，寫入後回讀。
- NAS 原廠資料用 `scripts/nas-readonly.mjs` 唯讀存取；本 repo 是公開的，不要提交 NAS 主機位址、帳號、Keychain 名稱或下載的原廠檔。
- 商品頁檢視報告：`docs/audits/2026-10-18-product-detail-audit.html`；各項處理狀態見 `docs/shopify/README.md`。

## 物流與金流（2026-10-20）

- 兩站共用 ShipAny 帳號，但設定與驗收各自處理。CARE 已有黑貓 COD 啟用、Created 同步草擬、送達回寫及 Shopify Flow 的操作回讀紀錄；現行 Flow 僅對 DELIVERED＋COD＋PENDING＋配送名稱「標準」標記已付款，首筆真實 COD 全流程仍未驗收。匯入不代表可出貨，非 COD 未付款單須人工檢查；送達付款標記與 ShipAny 撥款對帳分開。
- 全家取貨付款為後續階段，尚待方案／API、有效門市驗證、運費、取貨付款確認方式與實單；不沿用黑貓送達 Flow，也不是黑貓 COD 的啟用前置條件。先不裝 Payfy，舊限制方案僅作備案。
- 正式 TapPay／PayPal、光貿配置（2026-10-21 已決定僅用光貿）、ShipAny 運費帳務、結帳開票文字與 Flow 時點仍待確認。銀行資料、金鑰與付費訂閱由使用者操作。詳見 `docs/LOGISTICS_PAYMENTS_PLAN.md` 的現行、待驗證與歷史分區。
- 本輪只整理文件與 PR 描述，未重新查後台或改正式設定；既有回讀不等於本輪驗收。PR #69 的合併與 CI 狀態以 GitHub 為準；文件整合不代表正式服務驗收完成。

## Git 與交接

- 遠端：`https://github.com/charlie6989/saengak_web.git`；主分支：`main`。
- 本次先保存本機快照 `d485e99`，再以 `c93b89e` 合併遠端 `dc54236`；雙方歷史均保留。
- 合併後 `src/`、`api/`、`tests/` 與當時遠端一致；本次新增保存的主要內容是素材製作紀錄、製圖腳本及交接文件。
- 過去 `.gitignore` 排除專案文件與素材紀錄，本次移除相關排除規則；保留金鑰與本機暫存排除。
- `.vercelignore` 仍排除素材工作紀錄等部署不需要的內容；Git 保存範圍與部署上傳範圍不同。
- Git 不包含正式資料庫內容、Shopify 商店資料、DNS、Vercel/Supabase secrets 或完整聊天歷史。後續進度以 `PROJECT_STATUS.md` 與提交歷史更新。
- 部署後舊分頁（2026-11-23）：每次部署後前一版 `/assets/*.js` 會 404。`src/lib/staleChunk.ts` 讓動態 import 失敗時自動重載一次（sessionStorage 防循環 30 秒），`ErrorBoundary` 與 `vite:preloadError` 都會呼叫；不要拿掉，否則開著的分頁換頁會停在「頁面載入發生異常」。
