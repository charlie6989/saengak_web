# 項目狀態

## Shopify 內建店面不設密碼（2027-01-01，店主決定「刻意開放，維持現狀，不要上鎖」）

- 已執行驗證（唯讀，2027-01-01 約 14:22 台北）：CARE 店 `gh2xgs-zf` Admin `onlineStore.passwordProtection.enabled=false`；GET `https://gh2xgs-zf.myshopify.com/` 回 200、`pageType: index` 首頁，不是密碼頁。27 件 ACTIVE 商品同時發布在 Online Store 與 My Store 7 Headless 通路。myshopify 商品頁（`/products/velvet-travel-pouch`）兩次回 429，沒有驗到能否公開打開。
- 決定：店主 2027-01-01 決定內建店面刻意開放、不上鎖。文件中寫「Shopify 線上商店有密碼保護」的舊紀錄（本檔 Merchant Center 一節兩處）與 `src/lib/supabase.ts` 註解已更正。
- 程式碼設定（沒有改）：`src/lib/supabase.ts` 的 `isShopifyStorefrontEnabled`／`isShopifyTagCatalogEnabled`（讀 `VITE_PUBLIC_SHOPIFY_STOREFRONT_ENABLED`／`_TAGS_ENABLED`）已匯出但沒有任何程式引用；`api/create-shopify-cart.ts` 與 `src/lib/shopifyCheckout.ts` 仍保留 Shopify 回「Online Store channel is locked」時的 `SHOPIFY_STOREFRONT_LOCKED` 錯誤處理（防禦用，店面開放時不會觸發）；`scripts/commerce-sandbox-lib.mjs` 的 `online_store` 驗收關卡要求 Online Store 已啟用，與現況一致。
- 正式服務未確認：myshopify 網域是否被搜尋引擎收錄成重複內容、顧客是否直接在 myshopify 店面下單，沒有查。

## 補強「私密部位異味」文章（2026-12-23，店主說「好，先寫異味文章的補強草稿」→「好，照草稿寫入 Shopify，開 PR，通過後合併」）

- 依據（只讀，2026-12-23）：
  - Search Console 近 28 天：全站點擊 25、曝光約 1,660。`/blog/intimate-odor-without-shame` 曝光 289、點擊 0、平均排名 37.7，是全站曝光最多的頁面；「私密部位異味」149（32.5）、「私密處異味」32（49.9）、「下體異味原因」11（52.3）、「私密處有魚腥味怎麼辦」9（44.2）。
  - 同期排名 4–15 名的其他頁面多在 2–10 天內改過或標題已對題，先不動，12/30 再比較：安全褲（482／6.1）、生理褲（248／7.7）、冰絲（136／6.2，「冰絲內褲缺點」13／5.3）、無痕（45／3.7，「無痕內褲缺點」16／2.9、0 點擊）、衛生棉（94／16.3）、保濕（「私密處保濕」8／11.1）。另有少量 AI 助理產生的長問句查詢出現在無痕、冰絲文章。
  - Google「私密部位異味」前 10 名（Chrome，台灣）：7 家私密清潔／保健品牌文章、3 家醫療院所、1 支影片。細讀 SAUGELLA、綠藤、歐洲屋、茂盛醫院與一家整形外科診所：約 2,600–4,700 個中文字，多有氣味種類對照、原因分小標、「味道很重怎麼辦」、飲食說法、常見問題。我們原本約 1,460 字，只寫感染與就醫。
- Shopify（CARE，Article 635246149699）：
  - 內文：新增氣味對照表（兩欄：微酸、鐵鏽、汗味、尿味、魚腥、腐臭）、原因分 4 個小標、「平常可以怎麼做」、6 題常見問題（魚腥味會自己好嗎、洗完澡還有味道、像狐臭、酸酸的、鳳梨／飲食、停經後）、就醫清單補「味道很重或持續好幾天」與發燒；伴侶溝通段縮短移到文末。約 3,030 個中文字。
  - 來源：保留 4 個，新增 Cleveland Clinic〈Vaginal Odor〉（2026-10-01 更新）、Cleveland Clinic〈11 Possible Reasons You Can Smell Yourself Through Your Pants〉（2025-11-25，婦產科醫師 Oluwatosin Goje）、CDC〈About Bacterial Vaginosis〉（2023-12-11）。
  - SEO 標題：「私密部位異味是什麼原因？魚腥味、分泌物變化與就醫時機」→「私密部位異味是什麼原因？魚腥味、酸味怎麼看，平常怎麼做與就醫時機」；SEO 說明同步改寫。文章標題、摘要、標籤、發布日期不變。
  - 用詞決定：濕巾照來源寫「盡量少用、外出臨時用」（本店有賣濕巾、此篇商品卡有濕巾）；來源中「尼龍內褲容易留住味道」沒有寫入（安全褲主布成分未確認）；飲食只寫「氣味強的食物可能暫時改變汗和尿的味道」，並寫明資料沒有提到鳳梨。
  - 做法：草稿提交並推上 GitHub（`538299524f`）後，Chrome 進後台，HTML 模式（CodeMirror）從 GitHub raw 讀入內文整段替換（讀入的 sha256 前 16 碼與本機一致），儲存；再改「搜尋引擎產品資訊」的頁面標題與 Meta 描述，儲存。改前後台內文 3,162 字元，與 Storefront 一致。
  - 檔案：草稿與欄位對照 `docs/shopify/articles/2026-12-23-intimate-odor-reinforcement.html`（內文在 `SHOPIFY-BODY-START／END` 之間）；改前內文 `docs/shopify/articles/2026-12-23-intimate-odor-without-shame-before.html`。
- 已執行驗證：Storefront API 讀回內文與草稿逐字一致（7,421 字元），SEO 標題、說明為新值，標題、摘要、標籤、發布日期不變。Googlebot 取得的正式站 HTML：新 `<title>` 與說明、robots `index,follow`、`dateModified` 2026-12-23，含對照表與常見問題。瀏覽器 375 寬：兩欄表格寬 291px、不需左右滑動、頁面沒有橫向溢出，主控台無錯誤；1024 寬右側欄商品卡正常。
- 已合併（PR #364，merge `2153028`，CI、Vercel 通過、Codex 無意見）。
- 索引（店主同意後，2026-12-23）：Search Console 網址檢查為「網址在 Google 服務中」（已建立索引、導覽標記 1 項有效），按「要求建立索引」後回覆已加入優先檢索佇列；`npm run submit:indexnow` 送出 sitemap 57 個網址（含本文），Bing 回 200。
- 未確認：排名變化（約 2–4 週後看「私密部位異味」等字詞）。

## 安全褲文章的主布寫法改成「主布不是棉」（2026-12-23，店主說「好，照草稿改 Shopify 文章」）

- 原因：文章「LUCISSI CARE 的商品」段寫「商品頁標示主布含尼龍 94%（沒有列出其餘成分）…主布仍是合成纖維」。主布成分仍有三種說法（尼龍 94%／錦綸 86% 氨綸 14%／嫘縈 95% 氨綸 5%），嫘縈不算合成纖維，這句可能寫錯。
- Shopify（CARE，Article 635297660995）：只替換這一句，改為「褲底另外縫一塊棉 100% 的底襠，可以直接當內褲單穿，但要像內褲一樣每天換。主布不是棉，皮膚比較敏感的人，裡面加一件棉質內褲比較保險。」三種說法下都成立；棉質底襠為店主 2026-12-21 確認。其他段落（一般原則提到的合成纖維）不變。
  - 做法：Chrome 進後台文章頁，HTML 模式（CodeMirror）只替換這一句後儲存。改前後台內容與 Storefront `contentHtml` 一致（4,799 字），目標句只出現一次。
  - 改前版本：`docs/shopify/articles/2026-12-23-safety-shorts-underwear-before.html`；改後（目前正式版本）：`docs/shopify/articles/2026-11-22-safety-shorts-underwear.html`（原本的檔案落後於正式版本，這次以 Shopify 讀回內容覆蓋）。
- 已執行驗證：Storefront API 讀回內文＝改前內文只換這一句（逐字比對一致，4,779 字）；標題、標籤、發布時間不變。正式站文章頁顯示新句子，文中不再出現「尼龍」「主布仍是合成纖維」。
- 沒有改（等店主看實品吊牌）：商品頁 `custom.care_specs`「主布：尼龍 94%；底襠：棉 100%」、Merchant feed `g:material`（尼龍）、商品首圖可能用錯款。目前文章不寫數字、商品頁寫尼龍 94%，兩邊不矛盾；確認吊牌後三處一起改成正確成分。
- 沒有要求重新建立索引或送出 IndexNow（只改一句）。

## 安全褲文章開頭連結改成「有棉質底襠、可以單穿」（2026-12-23，店主說「好，照改連結文字上線，開 PR，通過後合併」，分支 `claude/safety-shorts-intro-label`）

- 依據（Search Console，2026-12-23 讀取，只讀）：
  - `/blog/safety-shorts-underwear` 近 3 個月點擊 8、曝光 483、平均排名 6.1，幾乎都在近 4 週；全站近 4 週點擊 25、曝光 1,660，這篇約佔三分之一點擊。
  - 搜尋字詞幾乎都是同一問題：「安全褲還要穿內褲嗎」57 曝光／2 點擊（排名 5.8）、「穿安全褲還要穿內褲嗎」38／2（7.2）、「安全褲可以當內褲穿嗎」27／0（7.0）、「安全褲裡面要穿內褲嗎」22／1（5.0）。「安全褲穿搭」「安全褲」排名 24.6、41。
  - 標題與搜尋描述已直接回答，判斷訪客停留短是看完答案就離開，不是標題不符（推測）。
  - 另見 `/blog/period-underwear-guide` 近 4 週曝光 248、點擊 1，字詞「生理褲可以當內褲穿嗎」「生理褲跟一般內褲差別」，平均排名約 8–10，問題在排名而非標題。
- 程式碼設定：`ArticleProductPlan` 新增 `introLabel`（綁定商品編號）。安全褲文章開頭連結由「看相關款式：」改為「有棉質底襠、可以單穿：冰絲無痕平口安全褲 NT$57 →」，位置與連結不變；安全褲缺貨改連其他商品時自動用回「看相關款式：」。其他文章不變。Shopify 文章正文沒有改。
- 已執行驗證（本機）：Vitest 1,134 項、`npm run build`、`verify:content` 通過；`tsc -p tsconfig.app.json` 仍是原有 20 個錯誤。本機 375 寬看安全褲文章：新前導字在「先說結論」段之後、第一個 H2 之前；生理褲文章仍為「看相關款式：」。
- 已合併（PR #362，merge `ad19c53`，CI、Vercel 通過、Codex 無意見）。正式站實測（2026-12-23，375 寬，`?ga_internal=1`）：新前導字顯示在「先說結論」段之後，無主控台錯誤。
- 未確認：點擊效果（`select_item`，`item_list_id = article_intro`，約兩週後看）。
- 文章末段的主布寫法已於同日改成過渡版（見上一節）。

## 買過就能留評價（2026-12-23，店主說「好，照建議先做程式部分」，分支 `claude/buyer-reviews`）

- 決定：出貨後就能留（不必等送達）；顯示名稱可填暱稱，沒填顯示遮蔽 Email（例如 `c***@gmail.com`，超過 40 字只留 `c***`）；包裹小卡 QR、Shopify 出貨通知信連結不在這次範圍。計畫見 `docs/REVIEWS_BUYER_PLAN.md`。
- 程式碼設定：
  - 新頁 `/review`「留下使用心得」：訂單編號＋結帳 Email＋Turnstile（訪客結帳同一組 site key，action `review_lookup`），通過後列出訂單商品，每件 1–5 星、心得 10–500 字、暱稱選填 20 字。支援 `?order=1001` 帶入訂單編號。不收錄（noindex）、PostHog 不錄影。
  - `POST /api/reviews`：經 `vercel.json` 改寫到 `api/shopify/discounts.ts?resource=reviews`（不新增函式，Hobby 12 個已滿），處理在 `api/_lib/reviews-handler.ts`。`lookup` 回傳商品與 30 分鐘有效的簽章 token（金鑰由 service role key 衍生，不需新環境變數）；`submit` 用 token 寫入；`submit_member` 用會員登入 token。回應不含 Email；查不到、未出貨、Email 不符都回同一個代碼。
  - 資料庫 migration `20261223100000_buyer_reviews.sql`：`product_reviews.user_id` 可空、新增 `reviewer_name`、`source`（`member`／`order_lookup`）；**收回會員直接新增評價的權限**（補上原本只檢查 `user_id` 的缺口）；訪客留評價後再註冊認領訂單時，trigger 把該訂單的評價歸到會員；`lookup_review_order`（同一訂單 10 分鐘失敗 5 次、同一 IP 雜湊 10 次即鎖）與 `submit_order_review` 只有 service_role 能呼叫；嘗試紀錄存在 `private.review_lookup_attempts`，保留 1 天、IP 只存雜湊。
  - 會員中心「撰寫評價」改走 API；出貨（fulfilled／partial 或出貨紀錄成功）即顯示按鈕，已取消或退款不顯示。
  - 商品頁：總覽改為「所有評價皆來自已出貨訂單的真實顧客，並經 LUCISSI CARE 審核。」並加「買過？留下你的心得」；0 則時改為「買過這件商品？用訂單編號和結帳 Email 就能留下心得，不用註冊。」＋「留下心得」按鈕；評價顯示名稱優先用 `reviewer_name`。頁尾與網站地圖加「留下使用心得」。
  - 後台評價管理：顯示訂單編號、商品名稱、來源（會員中心／訂單編號＋Email）。
  - 分析事件 `review_lookup`（`review_result`、`item_count`）、`review_submit`（`review_result`、`rating`、`review_source`），不送訂單編號、Email 或心得。
- 已執行驗證（本機）：
  - 乾淨的 Postgres 17 依序套用全部 migration 成功；新增 pgTAP `supabase/tests/database/buyer_reviews.test.sql` 26 項全過（權限、大小寫與 # 號、Email 不符、未出貨、已取消、會員訂單用帳號 Email、失敗鎖定、重複評價、別人的訂單、星數、訪客認領訂單後評價歸到會員）。
  - Vitest 1,131 項通過（新增 `tests/buyer-reviews.test.tsx` 23 項）；`npm run build` 通過；`tsc -p tsconfig.app.json` 仍是原有 20 個錯誤。
  - 本機瀏覽器：`/review` 桌機與手機版面、`?order=` 帶入；商品頁 0 則時的新文案與按鈕。本機沒有 Turnstile site key，無法實際查詢。
- Codex 審查：第一次提出 2 點（訪客認領訂單後評價沒歸到會員、網域很長時遮蔽 Email 超過 40 字），已修正並重審通過，無未解決項目。
- 正式套用（2026-12-23，店主同意「都可以」）：
  - 合併前在正式 Supabase（`tmqzkagkrzhioftvwbqo`）套用 migration `buyer_reviews`。讀回：`user_id` 可空、`reviewer_name`／`source` 已新增；`reviews_insert_authenticated` 已移除、authenticated 沒有 insert 權限；anon／authenticated 不能呼叫兩個函式、service_role 可以；認領 trigger 存在；`lookup_review_order('abc', …)` 回 `invalid`（不寫入嘗試紀錄）。套用前正式站評價 0 筆。
  - PR #360 合併為 `b3f60de`。
- 正式站驗證（部署後）：`POST /api/reviews` 對錯誤輸入回 400 `REVIEW_INVALID_INPUT`、外站 Origin 回 403；原本 `/api/shopify/discounts` GET 仍回 200；`/review` 標題「留下使用心得｜LUCISSI CARE」、`noindex,nofollow`；頁面無錯誤，`?order=1001` 帶入正常，Turnstile 區塊出現（自動化瀏覽器無法完成驗證，沒有實際查詢）。
- 未確認：真人完成 Turnstile 後的查詢與送出、`review_lookup`／`review_submit` 事件。正式站目前沒有已出貨訂單，完整流程要等第一筆真實訂單出貨。

## 結帳失敗原因的分析事件（2026-12-23，店主說「好，加結帳失敗原因的分析事件」，分支 `claude/checkout-failure-event`）

- 原因：2026-12-23 查 PostHog 與 Vercel，12/1 以後只有 1 個工作階段按過「訪客結帳」（12/8，約 5 秒後離開），12/16 以後沒有任何真實的建立購物車請求；驗證失敗或建立購物車失敗時網站不留紀錄，看不出有沒有顧客卡住。
- 程式碼設定：結帳沒有成功前往 Shopify 時，送 GA4 與 PostHog 事件 `checkout_blocked`（`src/lib/funnelEvents.ts`）。
  - 屬性：`checkout_kind`（guest／member）、`block_step`、`block_reason`、`error_code`（有才送），加上購物車金額與商品 ID。只接受英數代號，Email 或訊息文字會變成 `unknown`。
  - `captcha`：`captcha_error`（附 Turnstile 錯誤碼）、`captcha_timeout`、`captcha_unsupported`、`captcha_stalled`（15 秒沒拿到 token）、`captcha_missing`（沒完成就按送出）。同一次驗證、同一種原因只送一次（`AuthCaptcha` 的 `onIssue`）。
  - `validation`：`invoice_invalid`、`pickup_point_missing`、`email_invalid`。
  - `discount`：`first_order_ineligible`（Email 已有訂單）、`discount_code_invalid`。
  - `create_cart`：`api_error`（附伺服器錯誤代碼，例如 `TURNSTILE_VERIFICATION_FAILED`）、`request_failed`（網路或非預期錯誤）。
  - 內部流量（`?ga_internal=1`、我們的帳號）照舊不進 PostHog，GA4 標記為 internal。
- 已執行驗證（本機）：Vitest 1,108 項、`npm run build` 通過；`tsc -p tsconfig.app.json` 仍是原有 20 個錯誤，沒有新增。本機沒有訪客結帳的 Turnstile 設定，無法在本機瀏覽器操作。
- 預覽站（2026-12-23）：載入的程式含新事件，購物車操作沒有頁面錯誤；預覽站本來就不載入 GA4、PostHog，也沒有訪客結帳的 Turnstile 設定，所以無法在預覽站看到事件。
- 已合併（PR #358，merge `c44a736`，店主說「合併，上線後到正式站確認事件」；Validate、Vercel、Codex 審過最新版本、沒有意見）。
- 正式站確認（2026-12-23，全新無頭瀏覽器、390 寬、`?ga_internal=1`，攔下送往 GA4 的請求、不實際送出）：安全褲 1 件，選訪客結帳、填測試 Email、不選門市。等 19 秒後 GA4 收到 `checkout_blocked`（`tt=internal`、value 57、guest、`captcha`／`captcha_stalled`，無頭瀏覽器的 Turnstile 停住沒有出錯）；按送出後再收到一筆（guest、`validation`／`pickup_point_missing`），畫面同時顯示驗證失敗與「請先選擇取貨門市」。沒有頁面錯誤。PostHog 對內部流量照舊不收，沒有在 PostHog 看到這兩筆。
- 未確認：真實顧客的 `captcha_error` 錯誤碼、`create_cart` 與 `discount` 兩類（需要真的送出結帳才會出現）。

## 實測不註冊結帳（2026-12-22，店主說「好，先實測不註冊結帳」）

- 範圍：沒有改程式碼或 Shopify 設定，沒有下單、沒有輸入付款資料。測試 Email 用 `care-guest-test-1222@example.com`（example.com 不收信）。
- 網站（正式站、全新沒登入的 Chrome for Testing、390 寬、`?ga_internal=1`）：
  - 安全褲 1 件 NT$57：預估運費 NT$69，上方「首次購物再消費 NT$142 即可免運，不用註冊」。
  - 加到 4 件 NT$228：「首單免運已自動套用」，預估運費 NT$0、總計 NT$228；點「訪客結帳（不用註冊）」後說明為「首單免運已套用，不用登入」。
  - Cloudflare Turnstile 出現「驗證您是人類」勾選框；店主手動勾選後仍顯示「安全驗證沒有完成」。推測是 Turnstile 擋自動化控制的瀏覽器（先前無頭瀏覽器也一樣），**不代表一般顧客會失敗，但也沒有證實會成功**。因此沒有走到網站建立購物車與 Email 首單查詢這一步。
- Shopify 結帳頁（改用公開 Storefront 憑證建立與網站相同內容的測試購物車：4 件、`FIRSTSHIP`、測試 Email，開 `checkoutUrl`）：
  - `FIRSTSHIP` applicable，Email 已帶入，訂單摘要原價 NT$358（含運費）劃掉、應付 NT$228。
  - 一般地址：只有順豐宅配 NT$130、黑貓宅配 NT$146，都顯示「免費」。
  - 地址第一行是超商門市格式（`[門市代碼] 地址`，網站選門市後的寫法）：只有 7-11、全家、萊爾富取貨 NT$69，都顯示「免費」。超商選項依地址格式出現，一般地址看不到超商取貨，這是目前設計，不是故障。
  - 付款方式：TapPay 信用卡、TapPay ATM、LINE Pay、貨到付款。停在付款前。
- 未確認：真人瀏覽器的 Turnstile、Email 首單查詢（已有訂單的 Email 是否改回一般運費）、網站選門市後建立的購物車、實際付款與訂單。需要店主用自己的手機或電腦走一次，在 Shopify 付款頁前停下。

## 兩件內褲規格拆成顏色＋尺寸（2026-12-22，店主說「好，照同樣方式拆兩件內褲的規格」）

- 商品：隱形中腰無痕女內著（Product 7811204743235）、中腰蕾絲無痕內褲（Product 7811229483075），CARE Shopify `gh2xgs-zf`。只改 Shopify 商品資料，沒有改程式碼。前後值與還原用資料：`docs/shopify/underwear-option-split-2026-12-22.json`；`docs/shopify/products-snapshot.json` 已重新產生。
- 改動（Shopify 後台，Chrome 操作）：
  - 隱形中腰：選項「規格」18 個值（「[款式一] 隱形中腰無痕內褲-<顏色>,<尺寸>」）改成「顏色」（翠綠幽夢、絲膚魅影、咖啡色、橘色、黑羽優雅、純白嬌媚）＋「尺寸」（M（40-49kg）、L（50-60kg）、XL（56-70kg））。尺寸字串沿用原值；XL 的 56-70kg 和 L 的 50-60kg 重疊，沒有改。
  - 隱形中腰主圖 alt：第 5～9 張原本是供應商檔名，看圖後改寫（純白嬌媚平拍、純白嬌媚＋黑羽優雅平拍、六色平拍、翠綠幽夢去背平拍等）；第 10～14 張去掉「[款式一] 隱形中腰無痕內褲-…,<尺寸>」只留顏色。第 9 張的顏色是依圖片判讀（灰綠色，對應翠綠幽夢）。描述內 6 張圖 alt 已是「細節展示」，沒改。
  - 中腰蕾絲：選項「規格」12 個值改成「顏色」（極雅黑、霧灰色、櫻花粉、裸膚色）＋「尺寸」（M（40-50kg）、L（50-60kg）、XL（60-70kg））。圖片 alt 不含選項字串，沒改。
  - 兩件的 variant ID、SKU、價格（NT$54／NT$66）、庫存、庫存政策（deny）與 variant 圖片都沒變。選項值順序已在後台拖曳排好；這次拖曳有成功，安全褲的顏色順序仍維持上一節的樣子。
  - 過程中曾把中腰蕾絲「櫻花粉 L」誤存成 XL，隨即改回 L；最後回讀已確認。
- 已執行驗證（2026-12-22）：
  - 後台 JSON 回讀：兩件的每個 variant 的 ID／SKU／庫存／圖片／價格／庫存政策與寫入前一致，顏色與尺寸對應正確。
  - Storefront API 回讀：選項「顏色」「尺寸」，值的順序如上；中腰蕾絲極雅黑 XL、櫻花粉 XL `availableForSale: false`（庫存 0），其餘可售；隱形中腰 18 個都可售。
  - 正式站 390 寬（無頭瀏覽器，新的瀏覽器環境）：兩頁都顯示「顏色」「尺寸」兩排按鈕；中腰蕾絲 XL 顯示「（缺貨）」並劃線；隱形中腰選橘色＋L 加入購物車為 variant 43718640009283、NT$54；中腰蕾絲選櫻花粉＋L 為 variant 43718688571459、NT$66。只有刻意擋掉的分析請求失敗。
  - Merchant feed：item id 仍是商品 ID，`g:color` 分別為翠綠幽夢、極雅黑，有庫存，54／66 TWD。
- 沒處理：隱形中腰圖片上的供應商貼紙（「7A 桑蠶絲」字樣）沒動；這是圖片內文字，不是我們寫的文案，要不要換圖待店主決定。

## 安全褲規格拆成顏色＋尺寸、整理商品圖（2026-12-22，店主說「好，照計畫修改安全褲」）

- 商品：冰絲無痕平口安全褲（CARE Shopify `gh2xgs-zf`，Product 7811245015107）。只改 Shopify 商品資料，沒有改程式碼。前後值與還原用資料：`docs/shopify/shorts-option-split-2026-12-22.json`；`docs/shopify/products-snapshot.json` 已重新產生（同時帶入 12/07 以來其他商品的庫存變動）。
- 改動（Shopify 後台，Chrome 操作）：
  - 規格：原本只有一個選項「規格」，18 個值是「顏色,尺寸」合在一起（前一節寫 16 個是算錯）。改成「顏色」（雪紗白、極雅黑、杏奶膚、霧灰色、香芋紫、甜心粉）＋「尺寸」（M（40-50kg）、L（50-60kg）、XL（60-70kg））。18 個 variant 的 ID、SKU、價格 NT$57、庫存、庫存政策與 variant 圖片都沒變。顏色順序沿用後台原順序，沒有調整（拖曳排序沒有成功）。
  - 描述圖：移除 2 張重複的平拍（黑 `06_1433064`、白 `07_1433065`，和 SKU_01、SKU_02 同色），剩 6 張，alt 從「涼感冰絲無痕內褲 細節展示」改成「冰絲無痕平口安全褲｜<顏色> 平拍」。顏色依圖片判讀（SKU_05 為淡紫，對應香芋紫）。
  - 主圖 alt：第 5～8 張原本是供應商檔名（「涼感冰絲無痕內褲 - 主圖_0x_….jpg」），改成品名＋顏色＋「穿著示意／平拍」；第 9、10 張去掉「,M（40-50kg）」只留顏色。
  - 沒處理：多數圖片上的工廠吊牌（計畫內先不動）。
- 已執行驗證（2026-12-22）：
  - 後台 JSON 回讀：2 個選項、6×3 值、18 個 variant 的 ID／SKU／庫存／圖片／價格與寫入前一致；描述 6 張圖、無重複；主圖 alt 如上。
  - Storefront API 回讀：選項「顏色」「尺寸」；香芋紫 XL `availableForSale: false`（庫存 0），其餘 17 個可售。
  - 正式站 390 寬（無頭瀏覽器，新的瀏覽器環境，不是店主的購物車）：商品頁顯示「顏色」「尺寸」兩排按鈕；選香芋紫後 XL 顯示「（缺貨）」並劃線；選霧灰色＋L 加入購物車，購物車紀錄為 variant 43718718685251「霧灰色 / L（50-60kg）」NT$57。除了刻意擋掉的分析請求，沒有頁面錯誤。
  - Merchant feed（`/merchant-feed.xml`）：item id 仍是 7811245015107，`g:color` 雪紗白、有庫存、57 TWD。
- 之後：隱形中腰無痕女內著與中腰蕾絲無痕內褲已在 12/22 用同樣方式拆開（見上一節）。

## 整體視覺審視後的下單流程修正（2026-12-22，店主說「好，開 PR，通過後合併」）

- 審視範圍：12/22 以手機（390）與桌機（1280）看正式站首頁、商品列表、安全褲／凝膠／生理褲商品頁、〈生理褲是什麼〉與購物車（加入凝膠單支，沒有進結帳頁）。最接近下單的三個問題先改；其餘列在下方「尚未處理」。
- 改動：
  - 未登入的購物車：「訪客結帳（不用註冊）」改成主要按鈕放上面，「登入結帳（使用會員優惠）」改成次要按鈕（`src/components/feature/SignedOutCheckoutActions.tsx`）。原本最顯眼的是登入按鈕，和首單免運「不用註冊」的說法相反。
  - 購物車沒選過配送方式時預設超商取貨（`DEFAULT_DELIVERY_METHOD`，`src/lib/pickupPoints.ts`）。原本預設宅配，商品頁寫運費 NT$69、購物車卻估 NT$130（凝膠單支總計 NT$219）。已選過的訪客照原本紀錄；後台關閉超商取貨時照常顯示宅配。
  - 商品頁價格下方：有首單免運時，第一行改成「首次購物滿 NT$199 免運，不用註冊・加入後還差 NT$X」，第二行縮小寫「非首次購物：超商取貨運費 NT$69，滿 NT$699 免運」。原本第一行是「加入後還差 NT$642 免運」，和下一行的首單免運互相矛盾。
- 已執行驗證：`npm run typecheck`、`npm test`（新 `tests/purchase-decision-shipping.test.ts` 與更新的 `tests/guest-checkout-ui.test.tsx`）、`npm run build`、`npm run verify:content` 通過。Vercel 預覽部署以 390 寬打開凝膠與安全褲：價格下方兩行如上（凝膠還差 NT$110、安全褲還差 NT$142）；加入凝膠後購物車預設超商取貨、預估運費 NT$69、總計 NT$158；沒有頁面錯誤。預覽站沒有開訪客結帳，只顯示「登入會員後結帳」，訪客按鈕順序由元件測試確認，正式站要合併後再看。
- 合併與正式站（2026-12-22）：PR #352 合併（`f67b8d4`），合併前 Validate、Vercel、Codex（最終版，沒有意見）通過。部署後正式站 390 寬：凝膠、安全褲價格下方第一行是首單免運與差額（NT$110、NT$142），第二行是非首次購物門檻；加入凝膠後購物車預設超商取貨、預估運費 NT$69、總計 NT$158，主要按鈕「訪客結帳（不用註冊）」、次要按鈕「登入結帳（使用會員優惠）」；沒有頁面錯誤。沒有進結帳頁。
- 小調整（同日，店主說「先做首頁運費門檻、商品卡說明、文章聲明的小調整」）：
  - 首頁主視覺下方的免運連結：首單免運啟用時改寫「首次購物滿 NT$199 免運，不用註冊」並連到 `/promotion`（`HeroSection.tsx`，用和公告列相同的 `useAnnouncedFirstOrderOffer`）；沒有首單免運時維持一般門檻、連到 `/faq`。
  - 商品卡：有 Shopify 副標（`custom.subtitle`，27 件商品都有）就用副標當一行重點、最多兩行，沒有副標才用描述第一句（`ProductCard.tsx`）。列表／搜尋（`search/page.tsx`）、首頁商品區、熱銷頁原本沒把副標傳給卡片，已補上。精選商品頁（`/best-rated`）給爬蟲的備援內容同步改用副標（`cardSummary`，`middleware.ts` 與 `fetchListingProducts` 的 `details` 查詢多取 `custom.subtitle`），依 Codex 審查意見修正，避免爬蟲看到的文字和卡片不同。
  - 合併與正式站（2026-12-22）：PR #353 合併（`1376b91`）。合併前 Validate、Vercel 通過；Codex 審查第一版提出上述爬蟲備援意見，修正後的版本 Codex 未重新審查，店主決定直接合併。部署後正式站 390 與 1280 寬：首頁連結「首次購物滿 NT$199 免運，不用註冊」→ `/promotion`；`/products` 前 8 張卡片顯示副標；〈生理褲是什麼〉聲明為一行，手機正文第一段在 1172px（桌機 919px）；沒有頁面錯誤。以 Googlebot UA 讀 `/best-rated`，備援內容為「價格｜副標」，例如「NT$20｜韓國製造｜弱酸性 pH 5.5｜可沖散濕巾」。
  - 文章：非醫療聲明從大色塊縮成一行小字，保留「不能取代醫師診斷、身體不適請諮詢婦產科醫師」（`blog/page.tsx`）。手機目錄原本就預設收合，不變。
  - 已執行驗證：typecheck、`npm test`（新 `tests/visual-small-fixes.test.tsx`）、build、verify:content 通過。Vercel 預覽部署 390 與 1280 寬：首頁連結文字與 `/promotion` 正確；商品列表前 8 張卡片都顯示副標；〈生理褲是什麼〉聲明為一行，手機正文第一段從 1329px 上移到 1172px（桌機 1027→919）；沒有頁面錯誤。
- 尚未處理（審視發現，之後再決定）：所有商品 0 則評價且只有會員能留評價；安全褲圖片上的工廠吊牌（見下一節）。安全褲規格按鈕與重複平拍已在 12/22 處理（下一節）。

## 文章表格：三欄以上在手機改成卡片（2026-12-22，店主說「好，開 PR，通過後合併」）

- 原因：網站把三欄以上的表格設最小寬度 32rem、在框內左右捲動，畫面沒有提示。12/22 以 390 寬實測 16 篇公開文章，6 篇的最右欄幾乎看不到：〈益生菌、清潔慕斯、保濕凝膠怎麼分〉「容易混淆的地方」只露 4%、〈私密處清潔產品怎麼挑〉（四欄）「要留意」0%、〈無痕內褲缺點〉「原因」12%、〈生理褲是什麼〉「吸收型月經褲」4%、〈安全褲還要穿內褲嗎〉「內褲外面再加安全褲」15%、〈私密處除毛〉「要注意」11%。比較兩種東西的表格，讀者只看得到一種。
- 程式：`src/lib/articleTables.ts` 的 `prepareArticleTables` 取代文章頁原本的包框程式；三欄以上的表格外框加 `.article-table-wrap--stack`，每格依表頭加 `data-label`（表頭格空白就不加），表頭列加 `.article-table-head`。`src/index.css` 只在 640px 以下把這類表格改成一列一張卡片：第一格當卡片標題，其他格上方顯示欄名；同時蓋掉 32rem 最小寬度。兩欄表與桌機不變。不用改 Shopify 內文，之後的新文章也適用。
- 已執行驗證：`npm run typecheck`、`npm test`（含新 `tests/article-tables.test.ts`）、`npm run build`、`npm run verify:content` 通過。本機開發伺服器（讀正式 Shopify 文章）以 390 與 1280 寬打開 6 篇與兩篇兩欄表文章：390 寬時 6 篇都是卡片、沒有格子超出框、頁面沒有橫向溢出；1280 寬維持表格、沒有溢出；兩欄表兩種寬度都維持表格；沒有頁面錯誤。
- 合併與正式站（2026-12-22）：PR #350 合併（`d0950cc`），合併前 Validate、Vercel、Codex（最終版，沒有意見）都通過。部署後正式站 CSS 含新規則；headless 以 390 與 1280 寬打開同樣 8 篇：390 寬 6 篇三欄表都是卡片、沒有格子超出框、頁面沒有橫向溢出；1280 寬維持表格；兩篇兩欄表兩種寬度都維持表格；沒有頁面錯誤。

## 新文章：私密處乾燥要保濕嗎（2026-12-22，店主說「好，照草稿上線，開 PR，通過後合併」）

- 選題：Search Console 過去 90 天（12/22 讀取，資料到 12/20）「私密處保濕」9 次曝光、平均第 10.6 名、0 次點擊，帶到〈益生菌、清潔慕斯、保濕凝膠怎麼分〉；含「乾」的查詢只有 1 則。搜尋量小，要看長期效果。舊文章講產品用途，新文章講乾燥本身，兩篇互相連結。
- 內容：用表分外陰乾與陰道乾；常見原因（雌激素降低、藥物、有香味的產品與沖洗等）；外陰照皮膚科衛教減少刺激、擦無香料保濕；陰道保濕劑與潤滑劑的差別、哪些東西不要放進陰道；停經前後；就醫時機；5 題常見問題。Shopify 欄位與內文在 `docs/shopify/articles/2026-12-22-intimate-dryness-moisturize.html`，handle `intimate-dryness-moisturize`，標籤「健康知識、私密護理、公開」。
- 和商品的關係：本店三款外陰保濕品（MEDION 凝膠、Saengak 舒緩凝膠、雙層精華噴霧）都標示只用於外部肌膚、成分含多種植物萃取。皮膚科衛教建議用無香料、成分簡單的保濕並避開成分表很長的產品，所以文中寫「外陰已經紅、癢、破皮時先用成分簡單的保濕」，本店凝膠寫成平常沒有不適時的選擇，並寫明不能放入陰道、不能當潤滑劑。不放商品連結。
- 來源（2026-12-22 讀原文）：NHS〈Vaginal dryness〉（2025-07-24 審閱）、Cleveland Clinic〈Vaginal Dryness〉（2026-02-03 更新）、Cleveland Clinic〈What Works for Vaginal Dryness〉（2022-02-15）、衛福部更年期衛教（國健署，113-04-19 更新）、NHS〈Symptoms of menopause〉（2026-05-19 審閱）、PCDS〈Vulval care〉（2025-10-02 更新）、英國皮膚科醫學會〈Vulval skincare〉（2023-05 更新，下次審閱 2026-05 已過）。讀不到：Mayo Clinic（403）、ACOG（402）。長庚醫訊陰道雷射一文讀過但不引用（介紹自費雷射）。
- 圖片：Codex CLI 0.163.0 內建生圖各 1 張（窗邊木層板上打開的無標示保濕霜罐、白色棉質內褲、玫瑰色毛巾、一杯水；無人物、無文字、無商品包裝），裁成 `public/images/talk/*-intimate-dryness.*`，提示詞與 sha256 在 `creative/talk-v1/manifest.json`；`editorialImages.ts` 登記 handle。
- 已上線：合併前在 CARE Shopify「SAENGAK Talk」建立文章 635542995011（2026-12-22 08:50 UTC+8 公開）。內文由 GitHub 上已提交的檔案讀入（長度與 sha256 和本機一致），用後台 HTML 模式寫入；標籤用挑選器加入；作者為預設帳號。
- 上線後修正：手機寬度檢查發現比較表是三欄，網站把三欄以上的表格設成在框內左右滑動（`src/index.css` 的 `table:has(tr > :nth-child(3))`），「陰道」那欄要往右滑才看得到，畫面上沒有提示。改成外陰、陰道各一張兩欄表（文字不變），同日更新 Shopify 內文。
- 回讀（Storefront API，修正後）：標題、摘要、標籤（健康知識、公開、私密護理）、SEO 標題、SEO 說明一致；內文正規化空白後一致。
- 正式站驗證（合併前）：Googlebot 取得 `<title>`、說明、robots `index,follow`、canonical。Headless 瀏覽器以 390 與 1280 寬打開：8 個小節、兩張表共 6 列、7 筆查核來源、站內文章連結正常，沒有橫向溢出，表格不用左右滑動。這篇沒有登記文章內商品卡（`src/domain/articleProducts.ts`），側欄顯示一般的「推薦日常護理」。封面圖與 og:image 要等本 PR 部署後才會換成新圖，合併前是預設圖。
- 順便補驗：〈衛生棉多久換一次〉手機寬度（390）整理表 7 列、12 筆來源、沒有橫向溢出（12/21 因 Vercel 驗證頁沒驗到，12/22 已能打開）。
- 合併與部署（2026-12-22）：PR #348 合併（`9913334`）。Codex 只審過第一版（`da8ddae`，沒有意見）；之後的表格修改與狀態文件沒有重審。部署後正式站 og:image 為 `share-intimate-dryness.jpg`，封面與分享圖回 200，sitemap 與 llms.txt 都列入本文；llms.txt 中〈衛生棉多久換一次〉的摘要也隨這次部署更新。
- 索引（店主同意後，2026-12-22）：Search Console 網址檢查為「Google 無法辨識的網址」，按「要求建立索引」後回覆已加入優先檢索佇列；`npm run submit:indexnow` 送出 sitemap 57 個網址（含本文），Bing 回 200。

## 補強「衛生棉多久換一次」文章（2026-12-21，店主說「好，照草稿更新，開 PR，通過後合併」）

- 原因：Search Console 2026-09-22 至 12-20 這篇有 71 次曝光、0 次點擊、平均第 17.3 名；查詢以「m巾幾耐換一次」（10 次，第 30 名）、「衛生棉多久換一次」（第 9.7 名）、「夜用衛生棉多久換一次」（第 13.7 名）、「護墊多久換一次」（第 64 名）為主，原文沒有談夜用、護墊與生理褲。
- 內容：只改「衛生棉多久換一次？」一段與開頭一句（加「衛生巾、M 巾」說法）：
  - 最前面加整理表（日用、量多、夜用、護墊、棉條、月亮杯、吸收型月經褲）。
  - 白天時數並列臺大醫院（2～4 小時）與 Cleveland Clinic（至少每 4～6 小時），寫成「濕了就換，量少也不要拖過 4～6 小時」。
  - 新增夜用、護墊、生理褲三個小節，並連到〈內褲底襠是什麼？〉。
  - 其他段落不動。
- 來源：新增 Cleveland Clinic〈Menstrual Pads 101〉（2025-10-17）、臺北榮總《榮總人》第 483 期（本機抽出 PDF 原文核對護墊建議）、Cleveland Clinic〈What Is Period Underwear and Does It Work?〉（2022-02-07），都在 2026-12-21 讀過原文；FDA〈Menstrual Pads and Liners〉同日重讀，頁面日期仍是 2026-07-06。來源依出現順序重新編成 [1]～[12]。
- 沒寫的：夜用衛生棉最多可用幾小時（查到的來源都沒有寫時數）；「液體衛生棉」查詢意圖不明。
- 欄位：SEO 標題改為「衛生棉多久換一次？夜用、護墊、棉條怎麼換，生理期怎麼清潔」，SEO 說明同步更新；文章標題、摘要、標籤、網址不改。
- 文件：`docs/shopify/articles/2026-11-23-period-cleansing-pad-change.html` 原本落後於 Shopify（濕巾已改為「標示無添加香料」、生理褲名稱已改為「棉質」），這次以 Shopify 正式版本為底稿，檔案與正式版本重新一致。
- 已上線：合併前在 CARE Shopify 更新文章 635298119747 的內文、SEO 標題與說明（內文由 GitHub 上已提交的檔案讀入，用後台 HTML 模式寫入）。Storefront API 讀回：SEO 標題、SEO 說明一致，內文正規化空白後一致，文章標題、摘要、標籤、發布日期沒有變。PR #347 的 CI、Vercel 與 Codex 審查完成、沒有意見後合併（`e3208c7`）。
- 正式站驗證：Googlebot 取得新的 `<title>` 與說明、robots `index,follow`、canonical。Chrome 桌機寬度：整理表 7 列、3 個新小節、12 筆來源、連到底襠文章的連結都正常，沒有橫向溢出。
- 手機寬度：12/21 因 Vercel 對這台電腦的 headless 請求顯示驗證頁而沒驗到；12/22 補驗通過（見上方乾燥文章一節）。
- llms.txt 摘要：#346 只改文件，Vercel 以 Ignored Build Step 略過建置，當時仍是舊文字；12/22 #348 部署後已更新。文章頁不受影響（即時讀 Shopify）。
- 索引（店主同意後，2026-12-21）：Search Console 網址檢查為「網址在 Google 服務中」，按「要求建立索引」後回覆已加入優先檢索佇列；`npm run submit:indexnow` 送出 sitemap 56 個網址，Bing 回 200。

## 新文章：內褲底襠怎麼挑（2026-12-21，店主說「好，照草稿上線，開 PR，通過後合併」）

- 選題：Search Console 2026-09-22 至 12-20 有 5 則像 AI 搜尋助手代問的長句提問（褲底材質會不會悶、敏感肌避開哪些材質、不顯痕又不悶）帶到本站；站上沒有專門講底襠的文章。
- 內容：吊牌怎麼看底襠成分（標準檢驗局《服飾標示基準》四之一、七、九款）、棉質底襠不等於全棉（Cleveland Clinic）、嫘縈與蠶絲底襠沒有可比較的醫療資料所以不判斷、穿法洗法與就醫時機，最後依底襠成分分三組列 11 款內褲。Shopify 欄位與內文在 `docs/shopify/articles/2026-12-21-underwear-gusset-how-to-choose.html`，handle `underwear-gusset-how-to-choose`，標籤「選購指南、生活美學、公開」。
- 商品資料：2026-12-21 正式站商品頁的「材質」逐款比對。冰絲無痕平口安全褲主布待店主確認，不列；側邊細帶三角褲、雙細帶高衩三角褲、字母寬腰頭女內褲沒有成分資料，不列。冰絲無痕波浪邊三角褲與中腰蕾絲無痕內褲的資料寫「裡布」，文中照寫，未改成底襠。
- 來源（2026-12-21 讀原文）：Cleveland Clinic〈5 Underwear Tips〉（2025-03-19）、〈Vulvar Dermatitis〉（2026-02-13 更新）、英國皮膚科醫學會〈Vulval skincare〉（2023-05 更新，標示的下次審閱 2026-05 已過）、NHS〈Thrush〉（2023-07-28 審閱，下次審閱 2026-07 已過）、標準檢驗局《服飾標示基準》（112-05-18 生效）。
- 圖片：Codex CLI 0.163.0 內建生圖各 1 張（木質抽屜櫃上翻開褲底的白色棉質內褲與膚色無痕內褲、摺好的玫瑰色內褲、洗衣網袋；無人物、無文字），裁成 `public/images/talk/*-underwear-gusset.*`，提示詞與 sha256 在 `creative/talk-v1/manifest.json`；`editorialImages.ts` 登記 handle。
- 已上線：PR #345 的 CI、Vercel 與 Codex 審查完成、沒有意見。合併前在 CARE Shopify「SAENGAK Talk」建立文章 635535720515（2026-12-21 15:49 UTC+8 公開）：內文由 GitHub 上已提交的檔案讀入（長度與 sha256 和本機一致），用後台 HTML 模式寫入；標籤用挑選器加入；作者為預設帳號。之後合併（`c5fc18e`），部署後 sitemap 與 llms.txt 列入本文。
- 回讀（Storefront API）：標題、Meta 描述、摘要、標籤（公開、生活美學、選購指南）一致；內文正規化空白後一致。SEO 標題存成空白（與文章標題相同，Shopify 沒有另存），網站改用文章標題，正式站 `<title>` 與 og:title 都正確。
- 正式站驗證：Googlebot 取得 `<title>`、robots `index,follow`、canonical、og:image `share-underwear-gusset.jpg`、BlogPosting 四張圖；facebookexternalhit 取得相同 og:title／og:image；五張圖檔都回 200。Headless 瀏覽器以 390 與 1280 寬打開：主圖與描述性 alt、9 個小節、5 筆查核來源、商品連結正常，沒有橫向溢出，公告列顯示首單免運；兩種寬度各有 1 筆資源載入失敗，推測是檢查時刻意擋掉的分析服務，沒有逐一確認網址。
- 索引（店主同意後，2026-12-21）：Search Console 網址檢查為「Google 無法辨識的網址」，按「要求建立索引」後回覆「已將網址加入優先檢索佇列」；`npm run submit:indexnow` 送出 sitemap 56 個網址（含本文），Bing 回 200。
- 未驗證：Google 與 Bing 實際收錄時間；真實手機畫面。

## 頂部公告列改放首單免運（2026-12-21，店主說「好，把首購免運放到公告列」，同日同意合併上線）

- 原因：公告列是每個訪客最先看到的文字，手機原本只寫超商取貨滿 NT$699 免運。
- 程式碼設定（`src/components/feature/AnnouncementText.tsx`）：Shopify `FIRSTSHIP` 折扣啟用時顯示首單免運，停用或讀取失敗時顯示原本的滿額免運。
  - 手機：LUCISSI 的日常照護系列｜首次購物滿 NT$199 免運（放不下「不用註冊」）。
  - 平板（640 以上）：加「，不用註冊」。桌機（1024 以上）：再加超商取貨滿 NT$699、宅配滿 NT$1,500 免運。
- 讀取方式：`useAnnouncedFirstOrderOffer` 每次開站只讀一次，站內換頁沿用，避免換頁時閃回舊文字。剛開站、API 回應前（約 1.5 秒）會先顯示滿額免運。優惠在瀏覽途中停用時，重新整理才會更新；購物車與結帳仍各自讀最新狀態。
- 已執行驗證：型別檢查、1089 項測試、建置通過；本機模擬開啟、停用、API 失敗三種情況，320 到 1280 共 8 種寬度都放得下、沒有橫向溢出；換頁時沒有閃回舊文字，也沒有新增請求。
- 已上線（PR #344，`5148bc7`，CI、Vercel 與 Codex 審查完成、沒有意見）：正式站首頁、客服頁、安全褲文章頁在 320、390、768、1280 寬都顯示對應文字，沒有溢出或頁面錯誤；從客服頁換到商品頁沒有閃回舊文字、沒有新增請求。當時 `FIRSTSHIP` 開放、最低消費 NT$199。
- 未驗證：真實手機畫面（只用模擬寬度）。

## 修正結構化資料的運送政策（2026-12-21，店主說「好，照這個方式修正，先用 Google 測試確認」，同日同意合併上線）

- 問題：PR #342 上線後用 Google 複合式搜尋結果測試檢查安全褲商品頁，商家資訊與產品摘要有效，但「運送政策」有 2 個無效項目：`hasShippingService` 缺少必填的 `shippingConditions`。27 個商品頁寫法相同。
- 修正：宅配與超商取貨的 `ShippingService` 各加固定 `@id`（`#shipping-home`、`#shipping-pickup`）與兩個運送條件（未達門檻收費、達門檻 0 元，配送地區台灣）。門檻與運費仍取自 `src/domain/shippingMethods.ts`。
- 已執行驗證：把程式產生的安全褲商品資料貼進 Google 複合式搜尋結果測試，沒有無效項目（產品摘要、商家資訊有效）；型別檢查、1088 項測試、建置通過；本機以正式商品資料產生 27 個商品頁，運費都符合門檻，欄位都在 schema.org 定義內。
- 已上線（PR #343，`f8354ac`）：正式站 27 個商品頁的運費、門檻與運送條件都正確。用安全褲正式網址重跑 Google 測試：商家資訊、產品摘要、導覽標記有效，沒有無效項目；「運送政策」類別沒有另外列出。

## 商品結構化資料加上超商取貨運費（2026-12-21，店主說「好，把超商取貨 NT$69 加進結構化資料」，同日同意合併上線）

- 原因：商品頁 JSON-LD 只列宅配 NT$130，沒有列超商取貨。原本刻意不列（不是送到地址），店主這次決定加入。
- 程式碼設定：`offers.shippingDetails` 改成兩筆，用 `hasShippingService` 標明種類：宅配（`FulfillmentTypeDelivery`，NT$130、滿 NT$1,500 為 0）與超商取貨（`FulfillmentTypeCollectionPoint`，NT$69、滿 NT$699 為 0）。規則在 `src/domain/structuredDataShipping.ts`，伺服器 HTML 與商品頁共用。
- 與 Merchant Center 的關係：那邊 2026-12-05 已有「超商取貨」NT$69、滿 NT$699 免運的方案，而且 Google 以 Merchant Center 設定優先；這次是讓網頁資料一致，不會改變 Merchant Center 的設定。
- 限制：用程式預設值，不讀 `site_settings`。運費、門檻改變或停用超商取貨時，要同步改程式。首單免運沒有寫進結構化資料。
- 已執行驗證：型別檢查、全部測試、建置通過；在本機以正式商品資料產生全部 27 個商品頁的伺服器 HTML，運費都符合門檻（26 個為宅配 130／超商 69，1 個滿 NT$699 為宅配 130／超商 0），Product 資料的欄位都在 schema.org 定義內；瀏覽器端抽查安全褲商品頁，兩筆運費相同、沒有頁面錯誤。
- 已上線（PR #342，`49a74c5`）：正式站 27 個商品頁都有兩筆運費。Google 測試發現運送政策缺必填欄位，見上一節。

## 首單免運露出：文章頁、常見問題、llms.txt（2026-12-21，店主說「開始做首購免運露出」，同日同意合併上線）

- 原因：2026-12-20 檢查數據時，文章頁、常見問題與 `llms.txt` 都沒有提到首單免運，頁首只寫超商取貨滿 NT$699 免運。
- 程式碼設定：
  - 文章頁「本篇相關商品」下方加一行「首次購物滿 NT$199 免運，不用註冊」（手機在正文商品卡，桌機在右側欄；`src/components/feature/FirstOrderNote.tsx`）。
  - 常見問題在運費那題後面多一題「第一次購買有免運優惠嗎？」。
  - `llms.txt` 的購物說明多一行，建置時讀正式站 `/api/shopify/discounts`；讀不到時略過並警告，不擋部署。
  - 文案集中在 `src/content/promotionGuide.ts`（`firstOrderSummary`、`promotionFirstOrderText`），商品頁與優惠頁也改用同一份，畫面文字不變。
- 開關與金額以 Shopify 的 `FIRSTSHIP` 折扣為準：停用後文章頁與常見問題不再顯示；**`llms.txt` 要重新部署才會移除。**
- 已執行驗證：型別檢查、全部測試、建置通過（建置出的 `llms.txt` 有這一行）；本機以正式站的折扣資料模擬開啟與停用，390 與 1280 寬檢查文章、常見問題、優惠、商品頁共 20 項，沒有橫向溢出或頁面錯誤。
- 已上線（PR #341，`12b6aa3`）：正式站 390 與 1280 寬檢查 2 篇文章、常見問題、優惠、商品頁共 10 項都顯示正確；`llms.txt` 已有首單免運一行。
- 限制：常見問題的伺服器 HTML 與 FAQPage 結構化資料不含這一題（伺服器不查折扣狀態，避免停用後仍宣傳），不執行 JavaScript 的 AI 爬蟲只能從 `llms.txt` 讀到。頁首公告列沒有改。

## 安全褲商品頁寫上「棉質底襠可單穿」（2026-12-21，店主說「先照草稿上線，主布成分我再確認」）

- 商品：冰絲無痕平口安全褲（CARE Shopify `gh2xgs-zf`，Product 7811245015107）。店主已確認底襠是另外縫的棉質布料。
- 已執行（Shopify 後台，Claude 經 Chrome）：
  - `custom.subtitle`：平口安全褲｜冰絲無痕｜棉質底襠可單穿。
  - `custom.highlights`：4 點改寫，第一點是棉質底襠、可以直接當內褲穿，也可以穿在內褲外面。
  - 商品說明第二段：補底襠棉 100%、單穿要每天更換、主布不是棉，皮膚敏感的人裡面加一件棉質內褲。
  - 搜尋標題與描述：加入棉質底襠可單穿。
  - `custom.highlights`、`custom.lifestyle_showcase`、`custom.craft_details` 原本叫客人看腰圍、臀圍，但尺寸表只有建議體重，3 處都改成建議體重。
- 已驗證：Storefront 回讀，上述欄位與草稿相同，品名、價格、規格、圖片、標籤、材質欄等其他欄位未變；正式站爬蟲 HTML 與訪客畫面（390 與 1280 寬、`?ga_internal=1`）都是新內容，舊文字消失，沒有橫向溢出或頁面錯誤。
- **待店主確認：主布成分有三種說法。** 1688 商品屬性寫尼龍 94%（目前 `custom.care_specs` 與安全褲文章採用）；供應商照片的腰內印標約可讀為錦綸 86%、氨綸 14%、底襠純棉 100%（解析度低）；商品首圖的印標是 RAYON 95%、SPANDEX 5%。要以實品印標為準；確認後同步改 `care_specs`、安全褲文章（Article 635297660995），並檢查首圖是否用錯款。這次的新文案沒有寫主布數字。
- 未完成：商品圖沒有拍到棉質底襠，待店主補拍。`/merchant-feed.xml` 快取更新後已是新名稱與新說明；Google Merchant Center 下次抓取後的結果尚未確認。
- 備份：更新前的欄位只存在本機 `reports/product-safety-shorts/`（不進版本控制）。

## 5 篇文章的商品資料更正（2026-12-20，店主確認安全褲有另外縫的棉質底襠後說「有，照草稿更新這 5 篇文章」）

- 原因：文章寫於商品頁補上材質之前，內容和現在的商品頁不符。例如把主布棉 46.7%、底襠嫘縈 100% 的雲朵棉混紡中腰三角褲寫成「純棉、雙層棉質底襠」，也違反 2026-12-04 的材質用詞規則。
- 已執行（CARE Shopify `gh2xgs-zf` 後台的 HTML 檢視，只替換 9 處文字，沒有重貼全文）：
  - 安全褲（Article 635297660995）2 處：寫明主布含尼龍 94%、底襠棉 100%，可單穿但要每天換；裡面搭配的內褲改推薦棉質高腰舒適內褲。
  - 純棉 vs 冰絲（Article 635297955907）2 處：棉質系列與冰絲系列改列各款主布與底襠成分。
  - 無痕內褲（Article 635292188739）2 處：「高腰蕾絲無痕內褲」改為「中腰蕾絲無痕內褲」；換回棉質款改推薦棉質高腰舒適內褲。
  - 生理褲（Article 635292352579）1 處：改為「棉質高腰防漏生理褲」並補成分。
  - 生理期私密清潔（Article 635298119747）2 處：同一商品名稱；濕巾改寫「商品頁標示無添加香料」。
- 已驗證（同日）：
  - Storefront 回讀：5 篇內文與預先算好的結果逐字相同；標題、摘要、搜尋標題與描述、發布時間不變；其他文章未改。
  - 正式站：爬蟲 HTML 與訪客畫面（390 與 1280 寬、`?ga_internal=1`）都是新句子，舊句子與舊商品名稱連結已消失，沒有橫向溢出或頁面錯誤；`dateModified` 已更新。
  - 儲存後約 1 分鐘內，訪客畫面有 4 篇仍拿到舊內容（Storefront API 延遲），之後重查都已更新。
- 未執行：沒有要求 Google 重新檢索，也沒有送 IndexNow。sitemap 的 `lastmod` 要等下次正式建置才會更新。
- 備份：更新前的文章資料只存在本機 `reports/article-corrections/`（不進版本控制）。

## 關閉舊的會員首單免運（2026-12-20，店主說「好，關掉舊的會員首單免運」，分支 `claude/close-member-perk`）

- 原因：舊優惠要註冊領碼、不限金額，和不用註冊、滿 NT$199 的首單免運重疊，只買 NT$20 也會免運。
- 已發代碼（正式 Supabase `partner_member_perks`，只讀）：共 2 筆，都是我們的測試帳號，1 筆已使用、1 筆已失效，沒有未使用的代碼。
- 已執行（Vercel `saengak-web-d2ux` production，Claude 用店主已登入的 Vercel CLI）：`LUCISSI_MEMBER_PERK_ENABLED` 與 `VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED` 都改為 `false`。程式沒有刪，之後可以再開。
- 生效方式：環境變數要重新建置才會套用。直接重新部署同一版會被專案的 Ignored Build Step 取消（只有文件以外的檔案有變更才建置），所以由這個 PR 更新 `.env.example` 說明，合併後觸發建置。只改文件的合併也不會建置（PR #336 就沒有），GitHub 上的 Vercel 狀態仍顯示成功。
- 關閉前的正式站（訪客、375 寬）：`/promotion` 仍顯示「會員首單免運」卡片；以無效登入呼叫領碼 API 回 401（開啟中；關閉後應回 503）。
- 已合併（PR #337，merge `56728d9`，店主說「合併」；CI 通過，Codex 無意見），Vercel 正式部署 `dpl_A5qzdnXNQ2TS4rEFLkP7aDzVeHnj` Ready。
- 關閉後的正式站（同日，訪客、375 寬、`?ga_internal=1`）：`/promotion` 領取卡片消失；領碼 API 由 401 變 503；首頁、商品頁、優惠頁與購物車的首單免運（滿 NT$199）照常，沒有頁面錯誤。
- 未確認：登入後的註冊完成頁與會員中心沒有實際看（與優惠頁同一個卡片元件、同一個開關）。

## 首單免運：不用註冊、滿 NT$199（2026-12-20，店主選「先做首單優惠」→「首單免運、不用註冊、滿 NT$199」，分支 `claude/guest-first-order-free-shipping`）

- 規則：首次在 CARE 購物、商品滿 NT$199 免運，訪客與會員都能用；每人一次；宅配與超商取貨皆適用；不與其他折扣碼併用；已達滿額免運（超商 NT$699、宅配 NT$1,500）時不使用。母站 lucissi.com 是另一間 Shopify 商店，不適用。
- Shopify（已在 CARE 後台 `gh2xgs-zf` 建立，Claude 經 Chrome）：免運折扣 `FIRSTSHIP`（id 1512719974467），所有顧客、所有國家、最低消費 199、每位顧客限用一次、不可併用、無結束日，狀態「生效中」。
- 程式設定（已上線）：
  - 開關就是 Shopify 折扣本身：`/api/shopify/discounts` 回傳 `firstOrderOffer`（代碼與最低消費），折扣停用就回 null，網站改回原本的會員領碼文案，不必改程式。最低消費也跟著 Shopify 走。直接以代碼查詢，不受折扣清單前 50 筆限制（Codex 審查指出：會員個人代碼每人一筆，會把它擠出清單）。
  - 購物車滿最低消費自動套用，未達時顯示差額，「湊免運推薦」改用這個差額。規則在 `src/domain/firstOrderOffer.ts`。
  - 訪客只能帶 `FIRSTSHIP`，其他代碼仍回 `GUEST_DISCOUNT_REQUIRES_LOGIN`。
  - 首單判斷：`/api/create-shopify-cart` 在 Turnstile 或會員驗證之後，以 Shopify Admin `customerByIdentifier.numberOfOrders` 查 Email（`api/_lib/first-order.ts`）。已有訂單（含已取消）就不帶代碼，購物車改回一般運費並請顧客重新確認。查詢失敗或超過 4 秒時放行，由 Shopify 的每人一次把關。
  - 文案：首頁免運區塊、商品頁、優惠頁、購物車、訪客結帳說明、隱私權政策（Email 用途與更新日期）。
  - 同時發出的 `/api/shopify/discounts` 請求共用一次。
- 原本的「會員首單免運」（登入領個人代碼、不限金額、60 天）當時沒有關閉（同日稍後店主決定關閉，見上一節），優惠頁與註冊完成頁仍可領；只是首單免運開放時，首頁、商品頁與購物車不再推銷它。用過個人代碼的 Email 已有訂單，不能再用首單免運；先用首單免運的，個人代碼在第一筆訂單付款後停用。例外：第一筆是貨到付款、尚未付款時，先前已領的個人代碼仍可用一次（原本就有的時間差）。
- 已執行驗證：
  - 正式 Shopify（公開 Storefront 憑證建測試購物車，沒有下單）：NT$171 加台灣地址回 `applicable: false`；NT$228 時順豐 NT$130、黑貓 NT$146、7-11／全家／萊爾富 NT$69 都折到 0，應付 NT$228。
  - 本機 375 寬（模擬 `firstOrderOffer` 回應）：滿額自動套用、未滿顯示差額與推薦商品、首頁、商品頁、優惠頁文案。
  - Vitest、build、`verify:content`、`verify:supabase`、兩種 `npm audit` 通過；`npm run typecheck` 通過但根 tsconfig 只有 references、不檢查程式，另跑 `tsc -p tsconfig.app.json`，只剩 20 個原有錯誤，沒有新增。
- 已合併（PR #335，merge `0bd7134`，店主說「合併」；CI 通過；Codex 審過 `501b70f`，提出的一個問題已在 `5c526fb` 修正，修正後未再審），Vercel 正式部署成功。
- 正式站實測（2026-12-20，全新訪客瀏覽器環境、375 寬、網址加 `?ga_internal=1`，沒有送出結帳）：
  - `/api/shopify/discounts` 回傳 `firstOrderOffer` `FIRSTSHIP`／199；公開優惠券仍只有 WELCOME100。
  - NT$171 顯示「首次購物再消費 NT$28 即可免運，不用註冊」；NT$228 顯示「首單免運已自動套用」，宅配與超商運費都是 NT$0；點訪客結帳顯示「首單免運已套用，不用登入」。
  - 首頁與商品頁文案正確，沒有頁面錯誤。
- 未確認：Email 首單查詢的實際結果（要通過 Turnstile 才會執行，需店主用買過的 Email 走一次訪客結帳；CARE app 先前已證實具顧客權限）、訪客完整結帳、真實訂單。

## 數據分析與文章開頭加一行商品連結（2026-12-17，店主問「請分析最近數據 並給予改善建議 目前還是沒有訂單」→ 選第 3 項說「好」，分支 `claude/article-intro-product-link`）

- 數據（只讀）：
  - CARE 從沒有外部訂單：Supabase 6 筆都是我們的會員測試單，已全部取消或退款。
  - 外部真人訪客（排除我們與 PageSpeed）：12/14–12/17 共 6 個工作階段，約一天 1–2 人。
  - Search Console 近 28 天：曝光 1,060（12/9 為 405）、點擊 14、平均排名 13.7。
  - 從 Google 進安全褲文章的兩位（12/16、12/17）分別停留 9 秒、7 秒。文章開頭就給答案，看完就離開，捲不到約 23% 處的商品卡；上線以來 `select_item` 0 次。
  - 商品 NT$38–124，超商運費 NT$69、滿 NT$699 免運：只買一件時運費比商品貴。
  - 母站 lucissi.com 12/2–12/16 有 13 筆訂單，平均約 NT$940，全部超商取貨、從 lucissi.com 進站。從母站點到 CARE 約一週 1 人。
  - PostHog 錄影 AI 分析稱 12/15 Android 訪客「點『查看商品』沒反應」：本機 360 寬實點可正常進商品頁，事件紀錄也沒有點卡片的紀錄，未被證實。
- 程式：
  - `splitArticleBlocks` 多切出 `intro`（第一個 H2 之前），只有 `early: true` 的文章才切；談症狀的文章不變。
  - 開頭之後放一行文字連結 `ArticleIntroProductLink`：「看相關款式：商品名 價格 →」，只放依文章挑的第一個有貨商品、不放圖。手機與桌機都顯示，原本的商品卡位置不變。
  - 點擊事件 `select_item`，`item_list_id` 為 `article_intro`。
- 已執行驗證：
  - typecheck、Vitest 107 檔 1,049 項、build、`verify:content` 通過。
  - 本機 375 寬看安全褲文章：連結在「先說結論」段之後、第一個 H2 之前（頁面約 16% 處），連到 `/product/7811245015107`，整頁只有 1 個。
  - 本機看異味文章：沒有開頭連結，商品卡照舊。
  - 本機 1024 寬看生理褲文章：顯示「棉質高腰防漏生理褲 NT$69」。
  - 本機 `/api/shopify/discounts` 回 500：本機開發站沒有後端金鑰，原本就會，與這次修改無關。
- CI 修正（同一個 PR）：`npm audit --audit-level=critical` 出現 vite 7.3.7 開發伺服器的嚴重弱點（GHSA-p4f5-76q4-ffq7，只影響開發用的 dev server，正式站套件稽核為 0），vite 升到 7.3.8（固定版本）。本機兩種 audit 都是 0，typecheck、Vitest 1,049 項、build、`verify:content` 重跑通過。
- 已合併（PR #331，merge `e33fd16`，店主說「合併」；CI 通過，Codex 審過功能 commit `0c4a5da` 無意見，後補的 vite 升級 commit `1b6b9a0` Codex 未再審），Vercel 正式部署成功。
- 正式站實測（2026-12-18，Claude 內建瀏覽器 375 寬，網址加 `?ga_internal=1`，PostHog 未載入）：安全褲文章「看相關款式：冰絲無痕平口安全褲 NT$57 →」在結論段之後、「先看褲底」H2 之前（頁面約 16% 處），整頁 1 個，連到 `/product/7811245015107`。
- 未確認：`article_intro` 點擊數（樣本很小，約 12/30 前後看）；正式站其他文章與桌機寬度未逐篇看（本機已看生理褲 1024 寬、異味文章不顯示）；母站導流與運費門檻要店主決定，尚未處理。

## 生理褲文章補常見問題、改搜尋標題（2026-12-14，店主說「好，寫草稿」→「可以，上線」）

- 來源：Search Console 近 28 天（資料到 12/11）`/blog/period-underwear-guide` 曝光 59、排名 10.8、點擊 0。看得到字詞的只有 8 次曝光：「生理褲衛生棉」3（排名 14.7）、「生理褲可以當內褲穿嗎」2（11.0）、「生理褲跟一般內褲差別」2（12.5）、「生理褲多久換一次」1（27.0）；其餘被 Google 匿名。
- 已執行（CARE Shopify 後台 `gh2xgs-zf`，Claude 經 Chrome；店主看過草稿後同意）：
  - Article 635292352579：在「什麼時候該看醫師」之後、「LUCISSI CARE 的生理期用品」之前，新增「常見問題」（h2）與 3 個 h3 問答：跟一般內褲差在哪、還要墊衛生棉嗎、多久換一次。「可以當內褲穿嗎」文章已有同名段落標題，沒有重複。
  - 搜尋標題由「生理褲是什麼？要搭配衛生棉嗎、跟一般內褲差在哪、可以平常穿嗎」改為「生理褲要墊衛生棉嗎？能當內褲穿嗎、跟一般內褲差在哪」。搜尋描述、頁面標題、文章摘要不變。新段落只用文章內原有的資訊與來源註腳。
- 已執行驗證：Storefront API 讀回正文去掉新增段落後與修改前逐字相同，頁面標題、摘要、搜尋描述不變；正式站 `<title>` 已是新文字，伺服器輸出的 HTML 含 3 個新問答；Search Console 網址檢查「網址已在 Google 上」，已要求建立索引，回覆加入優先檢索佇列。
- 未確認：排名與點擊變化（約 2–4 週後看）；樣本很小，效果可能看不出來；沒有用手機看排版（同樣的 h2／h3 樣式在安全褲文章桌機檢視正常）。

## 12/9–12/14 數據復盤與三篇文章補常見問題、改搜尋標題（2026-12-14，店主說「這幾天數據表現怎樣」→「好，先寫草稿」→「可以，上線」）

- 數據（台北時間 12/9 到 12/14 查詢當下，只讀）：
  - Supabase `tmqzkagkrzhioftvwbqo`：訂單、結帳連結、新會員、會員登入、評論、提問、收藏都是 0（最後訂單 11/9、最後新會員 12/3）。Vercel 近 5 天伺服器錯誤 0。
  - PostHog（專案 774518，排除兩台 Mac、店主手機、PageSpeed 與爬蟲）：從 Google 進站約 6 位（純棉 vs 冰絲 2、安全褲 2、商品頁 2），從 lucissi.com 1 位，直接進常見問題 1 位；沒有加入購物車、沒有 `select_item`；`nav_click` 只有店主手機；`utm_campaign=order_confirmation` 0 位。另有 Mac Edge 1470 寬（台灣）12/10 逛 56 分鐘 11 頁，不在已知名單，判斷可能是自己人，未確認。
  - Search Console 近 28 天（資料到 12/11）：點擊 9、曝光 645、平均排名 15.1（12/9 基準 4／405／16.7）。安全褲 145 曝光／排名 7.9／3 點擊（基準 76／8.4）；純棉 vs 冰絲 42／6.9／1（基準 23／8.4）；生理褲 59／10.8／0（基準 31／11.7）。改寫只有 2–3 天資料，多數是原本的上升趨勢。品牌字「lucissi」65 曝光、排名 6.7、0 點擊；私密異味文章 134 曝光但排名約 39。
- 依頁面看查詢字詞（Search Console 篩選單頁）：
  - 安全褲：「安全褲還要穿內褲嗎」「穿安全褲還要穿內褲嗎」「安全褲可以當內褲穿嗎」「安全褲裡面要穿內褲嗎」共 78 曝光，排名 7.7–8.9。
  - 無痕內褲：「無痕內褲缺點」10 曝光、排名 3.3、0 點擊；另 4 次是 AI 搜尋式的長問句（變鬆、捲邊、敏感肌材質、底襠材質與悶熱）。
  - 純棉 vs 冰絲：查詢都是「冰絲內褲缺點」「冰絲缺點」「冰絲是什麼材質」，沒有「純棉 vs 冰絲」，但原本搜尋標題以後者開頭。
- 已執行（CARE Shopify 後台 `gh2xgs-zf`，Claude 經 Chrome；Shopify 連接器需要重新登入所以沒用；店主看過草稿後同意）：
  - 安全褲（Article 635297660995）：在「什麼時候該看醫師」之後、「LUCISSI CARE 的商品」之前，新增「常見問題」（h2）與 5 個 h3 問答：可以當內褲穿嗎、裡面要穿內褲嗎、怎麼看有沒有底襠、夏天兩層會不會太熱、要每天洗嗎。搜尋標題與描述不變。
  - 無痕內褲（Article 635292188739）：在「不管哪一種，這兩件事都適用」之前新增「常見問題」與 2 個 h3 問答（變鬆捲邊是尺寸還是洗法、底襠材質會不會影響悶熱）。搜尋標題改為「無痕內褲缺點有哪些？透氣嗎、會卡臀、洗了會翹邊嗎」，描述改為列出三個缺點。
  - 純棉 vs 冰絲（Article 635297955907）：只改搜尋標題為「冰絲內褲缺點有哪些？冰絲是什麼材質、和純棉哪個好」與描述；正文與頁面標題不變。
  - 三篇的頁面標題與文章摘要都沒改；新段落只用文章內原有的資訊與來源註腳。內文用後台 HTML 檢視（CodeMirror）在指定位置插入，沒有整段重貼。
- 已執行驗證：
  - Storefront API 讀回：三篇頁面標題、摘要不變；兩篇正文去掉新增段落後與修改前逐字相同，冰絲正文完全相同；搜尋標題與描述是新文字。
  - 正式站 HTML 的 `<title>`、meta description 已是新文字，兩篇的「常見問題」已在伺服器輸出的 HTML 裡。
  - Chrome 桌機檢視安全褲文章（`?ga_internal=1`，PostHog 未載入）：常見問題使用既有的 h2／h3 樣式，排版正常。
  - Search Console 網址檢查三篇都是「網址已在 Google 上」，已按「要求建立索引」，回覆加入優先檢索佇列。
- 未確認：排名與點擊變化（約 2–4 週後比對上述字詞）；Google 是否採用新的描述（Google 可能自行改寫摘要）；手機版排版（沒有用手機看）。無痕與冰絲兩篇樣本很小（10 與 6 次曝光），效果可能看不出來。

## /products 由伺服器內嵌首屏商品列表（2026-12-14，店主說「好，開分支做」，分支 `claude/products-inline-first-screen`）

- 背景：PageSpeed 手機 `/products` LCP 7.3 秒（PR #318）。主程式載完後，前端還要再向 Shopify 抓一次商品列表才能畫出卡片。middleware 原本就會為 SEO 與預載首圖查一次 Shopify。
- 程式碼設定：
  - 列表查詢（欄位、`first: 100`、暢銷排序）拆到 `src/lib/productListQuery.ts`，前端 `getShopifyProducts` 與 middleware 共用同一份。
  - `middleware.ts` 的 `/products`（含分類、標籤、搜尋參數，頁面都是先載入同一份列表再在前端篩選）多查一次同樣的列表，把 Storefront `products.edges` 原樣放進 `<script type="application/json" id="product-list-data">`。這次查詢與原本的查詢同時進行；失敗或格式不對就不放。
  - `src/lib/productListPrefetch.ts`：進站時先讀內嵌資料，用與網路請求相同的 `productsFromEdges` 轉換；讀一次就移除。讀不到、JSON 壞掉或格式不對時，照舊向 Shopify 抓。站內換頁回到列表頁仍重新抓。
  - JSON 用既有的 `scriptSafeJson` 跳脫 `<`、`>`、`&`，不會跳出 script 元素。`application/json` 不會執行，不受 CSP 影響。
- 大小：目前 27 件商品，內嵌資料約 88 KB 未壓縮。預覽站 `/products` 傳輸量約 17 KB（壓縮後）。
- 已執行驗證：
  - 本機：typecheck 通過；107 個測試檔共 1,048 項通過；build、verify:content 通過。
  - 新增的 middleware 測試：查詢與變數和前端相同、前端讀回的商品與網路請求相同、Shopify 失敗或格式不對時不內嵌、商品名稱含 `</script>` 時無法跳出。
  - 新增的預抓測試：有內嵌資料時不發請求、壞掉時改抓、其他頁面不讀。
  - 預覽部署（2026-12-14，店主 Chrome 桌機，未節流，各 1 次）：
    - `/products` 與分類頁 HTML 都內嵌 27 項；首頁沒有。
    - 預覽 `/products` 載入後完全沒有向 Shopify 抓列表；正式站同頁在約 0.4 秒時發出一次列表請求。
    - 前 4 張卡片與正式站相同；分類頁正確篩出 9 項，唯一的 Shopify 請求是分類頁的相關文章。
    - 主控台沒有錯誤。
    - LCP 預覽 0.61 秒、正式站 0.94 秒（桌機未節流，只供參考）。
  - 回應時間：預覽與正式站 TTFB 都在 0.4–1.2 秒之間浮動，沒有看到明顯變慢。
- 合併與部署：PR #323 於 2026-12-14 合併（merge commit `254601f`），Vercel 正式部署成功。
  - 正式站 `/products`、分類頁、帶 `utm_source` 的 `/products` 都內嵌 27 項，傳輸量約 17 KB。
  - 首頁沒有內嵌；未篩選的 `/products` 仍預載 2 張首排卡片圖。
- 正式站重量（2026-12-14，pagespeed.web.dev 手機，2 次；API 免費額度用完）：

  | 次 | 網址 | 分數 | FCP | LCP | 實際追蹤的 LCP 渲染延遲 |
  | --- | --- | --- | --- | --- | --- |
  | 前（PR #318） | `/products` | 76 | — | 7.3 秒 | 約 1 秒 |
  | 1 | `/products` | 76 | 1.1 秒 | 7.1 秒 | 1,060 毫秒 |
  | 2 | `/products?utm_source=psi2` | 77 | 1.1 秒 | 6.7 秒 | 360 毫秒 |

  - 關鍵路徑上已沒有 Shopify 列表請求。LCP 改善有限，因為模擬節流的瓶頸在頻寬：
    - 頁面載入 18 個 Google 中文字型檔，約 1,165 KiB（`src/lib/webFonts.ts`：Noto Sans TC 300–900、Noto Serif TC、Cormorant Garamond）；
    - 兩個各約 160 KiB 的主程式分塊；
    - 全頁共 2,278 KiB。
  - 下一步可評估的是字型載入方式。

## 後台移除寫死的管理員 email（2026-12-14，店主說「好，開分支做」，分支 `claude/remove-hardcoded-admin-emails`）

- 背景：檢查公開 repo 內部文件時發現：
  - `src/pages/admin/AdminMembers.tsx`、`AdminStaff.tsx` 各有一份 `KNOWN_ADMINS` 個人信箱清單；
  - `api/admin-users.ts` 用一個寫死的信箱當作角色備援；
  - 這些信箱會進公開 repo，也會打包進正式站的後台 JS。
  權限本身沒有漏洞：後台 API 與 `get_admin_profiles` RPC 都只認伺服器端 `app_metadata.role`。
- 程式碼設定：
  - `api/admin-users.ts` 的名冊角色只看 `app_metadata.role`：`admin` 才是管理員，沒有或其他值一律是會員。
  - 兩個後台頁的第三層備援（API 與 RPC 都失敗時直查 `profiles`）不再比對寫死信箱。這時只能認出目前登入的管理員本人，其他管理員可能暫時列在會員清單。
  - 新增 `tests/no-hardcoded-personal-emails.test.ts`：`api/`、`src/` 不得有未遮蔽的個人信箱，後台不得再有 `KNOWN_ADMINS`。
  - `tests/admin-users-api.test.ts` 新增一項：沒有 admin 角色的帳號一律列為會員。
- 已執行驗證（本機）：
  - 新測試在修改前的原始碼上 3 項都失敗，修改後通過。
  - typecheck 通過；107 個測試檔共 1,041 項通過。
  - build、verify:content（219 個檔案）通過。
  - 打包後的 JS 已沒有個人信箱。
- Supabase 讀回（2026-12-14，SAENGAK Production，唯讀；查詢用 email 雜湊比對，不帶原文）：
  - 原本寫死的 3 個信箱都已設 `app_metadata.role = admin`。
  - 全站 `role = admin` 的帳號共 3 個，正好是這 3 個。
  - 結論：合併後後台名冊分類不變。
- 未確認：後台畫面需要管理員登入，未在瀏覽器實測。
- 合併與部署：PR #322 於 2026-12-14 合併（merge commit `e3116c2`），Vercel 正式部署成功。正式站後台分塊 `AdminMembers-BG2Jjr8y.js`、`AdminStaff-BS0HazsS.js` 已沒有個人信箱與 `KNOWN_ADMINS`。

## GitHub 範本與 CODEOWNERS 失效引用修正（2026-12-14，店主說「先修失效連結」，分支 `claude/fix-github-dead-links`）

- 背景：比對 8/22 備份分支時發現，`.github` 仍引用 2026-08-23（commit `a9f2ebd`）刻意移出公開 repo 的內部文件，以及不存在的 `SECURITY.md`。這些文件不從備份補回。
- 程式碼設定：
  - `.github/ISSUE_TEMPLATE/config.yml`：「Handoff and launch status」連結原指向 `docs/DEVELOPMENT_LAUNCH_HANDOFF.md`，改為「Project status」，指向 `docs/PROJECT_STATUS.md`。私下回報漏洞的連結不變（repo 已開啟 private vulnerability reporting）。
  - `.github/pull_request_template.md`：維護開關檢查項原本指向 `docs/00_DECISION_LOG.md`，改指實作位置：`api/create-shopify-cart.ts` 與 `src/pages/admin/SiteSettings.tsx`。
  - `.github/CODEOWNERS`：移除不存在的 `/SECURITY.md`。
  - 新增 `tests/github-references.test.ts`，檢查三件事：
    - 範本引用的 repo 內檔案都存在；
    - CODEOWNERS 列的路徑都存在；
    - 檢查器確實抓得到引用。
- 已執行驗證（本機）：
  - 新測試在修正前的版本上會報出 3 個失效引用，修正後通過。
  - typecheck 通過；106 個測試檔共 1,038 項通過。
- 合併與部署：PR #321 於 2026-12-14 合併（merge commit `1e7125e`），Vercel 部署成功；GitHub 上開 issue 頁的連結已可正常開啟（HTTP 200）。
- 未處理：公開的 8/22 備份分支 `codex/pre-force-main-backup-20260822` 和 main 在 `a9f2ebd` 之前的歷史仍含這些內部文件。是否處理由店主決定。

## CSP 移除不再使用的 cdn.jsdelivr.net（2026-12-13，店主說「好，開分支做」，分支 `claude/csp-drop-jsdelivr`）

- 背景：PR #317 把 Remix Icon 改為自架子集後，網站原始碼（`src`、`api`、`index.html`）已沒有任何從 jsdelivr 載入的資源，CSP 的 `font-src`、`style-src` 仍允許它。
- 程式碼設定：`vercel.json` 的 CSP 從 `font-src` 與 `style-src` 移除 `https://cdn.jsdelivr.net`；`scripts/production-surface-lib.mjs` 的必要 CSP 清單與其測試資料同步移除；`tests/icon-font.test.ts` 新增檢查，CSP 不得再允許 jsdelivr。`cdnjs.cloudflare.com` 不在這次範圍。
- 已執行驗證（本機）：typecheck、105 個測試檔 1,035 項、`scripts/production-surface-lib.test.mjs` 7 項、build、verify:content 通過。
- 合併與部署：PR #319 於 2026-12-13 合併（merge commit `0cdfb51`），Vercel 正式部署成功。正式站 `/`、`/products`、商品頁、`/checkout` 的 CSP 回應標頭都已沒有 jsdelivr；`font-src` 剩 `'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com`，`style-src` 剩 `'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com`。
- 正式站實測（2026-12-13，店主 Chrome，只開頁面不點按鈕）：首頁、`/products`、商品頁、`/login`、`/faq` 主控台都沒有 CSP 違規訊息（先以自行寫入的 console.error 確認主控台確實有記錄）；remixicon 字型狀態 loaded，沒有向 jsdelivr 發出請求。結帳頁 TapPay 網域未變動，未另外實測付款流程。

## Remix Icon 圖示字型改自架子集（2026-12-13，店主說「好，開分支做字型自架」，分支 `claude/self-host-remixicon`）

- 背景：PageSpeed 手機（PR #314）把 `cdn.jsdelivr.net` 的 `remixicon.css` 列為擋住畫面的資源（預估省 920 毫秒），整套字型 162 KiB；網站只用到 106 個圖示。
- 程式碼設定：
  - `index.html` 移除 jsdelivr 的 remixicon 樣式表與 preconnect；`src/main.tsx` 改為匯入 `src/styles/remixicon.css`，跟主樣式表打包成同一個 CSS。
  - `src/assets/fonts/remixicon-subset.woff2`（7.5 KB，建置後檔名帶雜湊、可長期快取）只含用到的 106 個圖示；`font-display: block`，與原本相同不會先閃出方框。
  - `scripts/build-icon-font.mjs`（`npm run build:icons`）掃描 `src` 與 `index.html` 的 `ri-` 名稱（包含 `ri-${…}-line` 這類用變數組出的名稱），從 devDependency `remixicon@4.3.0`（與原 CDN 同版本）產生子集與 CSS；需要本機 Python fontTools 與 brotli。
  - `tests/icon-font.test.ts`：原始碼用到的圖示都要在子集裡（新增圖示忘了重跑會失敗）、子集不多放、字碼與套件一致、殼層不再連 jsdelivr。
  - CSP 的 `cdn.jsdelivr.net` 合併當時暫時保留；同日由分支 `claude/csp-drop-jsdelivr` 移除（見下一段）。
- 已執行驗證（本機）：typecheck、105 個測試檔 1,034 項、build、verify:content 通過；fontTools 確認子集字型 106 個字碼與 CSS 完全對應。本機手機寬 375 檢查 `/products`、商品頁、`/faq`、`/promotion` 共 122 個圖示都有字形、remixicon 字型狀態 loaded、沒有向 jsdelivr 發出請求。
- 合併與部署：PR #317 於 2026-12-13 合併（merge commit `f63031a`），Vercel 正式部署成功。預覽與正式站 HTML 都已沒有 jsdelivr 樣式表與 preconnect；正式站 CSS 改從 `/assets/remixicon-subset-5EMmtFVd.woff2` 載入（`font/woff2`、`max-age=31536000, immutable`）。
- 正式站重量（2026-12-13，pagespeed.web.dev 手機，各 1 次；API 免費額度當天用完）：

  | 頁面 | 分數 | FCP | LCP | 擋住畫面的資源 |
  | --- | --- | --- | --- | --- |
  | 首頁 | 96 → 100 | 1.7 → 0.9 秒 | 2.6 → 1.7 秒 | 只剩自家 CSS（22.6 KiB，預估 160 毫秒） |
  | `/products` | 75 → 76 | 1.7 → 0.9 秒 | 7.5 → 7.3 秒 | 只剩自家 CSS（預估 140 毫秒） |
  | 商品頁 7828435107907 | 74 → 75 | 1.7 → 0.9 秒 | 9.2 → 8.7 秒 | 只剩自家 CSS（預估 140 毫秒） |

  （「前」為同日 PR #315 合併後的數字；首頁為 PR #314 的量測。）
  - 判讀：三頁第一次畫面都快了約 0.8 秒；首頁 LCP 是本機圖片，跟著變快到 1.7 秒。`/products` 與商品頁的 LCP 仍卡在主程式載完、向 Shopify 查到商品後才畫出商品圖，要再降需讓 middleware 把首屏商品資料直接放進 HTML，或減少主程式在那之前要做的事。

## 商品頁與全部商品頁先載入 LCP 圖（2026-12-13，店主說「好，開分支做」，分支 `claude/lcp-preload-product-images`）

- 背景：同日 PageSpeed 手機實測（PR #314，已合併）首頁 LCP 2.6 秒，`/products` 9.0 秒、商品頁 10.1 秒；後兩頁的 LCP 是 Shopify 商品圖，網址要等主程式載完、再向 Shopify 查到商品後才知道。
- 程式碼設定：
  - `middleware.ts`：商品頁在第一份 HTML 加主圖的 `<link rel="preload" as="image">`，帶與頁面相同的 `imagesrcset`／`imagesizes`（相簿第一張，600／900／1200 寬）；沒有篩選的 `/products`（只帶 utm、fbclid 等廣告參數也算）預先載入第一排兩張商品卡圖（Shopify 暢銷排序、排除內部驗收商品、有貨在前，與頁面相同；手機一排兩張一樣大，PageSpeed 量到的 LCP 是第二張）。有分類、搜尋、標籤等參數時不預載。沿用首頁做法，不加 `fetchpriority="high"`。
  - `api/_lib/document-head.ts`：`preloadImages` 支援 srcset 與 sizes；列表查詢可另取可售狀態與第一張圖（`/products` 只查一次 Shopify，沒有多一次請求）。
  - `src/lib/shopifyImage.ts`：商品頁主圖的 srcset／sizes 與商品卡圖寬度改為共用常數，`src/pages/product/page.tsx` 與 `src/components/feature/ProductCard.tsx` 改用，避免預載與實際圖片不同而重下。
  - 測試：`tests/middleware.test.ts` 新增 4 項。
- 已執行驗證（本機）：typecheck、104 個測試檔 1,031 項、build、verify:content（218）通過；hooks lint 0 錯誤。用正式 Shopify 資料執行 `documentHeadFor`：商品頁預載 `unit-24.jpg` 三種寬度，與本機頁面主圖的 srcset、sizes 完全相同（手機寬 375 實際下載 900 寬）；`/products` 預載的第一排兩張與本機手機列表前兩張卡片相同；`/products?category=私密保養` 不預載；首頁照舊。
- 合併與部署：PR #315 於 2026-12-13 合併（merge commit `3179182`），Vercel 正式部署成功；正式站 HTML 已有預載標籤（商品頁 `unit-24.jpg` 主圖；`/products` 為 MEDION 凝膠、Saengak 濕巾兩張卡片圖）。預覽部署 HTML 合併前也確認過相同內容。
- 正式站重量（2026-12-13，pagespeed.web.dev 手機，各 1 次；API 免費額度當天用完）：

  | 頁面 | 分數（前→後） | LCP（前→後） | FCP | TBT | CLS |
  | --- | --- | --- | --- | --- | --- |
  | `/products` | 74 → 75 | 9.0 → 7.5 秒 | 1.7 秒 | 30 毫秒 | 0 |
  | 商品頁 7828435107907 | 74 → 74 | 10.1 → 9.2 秒 | 1.7 秒 | 10 毫秒 | 0 |

  - LCP 細分（實際載入）：兩頁的圖片「資源載入延遲」已降到 160–200 毫秒、下載 10–20 毫秒，圖片很早就到了；剩下主要是「元素渲染延遲」約 1 秒，也就是要等主程式載完、向 Shopify 查到商品後才把 `<img>` 畫出來。模擬的慢速手機把這段放大成 7–9 秒。
  - 判讀：預載有效但只解決「圖片晚開始下載」；要再降 LCP，下一步是縮短主程式與 Shopify 查詢前的阻擋（例如 PR #314 建議的 remixicon 圖示字型改自架、整理 preconnect），或讓 middleware 直接把首屏商品資料放進 HTML。單次量測會有起伏，應多量幾次或看 Search Console 的實際使用者資料。

## 正式站手機載入速度實測（2026-12-13，店主說「好，去量」）

- 方法：PageSpeed Insights 網頁版、手機模式（模擬慢速 4G），正式站 `fa283db`，每頁量 1 次。PageSpeed 免費 API 當天額度已用完，改用網頁版。實驗室分數，非真實使用者數據（流量太小，沒有 Chrome 使用者數據）。
- 結果：

  | 頁面 | 效能分數 | FCP | LCP | TBT | CLS |
  |---|---|---|---|---|---|
  | 首頁 `/` | 96 | 1.7 秒 | 2.6 秒 | 30 毫秒 | 0.002 |
  | 全部商品 `/products` | 74 | 1.7 秒 | 9.0 秒 | 20 毫秒 | 0 |
  | 商品頁 `/product/7828435107907` | 74 | 1.7 秒 | 10.1 秒 | 10 毫秒 | 0 |

  三頁的無障礙 96–99、最佳做法 100、SEO 100。
- 判讀：首頁快，是因為 `middleware.ts` 在第一份 HTML 預先載入 Hero 圖。`/products` 與商品頁的 LCP 都是 Shopify 商品圖（列表第一張卡片圖、商品主圖），圖片網址要等 JS 載入、再向 Shopify Storefront API（`gh2xgs-zf.myshopify.com`）查到商品資料後才知道，慢速 4G 模擬下串成一長條關鍵路徑（商品頁約 4 秒）。圖片本身已設 `fetchpriority="high"`、沒有延遲載入，問題在「太晚才知道要載哪張」。
- 其他可改善項目（PageSpeed 估計）：
  - `cdn.jsdelivr.net` 的 Remix Icon 樣式表會擋住首次繪製（估計可省約 0.9 秒），字型檔 162 KiB。
  - Google Fonts 思源黑體分成十幾個字型檔，各約 70 KiB。
  - preconnect 超過 4 個，部分被判定沒用到；建議保留對 LCP 最重要的 Shopify。
  - 商品頁內文圖（如 `desc_05`）比顯示尺寸大，可省約 39 KiB。
- 建議的下一步（尚未動手）：
  1. 在 `middleware.ts` 為商品頁加入主圖的 `preloadImages`（middleware 已經抓商品資料做分享圖，可順便用），`/products` 預先載入列表第一張商品圖；預期 LCP 改善最多。
  2. Remix Icon 改成自己網站提供並只留用到的圖示，或至少不擋首次繪製。
  3. 整理 preconnect。
- 尚未確認：每頁只量 1 次，實驗室數字會浮動；手機實機體感未確認。
- 註：PageSpeed 的兩個分頁量完後被移出 Claude 的分頁群組，無法由 Claude 關閉，需店主自行關閉。

## 手機導覽從底部浮動列移到頂部列（2026-12-11，店主說「好，移到頂部」，分支 `claude/mobile-header-nav`）

- 背景：手機版原本把「選單／搜尋／購物車」放在底部浮動列，連同漸層底色約 112px，會蓋住商品卡的價格與按鈕；商品頁為了放固定購買列把整條隱藏，手機顧客在商品頁沒有選單與搜尋。店主問有沒有數據支持：近 30 天 Vercel 全站 74 位訪客（手機 31 位，含內部測試）；PostHog 在 lucissicare.com 手機只有 25 個工作階段，用過底部列的 3 個（選單 1、購物車 2、搜尋 0），沒有煩躁連點。流量太小，數據無法證明改或不改，這次依設計原則調整並加上點擊事件，之後用數據確認。
- 程式碼設定：
  - `src/components/feature/Header.tsx`：手機頂部列改為左邊選單、中間 Logo、右邊搜尋與購物車（含數量，44px 點擊區），所有頁面一致；移除底部浮動列、漸層與 `hideMobileBottomNav`；手機選單改從頂部列下方展開，不再為底部列預留留白。
  - `src/pages/product/page.tsx`：商品頁改用一般 `<Header />`，手機固定購買列保留。
  - `src/components/feature/Footer.tsx`：手機頁尾底部留白從 `pb-32` 改為 3.5rem 加 iPhone 底部安全區。
  - `src/lib/funnelEvents.ts`：新增 `nav_click` 事件（GA4 與 PostHog），只帶 `nav_target`（menu／search／cart／account）、`nav_device`（mobile／desktop）與 `page_path`；手機三個按鈕與桌機搜尋、會員、購物車按鈕都會送。
  - 測試：新增 `tests/mobile-header-nav.test.tsx`（7 項）。
- 已執行驗證（本機）：typecheck、104 個測試檔 1,026 項、build、verify:content（218）通過；hooks lint 0 錯誤。手機寬度 375：首頁與 `/products` 頂部列有選單、Logo、搜尋、購物車，畫面底部沒有固定元素，頁尾最後的法律連結不被遮住；選單從頂部列下方展開、可關閉；商品頁頂部有選單與搜尋，捲過購買按鈕後底部購買列出現，搜尋可開啟。桌機 1280：手機頂部列隱藏，桌機導覽不變。
- Codex 審查：指出商品頁捲過購買按鈕後打開選單，底部購買列（z-50）會蓋住選單最下面的會員操作。已修正（`c72abc0`）：選單改為 z-[55]，開搜尋或購物車前先收起選單；本機 375×600 確認最底下是選單，並加 1 項測試（共 1,027 項）。
- 合併與部署：PR #313 於 2026-12-11 合併（`e52f489`），GitHub 檢查（Validate repository、Vercel）通過，Vercel 正式部署成功。
- 正式站確認（2026-12-11，Chrome 電腦寬度 1392）：正式站載入的程式含 `mobile-header`、`mobile-menu-button`、`z-[55]`、`nav_click`，舊的底部漸層列與 `slideUp` 動畫已不在程式中；電腦寬度下手機頂部列隱藏，桌機導覽照常。
- 尚未確認：正式站手機寬度實際畫面（Chrome 視窗無法縮到手機寬，手機版只在本機看過，建議店主用手機看首頁與商品頁）；`nav_click` 在正式站的實際送出（沒有在正式站點按，避免內部點擊進數據，留到 12/16 前後數據復盤時看）。

## 全站 UX 第 3 波首頁重整、商品卡片統一、篩選優化與效能瘦身（2026-12-09，店主選擇「方案 B」；2026-12-11 店主同意移到最新 main，分支 `claude/wave3-home-search`）

- 來源：原本在主資料夾 `feat/wave3-home-perf-filters` 分支上未提交的 20 個檔案（該分支建在已關閉的 PR #296 上）。12/11 匯出這些改動、套到最新 main，只有 `docs/PROJECT_STATUS.md` 衝突；`ProductCard.tsx` 自動合併後保留了 PR #302 的共用 `cardDescription` 與 PR #295 的收藏功能。主資料夾的未提交改動沒有動。

- 程式碼設定：
  - 首頁 Hero 方案 B 與 6 區結構重整（`src/content/homeHero.ts`、`src/pages/home/components/HeroSection.tsx`、`src/pages/home/page.tsx`、`src/pages/home/components/ProductSection.tsx`、`src/pages/home/components/PillarSection.tsx`）：Hero 收斂為 1 個深梅紫主 CTA（`立即選購全部商品` → `/products`）與 3 個照護分類按鈕（私密保養、舒適內搭、生理期照護）；首頁改為 6 區節奏並將 `ProductSection`（本季精選）前置至 Hero 下方第 2 區（手機改 2 欄並附「查看全部商品 →」按鈕、補齊 `productType`/`vendor`/`tags` 映射）；移除與上下重複的 `BrandSection`；`PillarSection` 標題改為「依日常情境挑選」避免重複 Hero H1；精簡 `LUCISSI Talk` 區塊為 Calm Care 3 欄專欄卡並將 `<a href="/community">` 改為 SPA `<Link>`。
  - 商品卡片統一與 `/best-rated`（`src/components/feature/ProductCard.tsx`、`src/pages/home/components/SolutionSection.tsx`、`src/pages/best-rated/page.tsx`）：`ProductCard` 支援 `組合特惠` 標章、`promotionBadge`、`subtitle`、`單買合計` 劃線價規則，移除重複 `-XX%` 折扣百分比、`calc(0.5cm - 0.15cm)` 與 inline `onMouseEnter` 樣式覆寫；`SolutionSection` 直接共用 `ProductCard` 並將 `<a href="/community">` 改為 `<Link>`；`/best-rated` 查詢改用 `fields: 'list'` 並改為響應式 2 欄（手機）／4 欄（桌機）網格。
  - 搜尋彈窗與 `/products` 篩選優化（`src/components/feature/SearchOverlay.tsx`、`src/pages/search/page.tsx`）：`SearchOverlay` 移除 `framer-motion` 改用純 CSS 過場、修正文案為「搜尋商品名稱、材質或品項…」／「商品搜尋」、熱門詞換成實際在架有貨詞彙（潔淨慕斯、益生菌、濕巾、無痕內褲、安全褲、生理褲）；`/products` 移除 `framer-motion`、零命中 `usageOptions`、無效「回饋數」排序與 `$200,000` 價格上限，改為「僅顯示有貨商品」開關與 `NT$` 價格區間預設，且手機版排序按鈕同步顯示目前排序名稱。
  - 效能瘦身與清理（`package.json`、`package-lock.json`、`src/pages/community/page.tsx`、`src/components/feature/Header.tsx`、`src/pages/login/page.tsx`、`src/pages/register/page.tsx`、`src/pages/profile/page.tsx`）：完全卸載 `framer-motion`（移除 4 個套件）；`Header` 改讀 `AuthContext` 不再重複訂閱 `supabase.auth` 或靜態引入 `mocks/userData`（保留兩處 `ph-no-capture` 遮罩）；`login`/`register`/`profile` 的 `mocks/userData` 改為 `import.meta.env.DEV` 動態載入，正式建置不再打入假資料。
  - 回歸測試：更新 `tests/home-free-shipping-banner.test.tsx`（對齊方案 B Hero）、`tests/wave1-ux-polish.test.tsx`（對齊 `SolutionSection` 共用 `ProductCard`），並新增 `tests/wave3-home-perf-filters.test.tsx`（10 項）。
- 已執行驗證（本機）：
  - `npm run typecheck`、`npm run build`（2.60s，共用 chunk `Footer-*.js` 由 `171.2 kB / gzip 56.9 kB` 降至 `20.79 kB / gzip 5.81 kB`，減幅 87.9%）、`npm run verify:content`（216 檔）、`npm run verify:supabase`、`npm audit --omit=dev --audit-level=moderate`（0 漏洞）全數通過。
  - Vitest 排除需對外連線的 `tests/shopify-client.test.ts` 後 100/100 檔、974/974 項全數通過；`tsc -p tsconfig.app.json --noEmit` 在本次修改處零新增診斷錯誤。
- 12/11 移到最新 main 後再驗證（本機）：`npm ci`、`npm run typecheck`、Vitest 103 檔 1,019 項、`npm run build`（`Footer-*.js` 20.79 kB / gzip 5.81 kB）、`npm run verify:content`（218 檔）、`npm audit --omit=dev`（0 漏洞）通過；`react-hooks/rules-of-hooks` 檢查改動的頁面 0 錯誤；正式建置不含 `framer-motion` 與 `mocks/userData`。
- 12/11 本機畫面實測：手機首頁 Hero 1 個主按鈕「立即選購全部商品」與 3 個分類按鈕、「本季精選」在 Hero 下方 2 欄（桌機 4 欄）、組合商品顯示「組合特惠」；`/products` 篩選面板有「僅顯示有貨商品」（27→26 項）與 NT$ 價格區間，無「回饋數」排序；搜尋彈窗提示文字與 6 個熱門詞，搜尋「安全褲」導到 `/products?q=安全褲`；`/best-rated` 手機 2 欄 4 件，卡片說明與伺服器備援內容同一句。
- 合併與部署：PR #311 於 2026-12-11 合併（`e1889c6`），Codex 審查無意見，Vercel 部署成功。
- 正式站實測（2026-12-11，Chrome 電腦寬度 1392）：首頁 H1「貼近身體的日常照護」、主按鈕「立即選購全部商品」→ `/products`、3 個分類按鈕；第一個 H2 為「本季精選」，4 件 4 欄，頁面有 3 個「組合特惠」標章；`/best-rated` 4 件 4 欄，Googlebot 取得的備援內容仍是「價格｜卡片說明」4 筆；搜尋「安全褲」導到 `/products?q=安全褲` 找到 2 件；首頁初始載入的程式不含 `framer-motion`。
- 尚未確認：正式站手機寬度畫面（Chrome 分頁無法縮到手機寬，手機版只在本機看過）；正式站手機 4G LCP。
- 主資料夾 `feat/wave3-home-perf-filters` 上原本的 20 個未提交改動已全部進 main，由店主決定是否丟棄；本次沒有動。

## 第 2 波只取購物車與商品頁（2026-12-11，店主說「開新 PR」，分支 `claude/wave2-cart-product`，取代 PR #296）

- 背景：PR #295（第 1 波）已於 12/11 更新到最新 main、解衝突後合併（`a21375c`），正式站實測商品卡收藏按鈕、移除假書籤正常。PR #296（第 2 波）疊在 #295 上且與 main 衝突；其中「文章對題導購」（`articleRecommendations.ts`）與已上線的每篇指定商品卡（`src/domain/articleProducts.ts`）重複，「手機文首可折疊目錄」也已由 PR #298 上線，所以這兩部分不取。
- 程式碼設定：從最新 main 取 #296 的 `src/components/feature/CartSidebar.tsx`、`src/domain/cartUpsell.ts`、`src/pages/product/page.tsx` 與 `tests/wave2-conversion-flow.test.tsx`（刪掉文章推薦相關測試），內容見 #296 說明：購物車首單免運領取卡、「常一起帶・輕鬆湊免運」最多 2 件一鍵加入、空購物車「瀏覽全部商品」；商品頁麵包屑、首單免運提示、3 頁籤、「更多〔分類〕・一起湊免運」常駐推薦。
- 修正 #296 原有的 2 個錯誤：
  - 商品頁 `productPillar` 的 `useMemo` 放在載入中的提早 return 之後，商品載入完成時 hook 數量改變，整頁顯示「頁面載入發生異常」。已移到提早 return 之前；用 `react-hooks/rules-of-hooks` 檢查，#296 原版 1 個錯誤、修正後 0 個。
  - 購物車用 state 記錄「已請求推薦商品」，設值後 effect 重跑先清理、丟掉進行中的請求，「湊免運」推薦永遠不出現。改用 ref 記錄，請求失敗時下次開啟再試。
  - 兩者都加了回歸測試。
- Codex 審查 3 項（P2）已修正：
  - 「＋加入」只推薦單一規格商品；多尺寸／顏色的商品一鍵加入會替顧客選第一個規格，購物車內又無法改尺寸。
  - 登入窗記錄開啟用途（結帳／領取／查看折價券）；只有為了結帳而登入才在登入後建立結帳，避免按「登入領取」後被直接送去結帳並跳過發票、門市檢查。
  - 首單免運碼除了 `issued` 狀態也要未過 `expires_at` 才算有效；資料庫只在付款訂單結算時改成 `expired`，超過 60 天未用的碼仍是 `issued`。
- 已執行驗證（本機）：`npm run typecheck`、Vitest 102 檔 1,009 項、`npm run build`、`npm run verify:content`（218 檔）、`npm run verify:supabase` 均通過。本機手機寬度實際操作：商品頁不再崩潰，麵包屑「首頁 › 舒適內搭 › 冰絲無痕平口安全褲」、3 頁籤、常駐推薦 8 件；空購物車按鈕；放 1 件後「常一起帶・輕鬆湊免運」顯示 2 件，按「＋加入」後變 2 件、小計與差額更新。開啟 `VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED=true`（正式站 Vercel 有此變數）時，商品頁顯示「新會員領碼享首單不限金額免運 前往領取 →」，未登入購物車顯示「登入領取」卡。
- 合併與部署：PR #309 於 2026-12-11 合併（`0a80630`），Vercel 部署成功；PR #296 已留言說明並關閉。
- 正式站實測（2026-12-11，Chrome 電腦寬度，未登入）：`/product/7811245015107` 載入與重新整理後都沒有「頁面載入發生異常」；麵包屑「首頁 › 舒適內搭 › 冰絲無痕平口安全褲」、3 頁籤、「新會員領碼享首單不限金額免運 前往領取 →」、「更多舒適內搭・一起湊免運」8 件都正常。購物車沒在正式站打開（店主 Chrome 的真實購物車），改查正式站載入的程式碼，確認含湊免運推薦、首單免運領取卡與空購物車按鈕。
- 尚未確認：登入會員在購物車一鍵領取並套用首單免運；正式站購物車實際畫面。

## 桌機的文章相關商品改放右側欄（2026-12-10，店主說「相關商品放在右側」，分支 `claude/blog-related-products-sidebar`）

- 桌機（lg 以上）：依文章挑的商品只放在右側欄最上方「本篇相關商品」（80px 圖、名稱兩行），正文不放；側欄固定在畫面上，太長時側欄自己捲動（`lg:max-h-[calc(100vh-7rem)]`），商品一定看得到，目錄排在商品之後。
- 手機與平板：沒有右側（側欄排在整篇文章之後），商品卡仍插在正文第一個章節後，側欄不列商品。
- 沒有挑商品的文章，或讀完確定沒有可顯示的商品：側欄照舊列「推薦日常護理」有貨優先的前三個。
- 點擊事件：桌機側欄為 `article_sidebar`，手機正文為 `article_inline`。
- 已執行驗證：typecheck、Vitest 100 檔 990 項、build 通過；本機 1280×800 看安全褲文章，捲到中段時右側欄商品在畫面 96–517px、三張圖 80px，正文沒有商品卡；375 寬正文 1 張卡、側欄沒有商品。
- 已合併（PR #307，merge `43e8d52`，店主說「合併 PR」；CI 通過、Codex 無意見）。正式站實測（2026-12-10，Chrome 1808 寬）：清潔文章捲到後段時，右側欄最上方「本篇相關商品」兩項（80px 圖，畫面 96–409px），目錄在其下，正文沒有商品卡。
- 未確認：改版後側欄與正文商品卡的點擊（約 12/16 一併復查）。

## 文章商品卡改為每篇一張大圖卡（2026-12-10，店主回饋「文章裡好多個點在推薦商品、商品圖小看不清楚」，分支 `claude/blog-product-cards-tidy`）

- 正式站手機實測（安全褲文章）：同一組商品出現 4 處：開頭精簡卡（約 20%）、中段完整卡（約 48%）、正文內文字連結（Shopify 文章本文，未改）、文末側欄「推薦日常護理」；圖片 64px。
- 程式：
  - 每篇只放一張卡（`ArticleProductCard`）：一般文章放在第二個 H2 之前（讀完第一個章節，安全褲約 23%），談症狀的文章（`early: false`）維持中段；不足兩個 H2 放文末（`splitArticleBlocks(blocks, early)`）。
  - 方形大圖：手機一列約兩張半、可左右滑（375 寬每張 117px），平板以上三欄（1280 寬每張 207px）。
  - 正文有商品卡時，側欄「推薦日常護理」不顯示（PR #304 原本只拿掉手機版；店主看桌機清潔文章仍看到正文卡與側欄同兩項商品，同日改為桌機也不顯示，分支 `claude/blog-sidebar-no-duplicate`）。有挑商品的文章在讀取商品時側欄先不列，讀完確定正文沒有卡（讀取失敗或都缺貨）才退回有貨優先的前三個；沒有挑商品的文章照舊。本機 1280 寬看清潔文章：正文 1 張卡、側欄沒有商品。目前 14 篇公開文章都有挑商品，所以側欄商品實際上不會出現。
  - 點擊事件 `item_list_id` 改為 `article_inline`（12/9–12/10 的 `article_early`／`article_mid` 合併看）。
- 已執行驗證：typecheck、Vitest 100 檔 990 項、build、`verify:content` 通過；本機 dev server 375 寬看安全褲（3 張、可滑）、生理褲（2 張）文章，1280 寬看安全褲（三欄、側欄仍在），重新載入後沒有失敗的請求。
- 已合併（PR #304，merge `288e7a1`，店主說「合併」；合併時 CI 通過，Codex 審查尚在進行）。正式站實測（2026-12-10，Chrome 窄視窗 492 寬）：安全褲文章只有 1 張卡（約 23% 處），3 張商品圖各 169px、可左右滑，手機版文末不再出現「推薦日常護理」。
- 側欄修正已合併（PR #306，merge `3d9d3fc`，店主說「合併 PR」；CI 通過、Codex 無意見）。正式站實測（2026-12-10，Chrome 1808 寬）：清潔文章正文 1 張卡，右側欄只剩章節目錄與更多精選專欄，「推薦日常護理」不再出現。
- 未確認：改版後的 `select_item` 點擊（約 12/16 一併復查）。

## SEO／GEO：文章實際更新日期、列表頁結構化資料與精選頁內容（2026-12-10，店主問「SEO GEO 有可以優化的嗎」→「好，都做」，分支 `claude/seo-article-dates-listings`）

- 健檢（正式站與 Search Console）：已收錄 53 頁（12/3 為 42），sitemap 55 個網址；洗衣袋「重複網頁」已消失。未收錄 9 頁：轉址 5、404 2（舊的站內備用文章）、已發現－尚未建立索引 2（`/best-rated`、`/customer-service`）。robots、canonical、商品與文章結構化資料、爬蟲備援內容都正常。
- 發現的問題：
  - 文章 `dateModified` 與 sitemap `lastmod` 都是發布時間：Storefront API 的 Article 沒有 `updatedAt`，12/9 改寫的三篇仍顯示 11/22。
  - `/best-rated` 伺服器 HTML 內文只有 152 字（標題與一句說明），沒有商品清單，一直未收錄。
  - 全部商品與分類頁沒有結構化資料。
- IndexNow（2026-12-10，店主同意）：三篇改寫的文章（安全褲、生理褲、純棉 vs 冰絲）送出，Bing 回 200。
- 程式：
  - `api/_lib/article-updates.ts` 以網站既有的 Shopify App client credentials 讀 Admin API 文章 `updatedAt`（App scope 含 content）；`src/domain/articleDates.ts` 取發布與更新中較晚者。middleware 的文章頁 `dateModified` 與建置時 sitemap `lastmod` 都用它；瀏覽器端文章頁重建結構化資料時沿用第一份 HTML 的 `dateModified`（`servedArticleModified`）。沒有金鑰或失敗時退回發布時間。
  - `/best-rated` 伺服器備援內容依頁面同樣的精選規則列商品名稱連結、價格與商品卡上的一句說明（`fetchListingProducts(..., { details: true })`，說明經 `cardDescription` 與商品卡共用；Codex 審查指出原本取 100 字會比卡片多）；精選標籤規則移到 `src/domain/featuredProducts.ts` 共用。
  - 全部商品、三個分類頁與精選頁加 `CollectionPage`（ItemList 只放商品名稱與網址）與 BreadcrumbList；讀不到商品時不放。
- 已執行驗證（本機）：typecheck、Vitest 100 檔 990 項（新增 `tests/article-dates.test.ts`，middleware 與 document-meta 測試補列表、精選頁、文章日期案例）、build、`verify:content`（216 個檔案）通過。以正式 Admin 金鑰在本機建置一次（暫存環境變數檔用完即刪）：sitemap 三篇改寫文章的 lastmod 為 12/9（安全褲 15:48、生理褲 15:49、純棉 vs 冰絲 15:50 UTC），其他文章為各自的更新時間；沒有金鑰時與原本相同（發布時間）。
- 預覽部署實測（2026-12-10，Googlebot UA）：`/best-rated` 備援內文 553 字、CollectionPage 4 項（與頁面 4 張卡相同）；`/products` 27 項、私密保養分類 9 項，都有 BreadcrumbList；安全褲文章 `dateModified` 2026-12-09T15:48:07Z，瀏覽器載入後仍保留；預覽 sitemap lastmod 同步更新（預覽環境有 Admin 金鑰）。回應時間 0.6 秒左右，與未改動的 /faq 相同。
- 已合併（PR #302，merge `e7115c9`，含 Codex 審查修正：精選頁說明改用商品卡同樣的第一句）。正式站實測（2026-12-10，Googlebot UA）：`/best-rated` 4 項商品（名稱連結、價格、與卡片相同的一句說明）與 CollectionPage 4 項；`/products` 27 項、私密保養分類 9 項；三篇改寫文章 `dateModified` 與 sitemap `lastmod` 皆為 12/9（正式建置讀得到 Admin 金鑰）。
- IndexNow（2026-12-10）：`/best-rated`、`/products` 與三個分類頁送出，Bing 回 200（其中一次誤送不存在的 `?category=生活選物`，無影響）。
- 未確認：Search Console 之後 `/best-rated` 是否收錄（約 12/16 一併復查）。

## 12/9–12/10 數據復盤（2026-12-10，店主說「請復盤一下最近數據」）

- 範圍：台北時間 12/9 00:00 到 12/10 查詢當下。只讀資料，沒有改任何設定。
- 銷售與會員（Supabase `tmqzkagkrzhioftvwbqo`）：訂單 0（最後 11/9）、結帳連結 0、新會員 0、會員登入 0（最後註冊與登入都是 12/3）、評論／提問／收藏 0。Vercel 近 48 小時伺服器錯誤 0。
- 訪客（PostHog 專案 774518，排除我們兩台 Mac 的人員 ID）：外部約 3 位，加上店主手機 1 位（iOS 402 寬，判斷）；沒有加入購物車、沒有 `select_item`。
  - 12/9 00:27 iPhone 直接進常見問題，點開「可以修改或取消已下的訂單嗎？」，約 22 秒離開。本站 11/9 後沒有訂單，可能是母站顧客（推測，無法確認）。
  - 12/9 16:54 iPhone 從 lucissi.com 首頁進私密保養分類，看除毛刀商品頁約 35 秒，回列表後離開。
  - 12/10 01:47 Android 直接進安全褲文章，約 6 秒離開。這是商品卡上線後唯一一位進文章的外部訪客，沒有點商品卡。
- 母站訂單確認信的 CARE 連結：母站（Shopify `j97kr5-7b`）最後一筆訂單是 #1025（12/8 14:36），早於 12/9 改信，之後沒有新訂單，所以還沒有真實顧客收到含連結的確認信。母站近期約 1–2 天一筆訂單。
- 文章開頭改寫：12/9 才更新，Search Console 資料約晚 2–3 天，這次沒查。
- 判斷：外部真人每天 0–2 位，瓶頸是流量，不是站內轉換；商品卡、確認信連結、文章改寫都要累積幾週才看得出效果。
- 未確認：建議約 12/16 一起看 PostHog 文章商品卡 `select_item`、網站分析的 `utm_campaign=order_confirmation`（Vercel 的 UTM 維度需要付費方案，改用 PostHog 或 GA4）、Search Console 三篇文章的排名與點擊。

## 三篇文章開頭改成直接回答搜尋問題（2026-12-09，店主同意草稿「可以，更新上線」）

- 來源：Search Console 近 28 天（資料到 12/7）總曝光 405、點擊 4、平均排名 16.7。安全褲文章曝光 76、排名 8.4（「安全褲還要穿內褲嗎」「安全褲可以當內褲穿嗎」等 4 種問法約 46 次曝光、排 8–10）；生理褲 31／11.7（「生理褲可以當內褲穿嗎」排 11）；純棉 vs 冰絲 23／8.4（「冰絲內褲缺點」排 6）。私密異味曝光 99 但排名約 40，健康類主題短期難推，暫緩。
- 已執行（CARE Shopify 後台 `gh2xgs-zf`，Claude 經 Chrome；Shopify 連接器需重新登入所以沒用）：
  - 安全褲（Article 635297660995）：第二段「沒有一個答案適合所有人…」改成「先說結論：看褲底有沒有底襠…」兩段；Meta 描述改為「有棉質底襠的安全褲可以直接當內褲穿，沒有底襠的要在裡面再穿內褲…」。
  - 生理褲（Article 635292352579）：第二段改成「先說結論：防漏生理褲要搭配衛生棉…吸收型月經褲…同一件不要穿超過 12 小時…」；Meta 描述同步改寫。
  - 純棉 vs 冰絲（Article 635297955907）：結論段加一句冰絲三個缺點（涼感短暫、成分看不出、底襠不一定是棉），未加粗；Meta 描述改寫。
  - 文章摘要（頁面標題下方與列表用的 excerpt）與頁面標題沒有改。新句子只用文章內原有的資訊。
- 已執行驗證：Storefront API 讀回三篇開頭 HTML 與 SEO 描述皆為新文字；正式站 HTML 的 meta description 與正文已更新。Search Console 網址檢查三篇都是「網址已在 Google 上」，已按「要求建立索引」，回覆「已加入優先檢索佇列」。
- 未確認：排名與點擊變化，約 1–3 週後在 Search Console 比對這三篇與上述字詞。

## 手機版文章目錄移到開頭並收合（2026-12-09，店主請檢視 12/8 改動與數據後說「好，開分支做」，分支 `claude/blog-article-products`）

- 起因：手機版側邊欄（含「文章章節目錄」）排在整篇文章之後，〈安全褲〉要捲到約第 10 個畫面才看到目錄，讀者讀完才出現，沒有作用。同一次檢視原本也要把商品入口提前、推薦改成對題商品，但 PR #297（上一節）已先合併同樣內容，本分支只留目錄。
- 程式碼（`src/pages/blog/page.tsx`）：手機版在免責說明之後、正文之前放收合的「本文章節（N）」（`<details>`，只列 h2，點章節後收起並平滑捲到該段）；側邊目錄加 `hidden lg:block`，只在桌機顯示。桌機版不變。
- 已執行驗證：typecheck、vitest（99 檔 979 項）、build 通過。本機開發伺服器（線上 Shopify 資料）手機 390×700〈安全褲〉：收合目錄在第 1.7 個畫面，PR #297 的開頭商品卡在第 2.2 個畫面；展開後點「疊在外面的安全褲，多久洗一次」會收起並捲到該段（標題距頂 112px，在固定頁首下方）；側邊目錄在手機不顯示。桌機 1280×800 不顯示收合目錄，側邊仍有目錄、推薦商品、更多專欄。
- 已上線：PR #298 於 2026-12-09 合併（`a52a568`，店主說「好，合併」），合併前 CI（Validate repository、Vercel）通過，Codex 審查無意見（審的是縮小範圍前的 `668af96`）。正式部署 `dpl_9qpvdM93JFMpBhJbYyBRUkcNMPsP`；lucissicare.com 文章頁載入的 `/assets/page-CDLuEzER.js` 已含「本文章節」。
- 未確認：正式站手機實際畫面與點章節捲動（只確認正式程式含修改；畫面與互動是在本機 390×700 測的）。
- 同次檢視的數據發現：12/8 手機選單修正（PR #293）正式主程式已含（`Footer-je2-8ZZP.js` 有新的底部留白），上線後沒有顧客打開選單；店主手機（iOS 18.7、402 寬）12/8 22:28、12/9 01:55 仍被 PostHog 記錄（訪客結帳未登入，PR #285 的登入排除不生效），需在手機開一次 `?ga_internal=1`。

## 文章內依主題放商品卡（2026-12-09，店主同意「做商品卡」，分支 `claude/article-product-cards`）

- 原因（PostHog 11/19–12/9，排除內部裝置）：從 Google 進文章的真人訪客多半只看一頁、停留 0–95 秒，手機捲動最多約 25%，沒有人點商品頁。原本推薦商品只在側欄：手機版排在整篇文章之後，而且固定是前三個有貨商品，和文章主題無關。
- 程式碼：`src/domain/articleProducts.ts` 依文章網址列出 CARE 商品（14 篇，商品編號由正式站 sitemap 與商品頁標題核對）；`src/components/feature/ArticleProductCard.tsx`；`src/pages/blog/page.tsx` 把正文依最上層區塊切段，開頭段落後放一張精簡卡（只放第一個商品），中間那個 H2 之前放完整卡；側欄改用同一組商品，沒有對應時照舊。談症狀與就醫的 4 篇（分泌物、反覆不適、搔癢看哪科、異味）不放開頭卡，只在中段放純棉內褲與清潔慕斯。缺貨或讀不到的商品不顯示。
- 點擊事件：GA4 與 PostHog 都送 `select_item`，`item_list_id` 為 `article_early`／`article_mid`／`article_sidebar`，`article_handle` 為文章網址（`src/lib/funnelEvents.ts`）。
- 已執行驗證：typecheck、vitest（99 檔 979 項）通過；本機 dev server 375 寬看安全褲文章，開頭卡在第一個 H2 前、中段卡三個商品、圖片與價格正常；搔癢看哪科文章只有中段卡；1280 寬側欄改為對題商品；點開頭卡進到對應商品頁。這個 worktree 原本連到主資料夾的 node_modules 少了 framer-motion，改在 worktree 內 `npm ci`。
- 正式站實測（2026-12-09，PR #297 合併後 Vercel 正式部署 READY）：用已設內部流量旗標的 Chrome 開 lucissicare.com，安全褲（開頭卡＋中段 3 項）、生理褲（開頭卡＋中段 2 項）、搔癢看哪科（只有中段卡）商品卡與圖片都正常。
- 未確認：之後在 PostHog 看 `select_item` 次數與後續加購。

## 12/7–12/8 數據復盤與母站訂單確認信加 CARE 連結（2026-12-09，店主說「請復盤一下這兩天的數據」→「母站加連結」→「改訂單確認信」）

- 數據（台北時間 12/7–12/8）：Supabase 訂單 0（最後 11/9）、結帳連結 0、新會員 0（最後 12/3）、會員登入 0、評論／提問／收藏 0；Vercel 48 小時伺服器錯誤 0。GA4 兩天 6 個工作階段（直接 4、自然搜尋 1、推薦 1），唯一的關鍵事件是 12/7 那次加入購物車（上次復盤判斷為店主手機）；12/8 為 3 位使用者、4 次瀏覽、平均參與 0 秒、無加入購物車。真顧客兩天約 1–2 位。PostHog（Browser 1、3 都已登出）與 CARE Shopify（連線要重新登入）這次未查。
- 排除我們帳號（PR #285）仍未實測：12/3 之後沒有任何會員登入。
- 母站導流：lucissi.com 每天約 25–40 位訪客（Vercel `lucissi-website`），但 11/9–12/8 從 lucissi.com 連到本站只有 2 位；母站既有入口（選單「前往 LUCISSI CARE 選購」、首頁分類格 → `/category/care`、機能內褲分類頁與商品頁的「更多日常內搭」）中 `/category/care` 30 天 0 次瀏覽。母站結帳與感謝頁都是 Shopify 的（母站規則：不自建結帳，`/order-success` 轉回 `/cart`），所以店主選擇改訂單確認信。
- 已執行（母站 Shopify 後台 `j97kr5-7b`，Claude 經 Chrome，店主看過樣本後同意）：「訂單確認」通知深色頁尾「退貨政策・配送說明・常見問題」下方加一行金色小字「姊妹品牌 LUCISSI CARE｜私密清潔與保養 →」（`{% unless is_hk %}`，香港訂單不顯示），連到 `https://lucissicare.com/?utm_source=lucissi.com&utm_medium=email&utm_campaign=order_confirmation`。只加一行、其餘不變（121 → 122 行），舊版留在範本的版本紀錄。先做過一版在 LINE 區塊下方另開白底整塊（SISTER BRAND／標題／說明／按鈕），店主嫌信變很長，同晚改成這一行。不寫優惠承諾：本站會員首單免運由 `VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED` 控制，正式站是否開啟未確認。
- 已執行驗證：後台重新載入範本只含這一行、整塊版已移除；Shopify 預覽顯示在頁尾連結列下方；測試信（#9999，12/9 00:48）已寄到店主 Gmail，純文字版可見該行與上述網址。母站本機 `docs/00_DECISION_LOG.md`（只留本機）同步記錄。
- 未確認：真實訂單寄出後的點擊；之後在本站 Vercel／GA4 以 `utm_campaign=order_confirmation` 查成效。
- PostHog 逐工作階段復盤（2026-12-09，PostHog 官方連接器，專案 774518）：11/29–12/8 判斷為外部真人的每天 0–2 位（多數從 Google 進文章：安全褲、無痕內褲、私密處保養；從 lucissi.com 來的只有 12/7 一位），真人都沒有加入購物車；其餘是店主手機（判斷）、Claude 的模擬手機、店內桌機、測試訂單回訪與爬蟲。店主確認兩台 Mac 桌機（Chrome、Edge，1920 寬）是我們自己的，之後復盤一律排除。
- 排除做法：網站設定 `person_profiles: 'identified_only'`，匿名訪客沒有人員資料（專案人員數 0），PostHog 的「Internal / Test users」動態名單（人員屬性 `$internal_or_test_user`）對它們無效，設定人員屬性回 404；過去資料改在查詢時依人員 ID 排除。之後的資料：已在這台 Mac 的三個 Chrome 設定檔開過 `?ga_internal=1`，回讀 `lucissi_ga_internal=1`、PostHog 未載入。Mac Edge 店主已於 2026-12-09 自行開過該連結（店主回報，未由 Claude 回讀）。

## 全站 UX 第 1 波止血修復（2026-12-09，店主指示「整批第 1 波」，分支 `fix/wave1-ux-polish`）

- 程式碼設定：
  - Tailwind v4 全黑遮罩修復：`src/components/feature/AuthModal.tsx`、`src/pages/search/page.tsx`、`src/pages/profile/page.tsx` 3 處已移除的 `bg-opacity-50` 改為 `bg-black/50`。
  - `/welcome` 改版（`src/pages/welcome/page.tsx`）：移除過時的 3 步驟精靈與「目前未公告新會員折扣或免運門檻」舊文案、彩紅漸層與舊四分類；改為 Calm Care 單頁歡迎頁，保留新舊會員問候（加 `ph-no-capture`），直接內嵌 `LucissiMemberPerkCard` 與現行 `CARE_PILLARS` 三大照護分類入口。
  - 收藏功能接通與移除假書籤：新增 `src/contexts/FavoritesContext.tsx`（登入會員讀寫既有 Supabase `user_favorites`、未登入暫存 `localStorage` `lucissi:guest-favorites`，正規化 Shopify Product ID），掛載於 `src/App.tsx`；`ProductCard` 與首頁 `SolutionSection` 收藏按鈕改接 `useFavorites()`，`profile/page.tsx` 移除收藏時同步更新 `markRemoved()`；`src/pages/blog/page.tsx` 移除未寫入儲存的假 `isBookmarked` 書籤按鈕。
  - 導覽列與登入窗：`src/components/feature/Header.tsx` 桌面導覽補上「優惠活動」（`/promotion`），修正桌面導覽字級與 44px 會員圖示尺寸，0 件時隱藏桌面購物車徽章並改用 `bg-brand`；`AuthModal` 移除 `default` 模式上方多餘的藍色「使用獨立頁面獲得更好的體驗」導頁框。
  - 回歸測試：新增 `tests/wave1-ux-polish.test.tsx`（8 項），保護上述修復並禁止 `src/` 殘留 `bg-opacity-*`。
- 已執行驗證（本機）：`npm run typecheck`、`npm run build`、`npm run verify:content`（215 檔）、`npm run verify:supabase`、`npm audit --omit=dev --audit-level=moderate`（0 vulnerabilities）均通過；Vitest 共 98/99 檔、970 項通過（含新增 8 項與 `posthog`、`member-auth-ui`、`prelaunch-pages`、`website-modification-checklist`）；僅 `tests/shopify-client.test.ts` 的 9 項 Live Shopify Storefront API 連線測試因本機執行環境無對外網路（`fetch failed`）未通過。`tsconfig.app.json` 檢查未在本次新增任何診斷錯誤。
- 尚未確認：遠端 GitHub CI（含 Live Shopify 測試）、PR 合併與正式站部署、登入會員實際寫入正式 `user_favorites` 與正式站瀏覽器畫面待上線後實測。

## 手機選單看不到「登入 / 註冊」（2026-12-08，店主手機截圖「手機近來看不到 登入」，分支 `claude/mobile-menu-login`）

- 原因：手機全屏選單貼齊畫面底部，底部浮動按鈕列（選單／搜尋／購物車，約 104px，z-50）蓋住選單最後幾列；未登入時「登入 / 註冊」是最後一列，被完全蓋住，選單也沒有留白可以捲上來。
- 程式碼（`src/components/feature/Header.tsx`）：未登入的「登入 / 註冊」移到選單最上方（全部商品之前）；選單底部加 `pb-[calc(8rem+env(safe-area-inset-bottom))]`，已登入的會員區塊（會員中心、訂單查詢、我的收藏、登出）仍在最下方，可以捲到按鈕列上方。桌面版不變。
- 已執行驗證：typecheck、vitest（98 檔 971 項）、build 通過；本機 dev server 390×700 開選單，「登入 / 註冊」在第一列；捲到底「關於我們」下緣 563px，高於底部按鈕 611px。本機 console 只有既有的 `/api` 500（本機沒有後端環境變數）。已登入狀態沒有在本機實測。
- 未確認：合併部署後正式站手機實測。

## 冰絲無痕平口安全褲補上部分材質（2026-12-08，店主問「缺材質的有到 NAS or 1688 API 看嗎」，選「先寫部分成分」）

- 來源：1688 供應商商品頁（offer `728638768562`，貨號 820#，與進貨紀錄相同）的商品屬性：主面料錦綸／尼龍 94%、底襠棉 100%、產地汕頭。說明圖沒有完整成分（只有其他商品的推薦圖），剩下 6% 沒寫是什麼纖維，不推測。
- Shopify（CARE，`custom.care_specs`）：寫入前沒有 `care_specs`（回讀為 null），只新增 `{"texture":"主布：尼龍 94%；底襠：棉 100%"}`。用專案 Shopify App client credentials 呼叫 Admin API `metafieldsSet`，無錯誤；暫存的開發環境變數檔用完即刪。產地沒有寫入（頁面仍顯示「請見商品包裝標示」）。
- 回讀：Storefront `care_specs.texture` 與寫入值相同；正式站 `/merchant-feed.xml` 27 項中 12 項有 `g:material`（本件 `尼龍`，說明含「質地／材質：主布：尼龍 94%；底襠：棉 100%」）；正式商品頁「商品資訊」顯示「材質　主布：尼龍 94%；底襠：棉 100%」。
- 其餘 4 件仍沒有寫入，因為 1688 資料不完整或互相矛盾（12/4 已查過 NAS 供應商資料夾，本次再查 NAS 的 MOMO 資料夾與 1688 商品屬性、說明圖）：
  - 舒適透氣內褲（N726）：屬性只有「面料莫代爾，主面料含量 45」、底襠莫代爾 30–50%；說明圖只有印花字樣。
  - 側邊細帶三角褲（貨號 741）：屬性寫錦綸／尼龍 90%、底襠棉 100%，但同一頁標題與說明圖寫「純棉」，互相矛盾。
  - 雙細帶高衩三角褲、乾爽透氣運動內衣：進貨紀錄裡的 1688 商品編號被試算表轉成科學記號，原商品無法確認；標題相同的其他商品只有「棉 90–95%」或「錦綸」等範圍或名稱，沒有完整比例；運動內衣最早的供應商商品已下架。
- 要補完整成分需要吊牌、洗標照片或供應商回覆。
- 未確認：Merchant Center 下次抓取後是否更新。

## Merchant Center 商品資料加上顏色與材質（2026-12-08，Merchant Center 建議「Update descriptions for Underwear：14 項缺顏色、材質」，店主說「好，加上」，分支 `claude/merchant-feed-color-material`）

- 背景：Merchant Center LUCISSI CARE 子帳戶 27 項商品全部核准，沒有政策或帳戶問題；通知只有成長建議，其中內褲 14 項建議在說明補「顏色、材質」。
- 程式碼：`api/_lib/merchant-feed.ts` 對服飾（`isApparelProduct`）標 `g:color`（預設規格的顏色）與 `g:material`（care_specs 主布纖維，例如「棉/嫘縈/彈性纖維」），說明在產品特點後加「可選顏色：…」。顏色來自 Shopify 規格：「顏色」選項，或「規格／款式」選項值（如「午夜藍,M (40~55kg)」「[款式一] 隱形中腰無痕內褲-翠綠幽夢,M（40-49kg）」）。商品資料查詢多取 `variants.selectedOptions` 與 `options`。非服飾不變。測試補在 `tests/merchant-feed.test.ts`。
- 已執行驗證：typecheck、vitest、build、`verify:content` 通過；以正式 Shopify 資料執行，16 件服飾都有顏色，11 件有材質；側邊細帶三角褲、雙細帶高衩三角褲、舒適透氣內褲、冰絲無痕平口安全褲、乾爽透氣運動內衣 5 件的 care_specs 沒填材質，不標 material（要補請在 Shopify 填 `care_specs` 的質地／材質）。
- 已上線：PR #290 於 2026-12-08 合併（`172a820`），合併前 CI 與 Codex 審查（無意見）皆通過。正式站 `/merchant-feed.xml` 回讀：27 項商品，16 項有 `g:color` 與「可選顏色」，11 項有 `g:material`（例如雲朵棉混紡中腰三角褲：霧光藍、棉/嫘縈/彈性纖維）。
- 未確認：Merchant Center 下次抓取後建議是否消失。

## 固定頁伺服器本文與 Organization 公司資料（2026-12-08，SEO／GEO 健檢後店主說「好，兩項都做」，分支 `claude/seo-static-pages-org`）

- 起因：以 GPTBot UA 抓正式站，退換貨說明、關於我們、客服中心、優惠活動的伺服器 HTML 只有標題、一句說明與站內連結，不執行 JavaScript 的 AI 爬蟲讀不到退貨條件、公司資料等本文；首頁 Organization 結構化資料缺統一編號、地址、客服聯絡方式，也沒有連到母品牌 LUCISSI。
- 程式碼：四頁的文字移到 `src/content/returnPolicy.ts`、`about.ts`、`customerService.ts`、`promotionGuide.ts`，頁面改讀這些內容（畫面不變）；`api/_lib/static-page-content.ts` 用同一份文字組成爬蟲備援區塊，`middleware.ts` 的固定頁帶入。優惠頁只放免運說明（程式預設運費）、3 步驟與 6 則使用須知，活動本身不放。`siteJsonLd` 加 `taxID`、`address`（PostalAddress，郵遞區號 221 與 lucissi.com 相同）、`contactPoint`（客服信箱、客服中心網址）、`parentOrganization`（`https://lucissi.com/#organization`）。測試補在 `tests/middleware.test.ts`。
- 已執行驗證：typecheck、vitest 98 檔 968 項、build、`verify:content` 通過；本機開發伺服器確認關於我們、退換貨說明、優惠頁的標題與段落和修改前相同。
- 已上線：PR #287 於 2026-12-08 合併（`d64c52b`），合併前 CI 與 Codex 審查（無意見）皆通過。正式站以 GPTBot UA 回讀，爬蟲備援區塊的純文字字數：退換貨說明 927、關於我們 891、客服中心 410、優惠活動 1,033（原本各只有標題與一句說明）；首頁 Organization 已含 `taxID`、`address`、`contactPoint`、`parentOrganization`。
- Google 複合式搜尋結果測試（2026-12-08，店主說「跑 Google 複合式搜尋結果測試」，以 Chrome 開 search.google.com/test/rich-results 測正式站）：
  - 首頁：Organization 1 項有效，無警告。
  - MEDION 商品頁 `/product/7811130785859`：Product snippets、Merchant listings、Breadcrumbs 各 1 項有效；Product snippets 只有 2 個非重大提示（缺選填欄位 `review`、`aggregateRating`；本站尚無評論，不加）。
  - 常見問題 `/faq`：Breadcrumbs 1 項有效。工具沒有列出 FAQPage，但正式站 HTML 確實輸出 FAQPage（12 則問答）；Google 自 2023 年起只對政府與醫療權威網站顯示常見問題複合式結果，工具因此不列，不是錯誤。FAQPage 仍保留給其他搜尋引擎與 AI 讀取。

## MEDION 第三張商品圖改為原廠外盒（2026-12-08，店主說「MEDION 主圖 請找圖來補足」→「好，兩項都做」）

- 原因：CARE 商品 7811130785859（MEDION 女性私密護理凝膠，單支 1.8 g）第三張圖 `qc-7811130785859-detail-fit-20261024.jpg` 原檔只有 861×646，放大後模糊；找不到可用的單支實拍（母站的兩張情境圖有「AI生成」浮水印，不可用作商品照）。
- 處理（Shopify 後台，Chrome）：以母站「女性護理私密凝膠」的原廠外盒實拍（4284×5712）去背，依 `docs/PRODUCT_IMAGE_STYLE.md` 做成 1600×1600 Ivory 底圖 `medion-box-studio-20261208`，加到商品並移除舊的模糊特寫（檔案仍在 Shopify Files，未刪）。替代文字「MEDION 女性私密護理凝膠｜原廠外盒（1.8 g × 20 支，本商品為單支販售）」。商品圖順序：單支實品管、單支取用情境、原廠外盒。
- 已驗證：Storefront API 回讀三張圖與替代文字如上，外盒圖 1600×1600。
- 清理：上傳時 Shopify Files 多出 3 份沒有被引用的相同檔案（`medion-box-studio-20261208.jpg`、`…_1cc5c291…`、`…_feed4ce9…`），2026-12-08 店主說「刪掉那 3 份重複的圖」後已刪除；Files 搜尋 `medion-box-studio` 只剩商品使用中的 `…_dfa09b7f…`（1 項商品），Storefront 回讀外盒圖仍在。


## 我們自己的帳號不計入流量分析（2026-12-08，店主復盤 12/7 數據後說「要排除我們測試帳號的資料」→「Yes, do it」，分支 `claude/exclude-internal-accounts`）

- 起因：12/7（台北）lucissicare.com 在 PostHog 有 9 個工作階段，其中 4 個是 Claude 的購物車截圖（模擬 iPhone，iOS 18.0.0）、2 個是 Claude 的速度量測（模擬 Android）、1 個爬蟲（Linux 1024×1024）、1 個很可能是店主手機（GA4 標為回訪、11:20 加入購物車）；真正的顧客只有 1 位（22:04 由 lucissi.com 連來，看舒緩凝膠 2 分鐘，未加入購物車）。GA4 3 位使用者、Vercel 約 7 位訪客也混了這些。原本的排除只靠瀏覽器標記 `?ga_internal=1` 與 GA4 的辦公室 IP，店主手機沒標記、Claude 每次量測都是新瀏覽器。
- 程式碼：新增 `src/lib/internalAccount.ts`。登入帳號若是管理員（`app_metadata.role = 'admin'`）或 `app_metadata.analytics_internal = true`，`AuthProvider` 就把這個瀏覽器標記為內部流量（與 `?ga_internal=1` 同一個 localStorage 標記，登出後保留，`?ga_internal=0` 取消）：GA4 之後的 page_view 與自訂事件帶 `traffic_type=internal`（`markInternalTraffic` 另以 `gtag('set')` 讓自動事件也帶），Vercel 依標記不送，PostHog 立即 `opt_out_capturing` 並停止錄影（`stopPosthogCapture`；載入中才登入時，載入完成後再檢查一次）。帳號名單不放在前端（公開程式庫），只讀登入後 JWT 的 app_metadata。測試：`tests/internal-account.test.ts`，並補 `tests/analytics.test.ts`、`tests/posthog.test.ts`。
- Supabase 正式專案（已執行，Supabase MCP）：先唯讀比對，正好 10 個帳號，再把 `analytics_internal: true` 合併進 `auth.users.raw_app_meta_data`（不動其他欄位）：明顯的測試帳號 5 個（saengak.com.tw 2 個、example.com、早期 TapPay 測試信箱、一個非管理員的店主信箱）、公司與合作夥伴信箱 5 個（lucissi.com 2 個、lucissicare.com、shipany.io 2 個）。管理員 3 個靠角色判斷，不另加。回讀：27 個帳號中 10 個有標記、10 個的 provider 都還在、管理員仍 3 個。fldubai.com／proton.me 的 11 個 11/12–11/14 註冊帳號與 3 個 Google 登入會員未標記（店主未確認是我們的）。
- 已執行驗證：typecheck、vitest 967 項、build、`verify:content` 通過。
- 已上線：PR #285 於 2026-12-08 合併（`e7ff370`），合併前 CI 與 Codex 審查（無意見）皆通過。正式站主程式 `/assets/index-B6xdaktS.js` 已含 `analytics_internal` 判斷。
- 未確認：登入後的實際排除效果尚未在正式站實測（需要用我們的帳號登入，Claude 不輸入密碼；待店主用手機登入一次）；app_metadata 在下次換發登入憑證（最多約 1 小時）或重新登入後才帶到前端。GA4 只篩掉之後的資料，12/8 以前的報表仍含我們的造訪。Claude 之後的量測與截圖一律在網址加 `?ga_internal=1`。

## 手機購物車版面（2026-12-07，店主傳手機截圖說「手機版購物車設計有問題」，分支 `claude/mobile-cart-layout`）

- 問題（正式站無頭 Chrome 重現）：購物車抽屜的商品列表與頁尾各自捲動，頁尾（明細、優惠券、配送方式、門市搜尋、發票）限高 65dvh。390×844 手機上商品列表只剩 87px、375×667 只剩 32px（商品被切掉）；結帳按鈕在頁尾捲動區最底部，打開購物車時看不到。免運條下方另有一段長運費說明，和配送方式卡片重複。
- 程式碼（`src/components/feature/CartSidebar.tsx`）：抽屜改為「標題列＋單一捲動區＋底部列」。捲動區依序是免運條、商品、商品小計／優惠折抵／預估運費、優惠券、配送方式、發票、密封品提醒、付款與出貨說明、清空購物車；底部列固定顯示預估總計與結帳按鈕（未登入可訪客結帳時是「登入結帳／訪客結帳」兩個按鈕）。選擇訪客結帳後 Email 與安全驗證放在捲動區最後（較高，不放底部列）。免運條移除長運費說明（各配送方式運費與門檻仍在配送方式卡片）。底部列加 `env(safe-area-inset-bottom)` 留白。測試補在 `tests/cart-estimated-total.test.tsx`。
- 已執行驗證：typecheck、vitest 955 項、build、`verify:content` 通過。預覽部署 `dpl_EBV67q784GwJMMnnLRsKndGhu9WS` 以無頭 Chrome（iPhone UA、觸控）在 390×844 與 375×667 加入濕巾後打開購物車：只剩一個捲動區（390 高 652px、375 高 475px），商品完整可見，預估總計與「登入會員後結帳」固定在底部，捲到底可看到發票、說明與清空購物車。
- 已上線：PR #283 於 2026-12-07 合併（`62fb23e`），正式部署 `dpl_5Q7HhNt5Vw6ZZmqfRHrDrzT2o9FK` READY。正式站無頭 Chrome（iPhone UA、觸控）390×844 與 375×667 加入濕巾後打開購物車：只有一個捲動區（390 高 598px、375 高 421px；比預覽矮 54px，因正式站底部列是「登入結帳（使用會員優惠）／訪客結帳」兩個按鈕），商品完整可見，預估總計 NT$150 與兩個結帳按鈕固定在底部，捲到底可看到發票、密封品提醒、付款與出貨說明、清空購物車。
- 未確認：按下「訪客結帳」後的 Email＋Turnstile 區塊（放在捲動區）與實際送出未在瀏覽器實測；店主截圖左側灰色「›」浮動標籤不在網站程式碼中，正式站無頭瀏覽器也沒有出現，推測是手機瀏覽器或擴充功能。

## 首頁第一次畫面：網頁字型改在頁面載完後載入（2026-12-07，店主看完 LCP 量測後說「Yes, fix it」，分支 `claude/home-first-paint-fonts`）

- 原因（量測見 PR #281）：慢速 4G 下首頁主視覺圖 0.1 秒就下載完，但第一次畫面（FCP＝LCP）要約 7.5 秒。首頁需要的版面分塊（`Footer-*.js`，含 Header、Footer、搜尋、framer-motion）約 3.4 秒才開始下載，和 `src/index.css` @import 的 Google Fonts（Noto Sans TC 可變字重切片約 1.2 MB）搶頻寬，到 7.3 秒才下載完。
- 程式碼：`src/index.css` 移除 Google Fonts @import；新增 `src/lib/webFonts.ts`，由 `src/main.tsx` 呼叫，在 window load 後（最晚 8 秒）加入同一個樣式表；曾載完字型的瀏覽器（localStorage `lucissi:web-fonts-loaded`）直接載入。字型到之前用系統字型（PingFang TC、微軟正黑體、Georgia），`display=swap` 換上。CSP 不需修改。測試 `tests/web-fonts.test.ts`。
- 已執行驗證：typecheck、vitest 97 檔 960 項、build、`verify:content` 通過。預覽部署 `dpl_6QkJhGiGHgx1oc8W7LvRxGeboUZh` 對正式站 `dpl_EbgQv4nCbCuEYZE4u7ZhTL27rKCR`，無頭 Chrome 手機 390×844、CPU 4 倍降速、停用快取、每次新的瀏覽器環境、交替成對，每次先清除 localStorage（量首次造訪）：
  - 慢速 4G（150 ms、1.6 Mbps）10 對：LCP 中位數 7.56 → 3.09 秒（10 對全部較快，最慢 3.13 秒）；LCP 元素仍是 `home-welcome-split.webp`。
  - 快速 4G（60 ms、9 Mbps）5 對：1.63 → 1.16 秒（5 對全部較快）。
  - 版面位移（CLS，取最大 session window）兩版都是 0.002–0.003，字型換上沒有造成可見位移。
  - 字型樣式表改在約 1.7 秒（慢速 4G）開始下載，最後 20 個 Noto Sans TC 切片仍會載完。
- Chrome 開預覽確認：三種字型都載入、localStorage 標記寫入、主控台沒有 CSP 或其他錯誤，首頁主視覺與 Cormorant Garamond 小標正常。
- 已上線：PR #282 於 2026-12-07 合併（`e278240`，店主說「Merge」），正式部署 `dpl_i6FcH1D96UKKmdcpCpyuDDWpMkxR`。lucissicare.com 同條件慢速 4G 兩次：LCP 3.50／3.52 秒（合併前中位數 7.56 秒）、字型樣式表約 1.5 秒開始下載、CLS 0.002；正式 CSS 已不含 Google Fonts @import。
- 未確認：上線後的真實使用者數據（Search Console Core Web Vitals、Vercel Speed Insights 未啟用）要等累積後再看；首次造訪的使用者會先看到系統字型、幾秒後換成 Noto Sans TC。
- 之後可再做（尚未做）：`src/mocks/userData.ts` 移出正式版面分塊、framer-motion 改 LazyMotion、首頁分塊 modulepreload、Remix Icon 字型（162 KB）自行託管或改 SVG。

## 首頁 LCP 量測：精簡查詢前後（2026-12-07，店主說「Measure the home page LCP」）

- 比較：PR #268（首頁精簡查詢）前一個正式部署 `dpl_DD8QYXSFMQ1PA2FQzC7Z1eYC493H`（#267，主程式 `index-DZQUC3Lg.js`）vs 目前正式部署 `dpl_EbgQv4nCbCuEYZE4u7ZhTL27rKCR`（`7cc3a10`，`index-C6rtnl_Y.js`）。Vercel 分享連結 2026-12-08 01:20 UTC 到期。部署網址不送分析（只在 lucissicare.com）。
- 方法：本機無頭 Chrome（CDP），手機 390×844、DPR 3，CPU 4 倍降速，停用快取（每次新的瀏覽器環境），首頁 `/`，新舊交替。
- 結果：
  - 慢速 4G（RTT 150 ms、下載 1.6 Mbps）10 對：LCP 中位 7.63 → 7.68 秒，每對差中位新版慢 0.04 秒，新版快 4／10 對。等於沒差。
  - 快速 4G（RTT 60 ms、下載 9 Mbps，接近先前紀錄的條件）5 對：LCP 中位 1.71 → 1.70 秒，新版快 3／5 對。12/1 正式站紀錄是 2.49～2.59 秒（當時量測端網路不穩，不能直接比）。
  - LCP 元素兩版都是主視覺 `home-welcome-split.webp`，不是商品卡，所以精簡查詢不影響 LCP（它的效果是少下載約 41 KB）。
- 發現（慢速 4G）：主視覺圖第 0.1 秒內已下載完，但 FCP＝LCP 約 7.5 秒。首頁是 lazy 分塊，靜態引入 `Footer`（`Footer-*.js` 約 59 KB），要等它下載完才能渲染；它排在約 1.2 MB 的 Noto Sans TC 字型切片（Google Fonts `wght@300..900` 可變字型，`src/index.css` `@import`）後面，第 7.3 秒才完成。另有 remixicon 字型 162 KB（jsDelivr）。單頁總下載約 2.7 MB，字型約 1.7 MB。可改善方向：預先載入首頁分塊與 `Footer`、縮減字型字重或延後載入字型。尚未修改。

## 商品頁精簡（2026-12-07，店主看完商品頁設計審視後說「Do #1–3 together」）

- 起因：設計審視發現價格區附近資訊重複（頂部公告列、兩行運費句、−% 與現省與促銷標語重複講折扣），產品內容分頁有與上方重複的「基本商品資訊」卡、中英混排標籤、外框套內框、單張或奇數張細節卡留半邊空白，手機固定購買列與頁內購買按鈕同時出現。
- 程式修改（`src/pages/product/page.tsx`、`src/components/feature/ShopifyDescriptionViewer.tsx`、`src/domain/productSpecs.ts`）：
  - 價格區：移除 −% 折扣字，保留原價（或單買合計）、售價、「現省 NT$X」；有原價折扣時不顯示 `promotion_badge`（目前 3 件組合商品的標語都在重講折扣，例如「全效禮盒・限時特惠 87 折」）；沒有折扣的標語（濕巾、噴霧）照常顯示。
  - 運費提示縮成一行：超商取貨未達門檻「超商取貨運費 NT$69・加入後還差 NT$X 免運」；超商已免運「已享／加入後超商取貨免運・宅配還差 NT$X」；沒有超商門檻「運費 NT$130 起・加入後還差 NT$X 免運」；全部免運「這筆訂單已享免運」／「加入後這筆訂單免運」。完整門檻規則留在頂部公告列與購物車。
  - 產品內容：移除「基本商品資訊」卡（品名、類別已在上方），品牌與產地併入規格卡（產地未填仍顯示「請見商品包裝標示」）；服飾為「商品資訊」卡（材質、產地）。成分等長文字整列靠左。編輯引言拿掉外框，不再框中框。細節卡為奇數張時最後一張佔滿整列（左圖右文）。版型指標拿掉英文。
  - 手機固定購買列：頁內「加入購物車／立即購買」在畫面中時收起（`IntersectionObserver`，收起時 `inert`），捲過後再出現。
  - 標籤改為純中文，爬蟲備援內容（`productSpecSection`、`careInstructionsTitle`）同步改變：「規格與成分」「商品規格」「商品資訊」「洗滌與保養說明」「使用方式與保存」，欄位如「容量／規格」「劑型」「適用部位」「產地」「主要成分」「品牌」。
- 驗證（本機）：typecheck、Vitest 954 項、build、`verify:content` 通過（新增精簡內容與奇數細節卡測試）。本機預覽（1440 px 與手機 375 px）檢查全效組合 `7829164785731` 與波浪三角褲 `7811216998467`：價格區、一行運費、規格卡成分靠左、3 張細節卡排版、手機購買列在頁內按鈕可見時收起、捲過後出現。
- 正式站確認（PR #271 合併為 `0a6a0bf`，Vercel `saengak-web-d2ux` production 部署成功後，2026-12-07 在 lucissicare.com 檢查）：
  - 濕巾 `7819900551235`：「超商取貨運費 NT$69・加入後還差 NT$548 免運」。
  - 慕斯 `7819899994179`、噴霧 `7819995545667`、全效組合 `7829164785731`：「加入後超商取貨免運・宅配還差 NT$X」。
  - 全效組合：沒有「87 折」標語、沒有 −% 字，顯示「現省 NT$114」；有「規格與成分」卡，沒有「基本商品資訊」卡。
  - 手機 375 px（全效組合）：頁內「加入購物車」在畫面中時固定購買列 `aria-hidden`＋`inert` 並移出畫面，捲過後出現。
  - 未在正式站逐一檢查：沒有超商門檻時的「運費 NT$130 起…」與全部免運兩句（本機已看過第一句）、其他 2 個組合商品的標語。
- 未處理：分頁按鈕配色（選中灰米色、未選淺綠）不一致；「pH 5.5／無香料」在 Shopify 內容中重複多次（內容問題，不是程式）；慕斯原廠長圖上的「Vegan」標章，NAS 上的證書可能已於 2026-03-19 到期，屬宣稱風險，需確認是否有更新證書。

## Saengak 商品圖：換掉低解析度圖、修正替代文字（2026-12-07，店主說「Yes, do it」）

- 範圍：Shopify CARE 後台 7 件 Saengak 商品（慕斯、濕巾、噴霧、凝膠、3 個組合）的圖片，**不是程式設定**。MEDION 凝膠的 861×646 細節圖不是 Saengak 商品，NAS 沒有可替換的原廠圖，未動。
- 凝膠：594×471 推管特寫（同一檔案也掛在 3 個組合）從 4 件商品解除關聯；凝膠改放 NAS `產品3/6.jpg` 實拍外盒（裁成 2048×2048，第 3 張），替代文字「盒裝（1.8 g × 7 支）外盒實品照」。凝膠有「盒裝 7 支」規格，所以外盒照只放凝膠，不放組合（組合只含散裝 1–2 支）。
- 組合：改加凝膠既有的 1000×1000 單支實拍（「獨立包裝，按需要取用」）。同理解除組合裡的外盒圖（養膚組 1200×896、全效組 720×1280），以及重複圖（潔淨組 1 張、全效組 2 張）。每個組合現在 5 張：主圖、情境、各內容物實拍。
- 噴霧：440×330 瓶身裁切圖（與 1000×1000 正面實品照重複）解除關聯，剩 6 張。
- 替代文字 12 張：檔名式 alt（「- 04_主圖.jpg」等）與掛錯商品名的共用圖（例如慕斯頁的「潔淨調理舒緩組｜按壓出泡的瓶口」）改為「Saengak 品名｜內容」；噴霧 3 張補上品牌。
- 沒用的 NAS 素材：詳情頁圖卡含 99.9% 抑菌、Vegan、Dermatest、臨床圖表、韓文評價、100% 退款等說法；`模特圖/` 與 `250908_AI_*` 是 AI 圖。NAS 沒有比現有更高解析度的推管特寫。
- 回讀：Admin API 每件圖片順序與替代文字都符合計畫；前後值見 `docs/shopify/saengak-gallery-2026-12-07.json`。正式站爬蟲 HTML（凝膠、全效組、噴霧）有新外盒圖、沒有已解除的 3 張舊圖。
- 未確認：正式站畫面截圖未做；Merchant Center 商品圖要等下次同步。

## 濕巾描述加「無添加香料」（2026-12-05，店主說「Yes, check wipes」→「Yes, add it」）

- 起因：白帶文章建議避免香氛濕巾，側欄「推薦日常護理」可能列出私密濕巾；濕巾是否含香料原本未確認。側欄不是依文章挑商品，而是所有文章共用前 3 件有貨暢銷商品。
- 原廠依據（NAS `/saengak_kr/INNER SAENGAK_CAS NO. FOR Formula_07092025_updated (4).pdf`，唯讀下載、檢查後已刪本機副本）：濕巾（Cleansing Tissue）10 項成分沒有 Fragrance，所以與文章不衝突，側欄不改。
- 順便核對其他 Saengak 香料說法，都與原廠表相符：同一份文件只有 Whipped Wash 含 Fragrance，本站潔淨慕斯的成分表與不含香料的 Foaming Wash 相同，「無香料配方」正確；凝膠「無香料」正確；噴霧含大馬士革玫瑰花水（天然），「不添加合成香料」正確。
- 修改（Shopify CARE 後台，**不是程式設定**）：濕巾描述第二段「弱酸性 pH 5.5，含乳酸桿菌…」改為「弱酸性 pH 5.5、無添加香料，含乳酸桿菌…」。其他段落、8 張詳情圖、metafield 未動。前後值與依據：`docs/shopify/wipes-fragrance-free-2026-12-05.json`。
- 回讀：Storefront API 已是新文字、詳情圖 8 張；正式站 `/product/7819900551235` 顯示新文字。

## 首頁商品區改用精簡查詢（2026-12-05，店主說「Yes, start that」）

- 原因：PR #219 只讓商品列表改用精簡欄位；首頁「本季精選」（`ProductSection`）與「私密保養」（`SolutionSection`）共用的 `loadHomeProducts`（`first: 50`）仍取完整欄位（`descriptionHtml`、SEO、商品頁 metafield、20 張圖、規格 SKU 與圖片）。首頁兩區只顯示卡片，只缺 `SolutionSection` 要的 `subtitle`、`promotionBadge` 兩個 metafield。
- 修正：`LIST_PRODUCT_FRAGMENT` 加取 `custom.subtitle`、`custom.promotion_badge` 兩個 metafield；`src/lib/homeProducts.ts` 改用 `fields: 'list'`。商品列表頁也會多收到這兩個短欄位，影響很小。
- 回應大小（正式商店 27 件商品，`first: 50`，直接呼叫 Storefront API）：解壓 393 → 103 KB，gzip 44.2 → 12.8 KB。
- 驗證（本機）：typecheck、Vitest 951 項、build、`verify:content` 通過。連正式 Storefront API 的比對測試新增 `subtitle`、`promotionBadge`，精簡與完整查詢的卡片欄位完全相同（27 件；subtitle 27 件、促銷標籤 5 件兩邊一致）。本機預覽首頁：「本季精選」4 張卡片、「私密保養」組合 3 張卡片，促銷標籤與副標都顯示，無讀取錯誤（主控台的 500 來自本機 `/api` 缺 Shopify 管理端密鑰，與此變更無關）。
- PR #268 已合併（`e756090`），正式站主程式 `index-iX9gXCQl.js` 含新的精簡查詢（帶 `promotion_badge`）。正式站首頁（Chrome，標記內部流量）：「本季精選」4 張卡片、「私密保養」組合 3 張卡片，3 個促銷標籤與副標都顯示，無讀取錯誤、主控台無錯誤；Shopify 請求回 200。
- 首頁 LCP 前後差異：2026-12-07 量測，沒有差異（見「首頁 LCP 量測：精簡查詢前後」）。

## FREESHIP 會員已領取優惠券改為已過期（2026-12-05，店主說「好，改成已過期」）

- 原因：FREESHIP 已在 Shopify CARE 停用、`promotions.is_active` 已為 false（PR #262），但 2 位會員先前領取、未使用的 `user_coupons` 仍是 `available`，會員中心「我的優惠券 → 可使用」會列出，結帳卻無法套用。
- 變更：migration `20261205160000_expire_freeship_user_coupons` 把 FREESHIP 且 `status = 'available'` 的 `user_coupons` 改為 `expired`（不刪除；已使用的不動）。已在正式 Supabase 執行，並寫入 `supabase_migrations.schema_migrations`。
- 回讀：FREESHIP 2 筆皆為 `expired`、`used_at` 為空；WELCOME100 3 筆 `available` 未受影響；schema_migrations 有 `20261205160000 expire_freeship_user_coupons`。
- 未確認：未登入這 2 位會員的帳號檢查會員中心畫面；依程式，`expired` 會列在「已過期」分頁。

## Search Console 要求建立索引（2026-12-05，店主說「好，送出收錄」）

- 帳戶：Search Console `sc-domain:lucissicare.com`（charlie.liu6989 的 Chrome 設定檔）。以「網址檢查」逐一送出「要求建立索引」，4 個都顯示「已要求建立索引」（已加入優先檢索佇列）：
  - `/product/7811216998467`、`/product/7811021570115`、`/product/7811049881667`：送出前已是「網址已在 Google 上」，產品摘要、商家資訊、導覽標記各 1 個有效項目；這次是請 Google 重新檢索，取得最新內容。
  - `/promotion`：送出前是「網址不在 Google 上：Google 不認識這個網址」，檢查頁也沒偵測到參照的 Sitemap。但正式站 `sitemap.xml` 已有 `/promotion`，Search Console Sitemap 頁顯示 12/5 已讀取、成功、找到 55 個網址，所以只是 Google 還沒處理到。
- 尚未確認：實際收錄要等 Google 檢索，幾天後再用網址檢查回讀 `/promotion`。

## Merchant Center 審查結果與超商取貨運費（2026-12-05，店主說「好，先查審查」→「好，兩項都改」）

- 審查（Merchant Center Lucissi Care `5923769575`，company@lucissi.com 的 Chrome 設定檔）：27 項商品由「審查中」變為「受限」，核准 0、不核准 0。商品詳情（例：`7828435107907` 舒緩凝膠）顯示「已在 Google 顯示但曝光受限」，原因「Pending initial review — Limits visibility in Taiwan，最多 3 個工作天」，是帳戶初次審查，不是商品資料問題。帳戶層級只剩「沒有連結 Google Ads」（只影響廣告）。資料來源 `PRODUCTS SOURCE 2` 每日抓取正常（最後 12/4 12:01 PST、27 項）。退貨政策「Standard for Taiwan」為 Verified。
- 新增運費方案「超商取貨」（Merchant Center 設定，**不是程式設定**）：台灣、全部商品；截單 14:00 台北時間、處理 0–1 天、運送 1–2 天（皆週一至週五，與網站 `DISPATCH_PROMISE`／`TRANSIT_PROMISE` 一致）；固定 NT$69、滿 NT$699 免運。一個方案只能設一種價格，所以另開方案，原本的宅配方案（NT$130、滿 NT$1,500 免運）未動。回讀：運費政策列表兩個方案都是 Complete、1–3 天、台灣、全部商品。
- 退貨運費未改：Merchant Center 退貨政策「退貨標籤」為「顧客負擔」，網站寫「7 日內退貨，退回運費由我們負擔」。介面只有在退貨標籤選「隨包裹附上」或「下載列印」時才能設「免費」；網站流程是來信後由客服告知寄回方式，不提供標籤，所以取消編輯、未儲存（政策仍為 Verified）。店主同日決定「維持現狀」：Merchant Center 保留「顧客負擔」，網站照舊由店家負擔退回運費（實際對顧客較有利）；之後若改成提供退貨標籤再調整。
- 會員首單免運伺服器旗標（同日）：Vercel `saengak-web-d2ux` production 有 `LUCISSI_MEMBER_PERK_ENABLED` 與 `VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED`（sensitive，值讀不到）。以假 Bearer 呼叫 `POST /api/promotions/lucissi-member-perk` 回 401 `MEMBER_SESSION_INVALID`；程式在旗標不是 `true` 或缺 Supabase 設定時會先回 503 `PERK_UNAVAILABLE`，所以旗標為開啟。未實際發出代碼。

## 會員首單免運開放所有新會員（2026-12-05，店主問「我們現在是和 Lucissi 一樣嗎 新會員免運費」後說「好，改成所有新會員都能領」，分支 `claude/member-perk-all-new-members`）

- 比對（同日讀兩站程式）：lucissi.com 2026-12-04（母站 `70d25a0`）起，Email 已驗證、在 LUCISSI 尚無付款訂單的會員都能領首單免運；CARE 原本還要求母站確認是 LUCISSI 會員（`NOT_LUCISSI_MEMBER`），CARE 新會員看得到區塊卻領不到。
- 程式：`api/promotions/lucissi-member-perk.ts` 移除 `checkLucissiMembership`，條件改為已登入、Email 已驗證、在 CARE 沒有付款訂單（仍先認領同 Email 訪客訂單）。Shopify 折扣名稱前綴「LUCISSI 會員首單免運」、`LC` 代碼格式、60 天、限用一次、綁定本人與 webhook 結算都不變，已發出的代碼照常結算。`checkLucissiMembership` 與 `/api/partner/member-status` 保留未刪。
- 文案：領取卡片（優惠頁、會員中心）改「MEMBER PERK／會員首單免運／還沒在 LUCISSI CARE 下過單？…」、按鈕「領取免運代碼」、未登入「註冊／登入後領取」、底部「需先完成 Email 驗證。兩站會員帳號與訂單各自獨立」；首頁區塊改「加入會員即可領取／登入後領取專屬免運代碼／註冊／登入領取代碼」；購物車輸入到領券處的提示改「這是會員首單免運專屬代碼」。隱私權政策「與 LUCISSI 的會員資格互認」改為「與 LUCISSI 官網的關係」（不再向官網查詢會員資格），最後更新改 2026年12月5日。
- 驗證（本機）：Vitest 951 項、`npm run typecheck`、build、`verify:content` 通過；新增測試確認領取流程不呼叫母站、有付款訂單回 `NOT_FIRST_ORDER`。本機預覽（旗標開啟、未接 Supabase）1440／375：首頁區塊、優惠頁卡片、隱私權段落文字正確，無水平捲動。
- 上線（同日店主說「好，合併後回報」）：PR #263 合併為 `57e07e3`，Vercel `saengak-web-d2ux` 正式部署 READY。正式站檢查（Chrome，未登入，1728 寬）：`/promotion` 卡片「MEMBER PERK／會員首單免運／還沒在 LUCISSI CARE 下過單？…／註冊／登入後領取」；首頁區塊「首單免運／加入會員即可領取／登入後領取專屬免運代碼／註冊／登入領取代碼」；`/privacy` 已無「資格互認」，顯示「與 LUCISSI 官網的關係」、最後更新 2026年12月5日；均無水平捲動。未登入 POST `/api/promotions/lucissi-member-perk` 回 401 `MEMBER_LOGIN_REQUIRED`，只代表端點存在：登入檢查在伺服器旗標 `LUCISSI_MEMBER_PERK_ENABLED` 與憑證檢查之前，無法據此確認旗標開啟（Codex 審查 PR #264 指出）。
- 未驗證：正式站以非 LUCISSI 會員的新帳號實際領取（需真實登入）；正式伺服器旗標 `LUCISSI_MEMBER_PERK_ENABLED` 本輪未回讀（前台卡片顯示只代表 `VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED` 開啟）。

## 免運功能測試與文案完善（2026-12-05，店主說「請協助測試還有完善整個功能 包含文案」，分支 `claude/free-shipping-polish`，PR #260）

- 真實結帳頁（正式 Shopify，公開 Storefront 憑證建立測試購物車後開 `checkoutUrl`，未填 Email、未下單）：超商地址 NT$698 只顯示「7-11取貨 NT$69」；NT$699 只顯示「7-11取貨 免費」、總計 NT$699；宅配地址 NT$1,499 顯示順豐宅配 NT$130、黑貓宅配 NT$146，不顯示超商運費。Shipy 隱藏規則與兩個門檻都正確。
- 修正（bug）：購物車配送方式按鈕原本共用一個「是否免運」，NT$699–1,499 選超商時宅配按鈕也顯示「已達免運門檻，運費 NT$0」，選宅配時超商顯示 NT$69。改為 `homeFree`／`pickupFree` 各自依門檻判斷，按鈕寫出自己的門檻（「運費 NT$130 起，滿 NT$1,500 免運」）。
- FREESHIP（店主同日選「網站隱藏」）：自動免運後這張滿 NT$1,500 免運券沒有額外效果、用了會佔掉每人一次。加入 `HIDDEN_PROMOTION_CODES`：優惠頁不列出、API 與領券擋下，已領取的 2 張（正式 `user_coupons` 狀態 available）不再出現在錢包與購物車。Shopify 折扣本身未動，要停用須在 Shopify 後台另外處理。
- 文案：優惠頁「全部優惠」「免運專區」加「自動免運，不必領券」說明、FAQ 加「免運需要領券嗎？」；購物車用免運券時「已套用免運優惠，這筆訂單免運」、全部免運時「宅配與超商取貨皆已免運」、折扣後跌破門檻的提醒寫出配送方式與門檻；商品頁已滿宅配門檻時「宅配與超商取貨皆免運」、已達超商門檻時「購物車已享超商取貨免運，加入後宅配還差 …」。
- 後台：「全館免運門檻」改「宅配免運門檻」、新增「超商取貨免運門檻」欄位（寫入 `pickup_free_shipping_threshold`，不得高於宅配）；儀表板原本寫死「NT$ 1,000」改讀兩個門檻。
- 驗證（本機）：Vitest 949 項（新增配送方式按鈕各自門檻 2 項）、build、`verify:content` 通過；typecheck app 27 個錯誤與 main 相同。本機 dev server（只用正式站公開的前端設定）：購物車小計 NT$876 選宅配時「宅配到府：運費 NT$130 起，滿 NT$1,500 免運／超商取貨：已免運，運費 NT$0」，切超商後宅配按鈕仍是 NT$130 起、三家超商 NT$69 劃掉為 NT$0；優惠頁 1280 與 375 寬度說明區塊正確、免運專區不再顯示「目前尚無此分類活動」、無水平捲動。本機 `/api` 無伺服器函式回 500（預期）。
- Codex 審查（`c7c24fd`）提出一項 P2：後台超商門檻存 0／空白會成功但前台改用 NT$699。已改為儲存前要求正整數且不高於宅配（`5108d8c`，新增測試，Vitest 950 項），討論串已回覆並解決。
- 上線：PR #260 合併為 `0f1d78f`，Vercel 正式部署成功後檢查（同日）：`/api/shopify/discounts` 只回 WELCOME100；Chrome 正式站商品頁（購物車原有 NT$20）提示「加入後超商取貨免運，宅配還差 NT$711」，加入 NT$769 後購物車 NT$789：選宅配時「宅配到府：運費 NT$130 起，滿 NT$1,500 免運／超商取貨：已免運，運費 NT$0」、預估運費 NT$130；選超商時宅配按鈕不變、三家超商 NT$69 劃掉為 NT$0、預估運費免運；商品頁改為「加入後滿 NT$1,500，宅配與超商取貨皆免運」。`/promotion` 顯示「自動免運，不必領券」、FAQ 有「免運需要領券嗎？」、頁面沒有 FREESHIP、無水平捲動。測試加入的商品已移除。
- Migration 補紀錄（同日店主說「補上 migration 紀錄和 pickup_shipping_fee 說明」）：以 Supabase MCP 在正式專案 `tmqzkagkrzhioftvwbqo` 單一交易執行 `20261205120000_pickup_free_shipping_threshold.sql` 的內容（insert 因已存在而不動作、update 改 `pickup_shipping_fee` 說明為「達超商免運門檻 pickup_free_shipping_threshold 免運」），並寫入 `supabase_migrations.schema_migrations` 版本 `20261205120000`（名稱 `pickup_free_shipping_threshold`，statements 為檔案內容）。回讀：`list_migrations` 最新為 `20261205120000`；`pickup_shipping_fee` 值仍 69、說明已更新；`pickup_free_shipping_threshold` 仍 699。免運調整的待辦至此全部完成。
- Shopify 停用 FREESHIP（同日店主說「請在 Shopify 停用 FREESHIP」）：CARE 後台（Chrome）折扣「初夏免運專案 - 滿額免運費」（代碼 FREESHIP，`DiscountCodeNode/1345655799875`，已使用 0 次）以「更多動作 → 停用」停用，狀態改為「已到期」、生效日期 9月4日 至 12月5日；未刪除，要恢復可在後台重新設定日期。回讀：Storefront 測試購物車 NT$1,538 套 FREESHIP 為 `applicable: false`（WELCOME100 仍 `true`）；`/api/shopify/discounts` 只回 WELCOME100。Supabase 同步停用（店主說「好，停用並合併」）：新增 `supabase/migrations/20261205140000_deactivate_freeship_promotion.sql`（比照 `20261108073443_deactivate_retired_promotions`，只改 `is_active`、保留資料列），以 Supabase MCP 在正式專案單一交易執行並寫入 `schema_migrations` 版本 `20261205140000`。回讀：FREESHIP `is_active = false`、WELCOME100 仍 `true`；`schema_migrations` 最新為 `20261205140000`。網站另以 `HIDDEN_PROMOTION_CODES` 隱藏 FREESHIP，兩者並存。

## 相依套件：framer-motion 14.14、關閉 #16、React 19.3.1（2026-12-05，店主說「好，先做 #116」「好，關掉」「好，升級 React」）

- framer-motion：Dependabot #116 合併，正式站已載入 14.14.0。
- #16（只升 react、不升 react-dom 的舊 Dependabot PR）已過時，依店主指示關閉。
- React：PR #257 把 react 與 react-dom 升到 19.3.1、@types/react 19.3.3、@types/react-dom 19.3.0，只改 `package.json` 與 `package-lock.json`；`npm ls` 只有一份 React。合併前本機：Vitest 947 項通過、打包成功，型別檢查錯誤數與 main 相同（app 27、node 110，皆為既有錯誤，逐行比對無新增）；CI 與 Codex 審查（`56f80c3`，無問題）通過。
- 合併（`024232d`）後正式站驗證（2026-12-05）：主程式 `index-Da-y3Ih-.js` 內含 React 19.3.1；首頁、`/products`、分類頁、`merchant-feed.xml`、`sitemap.xml` 皆回 200；商品頁 `/product/7810527723587` 在 Chrome 正常顯示標題、顏色／尺寸與加入購物車按鈕，無主控台錯誤。未在正式站實際加入購物車或結帳。

## 免運 NT$699 上線完整度複查（2026-12-05，店主說「請檢視目前免運調整是否完整上線」）

- 正式站部署為 main `befe44e`（含 PR #252）。`/llms.txt` 運費列為兩個門檻。
- Supabase（MCP 唯讀）：`pickup_free_shipping_threshold` = 699、`free_shipping_threshold` = 1500、`pickup_shipping_fee` = 69、`sf_home_shipping_fee` = 130、`default_shipping_fee` = 146、`store_pickup_enabled` = true。`pickup_shipping_fee` 說明仍是舊文字（migration 的 update 未執行）；migration 紀錄最新仍是 `20261117125105`，`20261205120000` 沒有紀錄。
- Shopify 運費（公開 Storefront 憑證建立不下單的測試購物車）：超商地址 NT$698 三家超商各 69、**剛好 NT$699 各 0**、NT$1,499 各 0；宅配 NT$699、NT$1,499 皆為順豐 130／黑貓 146。邊界已確認。
- 購物車進度條（Chrome，正式站）：小計 NT$789 顯示「超商取貨已免運；宅配再消費 NT$711 也免運」，宅配選順豐預估 NT$130、切超商預估免運且門市按鈕顯示 NT$69 劃掉為 NT$0；小計 NT$20 顯示「再消費 NT$679 即可享超商取貨免運」、超商運費 NT$69。測試加入的商品已移除。
- Shopify 運送政策頁（同日店主說「好，發布」）：在 CARE 後台（Chrome，`admin.shopify.com/store/gh2xgs-zf/settings/legal`）只替換「運費」段為「黑貓宅配 NT$146、順豐宅配 NT$130，7-11取貨、全家取貨、萊爾富取貨各 NT$69。超商取貨單筆商品金額滿 NT$699 免運，宅配單筆商品金額滿 NT$1,500 免運；使用折扣碼時，免運資格與實際運費以結帳頁計算結果為準。」，其他段落未動；存檔後公開頁 `gh2xgs-zf.myshopify.com/policies/shipping-policy` 回讀一致。（Shopify MCP 連到的是母站 LUCISSI，未用它寫入。）
- **仍未完成**：真實結帳頁（Shipy 隱藏規則）仍未走到；migration `20261205120000` 紀錄與 `pickup_shipping_fee` 說明未補。

## 免運比照 lucissi.com：超商取貨滿 NT$699、首頁改會員首單免運（2026-12-05，店主說「免運請參考 lucissi.com」）

- 參考：lucissi.com 正式站首頁（同日讀取）——主視覺下方信任列「台灣超商取貨滿 NT$699、宅配滿 NT$1,500 免運」，接著「Member Perk 首單免運」區塊；母站 `LUCISSI_website` 設定 `pickupFreeShippingThreshold: 699`、`freeShippingThreshold: 1500`。店主選擇比照「超商取貨 NT$699 門檻」與「首頁改首單免運區塊」，沒有選信任列。
- 程式（本 PR，分支 `claude/pickup-free-shipping-699`）：
  - `src/domain/shipping.ts` 新增 `DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD = 699`；`ShippingMethods` 新增 `pickupFreeShippingThreshold`（不高於宅配門檻）與 `hasPickupFreeTier`、`freeShippingThresholdFor`、`freeShippingRule`、`nextFreeShippingStep`（移植母站 `shipping-display.ts`）。超商門檻可由公開 `site_settings.pickup_free_shipping_threshold` 覆寫。
  - 主視覺底線連結（`shippingHeadline`）改「台灣超商取貨滿 NT$699、宅配滿 NT$1,500 免運」（超商關閉時維持「台灣宅配單筆滿…」）。頂部公告列改「超商取貨滿 NT$699、宅配滿 NT$1,500 免運」，手機只放「超商取貨滿 NT$699 免運」（公告列不打 API，用程式預設值；超商關閉時要一起改）。原本「全館滿」與「單筆滿」不一致的問題一併解決。
  - 購物車：預估運費依所選配送方式用對應門檻；進度條先算超商門檻（「再消費 X 即可享超商取貨免運」），達到後改算宅配（「超商取貨已免運；宅配再消費 X 也免運」）；說明列改 `freeShippingRule`。商品頁價格下方運費說明加上超商差額。FAQ 運費答案與 llms.txt 改為兩個門檻。
  - 首頁免運區塊（`FreeShippingBanner.tsx`）改為「Member Perk／首單免運／LUCISSI 官網會員即可領取」，說明條件（不限金額、限本人首次購物一次、60 天內有效，與 `LucissiMemberPerkCard` 相同），連到 `/promotion` 領取；版型不變。`VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED` 關閉時改顯示滿額免運（兩個門檻）。說明只在「，」「、」後換行。
  - Migration `supabase/migrations/20261205120000_pickup_free_shipping_threshold.sql`：新增公開設定 `pickup_free_shipping_threshold` = 699，更新 `pickup_shipping_fee` 說明（正式站已由店主執行 insert，見下方）。
- 驗證（本機）：Vitest 947 項、build、`verify:content` 通過，typecheck 改動檔案沒有新錯誤。本機 1440、390 截圖：公告列、首單免運區塊（手機說明不再單字一行）、關閉權益時的滿額免運區塊正確、無水平捲動。本機讀到的超商取貨開關為關閉，所以本機主視覺連結仍是宅配單一門檻；超商開啟時的文字由單元測試確認。
- 上線（同日店主說「好」）：Supabase MCP 與 Chrome MCP 在本工作階段一直逾時（hook 未回應），改由店主自己操作：正式 Supabase `tmqzkagkrzhioftvwbqo` SQL Editor 執行 migration 的 insert（同檔更新 `pickup_shipping_fee` 說明的 update 沒有執行，只影響後台說明文字）；Shopify `gh2xgs-zf` 一般設定檔 Domestic 的「7-11取貨」「全家取貨」「萊爾富取貨」免運條件 1,500 → 699（黑貓宅配、順豐宅配維持 1,500）。正式 migration 紀錄當時未寫入，已於同日稍後補上（見最上方「免運功能測試與文案完善」一節）。
- 驗證：以網站公開金鑰讀正式 `site_settings` 回讀 `pickup_free_shipping_threshold` = 699、`free_shipping_threshold` = 1500、`store_pickup_enabled` = true、`pickup_shipping_fee` = 69。PR #252 合併為 `4a2161a`，Vercel 部署成功後，正式站無頭 Chrome 1440、390 截圖：公告列（桌機兩個門檻、手機只有超商）、主視覺連結「台灣超商取貨滿 NT$699、宅配滿 NT$1,500 免運」、首單免運區塊正確、無水平捲動；`/llms.txt` 運費列為兩個門檻。Shopify 運費條件當時是店主回報已改，未回讀。
- Shopify 回讀（同日稍後，以網站同一組公開 Storefront 憑證建立不下單的測試購物車，收件地址用超商門市格式 `[110035] …`、公司欄「7-ELEVEN 7-11一勝門市」，讀 `deliveryGroups` 運費）：第一次回報「好了」後，NT$769 超商仍為 7-11取貨／全家取貨／萊爾富取貨各 NT$69、NT$1,538 才 0，代表 Shopify 未生效，網站與結帳一度不一致（PR #252 上線後約數十分鐘）。店主重新在 CARE 後台修改並儲存後再測：NT$650 超商各 69、NT$769 超商各 0、NT$1,538 超商各 0；宅配 NT$769 為順豐 130／黑貓 146、NT$1,538 為 0，與網站一致。剛好 NT$699 的邊界因沒有合適金額組合未測。
- 未驗證：購物車進度條在正式站的實際顯示（只有單元測試）；真實結帳頁（Storefront 購物車運費與結帳頁同一套運費規則，但 Shipy 隱藏規則只在結帳頁套用）。
- 待辦（同日回讀仍未改）：Shopify 運送政策頁「運費」段仍寫「單筆商品金額滿 NT$1,500 免運，任何配送方式皆適用」，建議改為「黑貓宅配 NT$146、順豐宅配 NT$130，7-11取貨、全家取貨、萊爾富取貨各 NT$69。超商取貨單筆商品金額滿 NT$699 免運，宅配單筆商品金額滿 NT$1,500 免運；使用折扣碼時，免運資格與實際運費以結帳頁計算結果為準。」（須店主在 Shopify 後台更新，或 MCP 恢復後經同意更新）。
- **停止點（2026-12-05，店主說「請先此停止」）**：網站、Supabase、Shopify 運費三處已一致並回讀。剩下：(1) Shopify 運送政策頁免運文字（建議文字見上方「待辦」）；(2) 真實結帳頁 NT$699–1,499 選超商運費 0、剛好 NT$699 邊界；(3) 購物車進度條正式站顯示；(4) 是否比照母站 Lalamove 雙北當日送與香港順豐國際，未決定；(5) migration `20261205120000` 正式站只執行了 insert、沒有 migration 紀錄。本工作階段所有 MCP 工具（Supabase、Chrome、Shopify）因 hook 逾時無法使用，需在新工作階段重試。交接摘要另存共用記憶 `~/.agents/shared-context/projects/c8bd06b5eba66ed4ef12/`。
- 上一節 PR #250（免運區塊放進頁面寬度、照片改右）已於同日合併為 `9ff829f`，Vercel 部署成功後正式站 1440、820、390 截圖確認版型、照片已載入、無水平捲動。

## 首頁主視覺改版與免運區塊（2026-12-04，店主說「也加上免運 banner」、「home page banner 請參考 lucissi 現在的 banner 重新設計」）

- 參考：LUCISSI 母站正式站首頁（同日開啟確認）與 LUCISSI_website `origin/main` 的 `HomeHero.tsx`、`MemberPerkBanner.tsx`（12/02 改為參考 victoriassecret.com/tw 的版型）。
- 程式（本 PR）：
  - 主視覺（`src/pages/home/components/HeroSection.tsx`、`src/content/homeHero.ts`）：拿掉三張輪播，改為單張。桌機左半照片、右半品牌色塊（`bg-brand`），上面有英文斜體小標、大字標題 h1「貼近身體的日常照護」、一句說明、6 個白色按鈕（三個照護分類、全部商品、精選商品、優惠活動），最後一行免運底線連結（`shippingHeadline`，連到 `/faq`）。手機照片在上、色塊在下。
  - 照片：新增 `public/images/lucissi-v5/home-welcome-split.webp`，取原 `home-welcome` 右側 930px（原圖左半是留白，半寬放不下整張）；middleware 首頁預載跟著改成這張。
  - 免運區塊（`src/pages/home/components/FreeShippingBanner.tsx`，放在主視覺之後）：比照母站會員首單免運區塊，桌機 2/3 照片（`promotion-shipping`）、1/3 品牌色塊，大字「滿額免運」，下方寫「單筆滿 NT$… 即享免運」、適用的配送方式，以及「使用折扣碼時，免運資格以結帳頁計算為準」，連到 `/products`。門檻與配送方式讀 site_settings（`useShippingMethods`），讀到前用程式預設值 1,500。
  - 字型與色票（`src/index.css`）：Google Fonts 加 Noto Serif TC 400 與 Cormorant Garamond 斜體 400（同母站），新增 `--font-serif`、`--font-display`、`--color-gold`（#d6ba84，在 brand 底上對比約 5:1；ivory 字約 8.8:1）。
- 文案只用既有門檻與配送規則，沒有新增優惠。頂部公告列仍寫「全館滿」，新區塊寫「單筆滿」（與 FAQ、購物車一致），未改公告列。
- 驗證（本機）：`tests/home-free-shipping-banner.test.tsx` 4 項（主視覺只有一個 h1、按鈕連結、不再輪播；免運區塊預設門檻、site_settings 門檻與超商取貨文字），`tests/middleware.test.ts` 改用新的主視覺設定；Vitest 943 項、build 通過，typecheck 改動檔案沒有新錯誤。本機 dev server 以 1440、820、390（行動裝置模擬）寬度截圖：標題不斷行、無水平捲動。正式站未驗證；首頁 LCP 改為新裁切的照片，未量測。
- 正式站（PR #247 合併為 `9fb44d3`，Vercel 部署成功後，同日檢查 lucissicare.com）：首頁 HTML 預載 `/images/lucissi-v5/home-welcome-split.webp`，圖片回應 200、webp、39 KB；無頭 Chrome 以 1440 與 390（行動裝置模擬）寬度截圖，主視覺與免運區塊版型正確、無水平捲動。正式站設定已開啟超商取貨，所以主視覺底線連結顯示「台灣宅配・超商取貨，單筆滿 NT$1,500 免運」，免運區塊顯示「宅配與超商取貨皆適用」。首頁 LCP 仍未量測。
- 正式站發現：1440 寬度主視覺說明最後的「天。」單獨一行。後續 PR 把說明拆成「LUCISSI 的日常照護系列：」「私密保養、舒適內搭，」「與生理期的每一天。」三段，各段不拆開，只在「：」「，」後換行；本機 1440、820、390 截圖都是兩行、詞語不被拆開。
- 色塊改色（同日店主說「這個 banner 顏色需要完全融合到網頁，不要看起來很突兀」）：主視覺色塊由酒紅 `bg-brand` 改為頁面底色 `bg-ivory`（照片右緣取樣約 #f9f9f6，與 #f7f6f3 幾乎相同，桌機照片與色塊接成一片）；免運區塊色塊改為 `bg-blush`（#ece8e2，與桌機頁首同色）。標題改酒紅 `text-brand`、英文小標改 `text-mauve`（金色在淺底對比不足；mauve 在 ivory 約 3.6:1，屬大字）、說明改 `text-gray-500`、按鈕改白底細框、底線連結改酒紅。頂部公告列與手機底部搜尋鈕仍是酒紅，未改。本機 1440、820、390 截圖確認。PR #248 合併為 `ffa7a59`、Vercel 部署成功後，正式站 1440、390 截圖確認新配色與兩行說明已生效、無水平捲動。
- 兩區分開（同日店主問「為什麼看起來兩個 banner 黏在一起」：兩區都滿版、中間沒有留白，桌機兩張照片都在左邊上下相接，改色後兩個淺色塊也只差一點色差）：免運區塊改放在頁面寬度內（`max-w-7xl px-6`，與下方 PillarSection 對齊），上下留白（手機 40px、桌機 64px），桌機高度改 `min(60vh,480px)`；桌機與平板照片改到右邊（`md:order-last`），與主視覺左右相反；手機仍是照片在上、色塊在下，左右各留 24px。主視覺未改。本機 1440、820、390 截圖確認；PR #250 合併為 `9ff829f` 後正式站同樣確認。
- 未處理：手機主視覺標題「貼近身體的日常照護」與下一區（PillarSection）標題「貼近身體的，日常照護」幾乎重複；頂部公告列「全館滿」與新區塊「單筆滿」用語不一致。

## 內褲「純棉」改「棉質」、860／861 改中腰（2026-12-04，店主確認清單後說「好，寫入」）

- 原因：供應商成分資料主布棉約 95～96.6%（非 100%），「純棉」標示過度；雲朵主布棉 46.7%、底襠嫘縈；3 件沒有成分資料；F-HWP-860、861 實為中腰。店主選「改成棉質」與「改成中腰」。
- Shopify（已寫入並回讀）：11 件商品用 Admin API（`productUpdate`、`metafieldsSet`）寫入，寫入前回讀現值與清單一致（差異 0），寫入後 Admin 回讀與清單一致（差異 0）。寫入前後值見 `docs/shopify/cotton-waist-2026-12-04.json`。
  - 主布含棉 95% 以上、底襠 100% 棉（品名「純棉」→「棉質」，「純棉雙層底襠」保留）：螺紋低腰棉質比基尼褲、法式蕾絲滾邊棉質三角褲、棉質高腰舒適內褲（副標「棉質無縫」）、棉質高腰防漏生理褲、蕾絲邊中腰棉質三角褲（860）。
  - 雲朵棉混紡中腰三角褲：底襠說法改「雙層底襠」，標籤「棉混紡內褲」。
  - 無成分資料、移除棉字樣：側邊細帶三角褲、雙細帶高衩三角褲、舒適透氣內褲。
  - 中腰蕾絲無痕內褲（861）；860、861 的副標、特點、情境卡、描述、SEO、標籤都改中腰，移除「腹部包覆」；861 圖片 alt「高腰無痕收腹內褲」改「中腰蕾絲無痕內褲」。
  - 冰絲無痕中腰三角褲移除標籤「純棉檔」（底襠嫘縈）。
  - handle 未改（網址用數字 ID），860 與冰絲的 handle 仍含「高腰」「純棉檔」字樣。
  - Storefront 回讀（`products-snapshot.json` 重新產生）：新標題、副標、標籤已生效。
- 程式（本 PR）：舒適內搭子分類「純棉內褲」改「棉質內褲」（比對品名含「棉質」或「棉混紡」、排除生理褲，目前 5 件）；舊分類網址 `純棉內褲`、`舒適純棉內褲` 導到舒適內搭並預選棉質內褲；分類頁 SEO 標題改「女生內褲｜無痕內褲、棉質內褲、安全褲」，分類描述、首頁輪播、首頁分類卡、網站描述、全部商品頁描述的「純棉」改「棉質」；搜尋與相關商品關鍵字同步。
- 取捨：分類頁標題拿掉「純棉內褲」搜尋字，曝光可能略減，換取標示正確。
- 驗證（本機）：Vitest 939 項通過（care-pillars 加棉質子分類與舊網址測試）；typecheck 改動檔案沒有新錯誤。正式站、Merchant Center 新名稱待合併部署後確認。
- 正式站已確認（2026-12-04，#246 合併部署後，GPTBot UA）：舒適內搭分類頁標題「女生內褲｜無痕內褲、棉質內褲、安全褲」、描述「無痕、棉質…」，商品清單為新名稱，「收腹」0 處；剩下的「純棉」只在 LUCISSI Talk 文章〈純棉內褲和冰絲內褲哪個好？〉的標題與摘要。860、861 商品頁標題為新名稱；首頁 meta description 為「棉質內褲」。`/merchant-feed.xml` 27 項，11 件為新名稱，商品名稱除「純棉雙層底襠」外沒有「純棉」。Merchant Center 下次擷取後才會換名稱，未確認。
- 商品圖片替代文字（店主說「好，改圖片」）：#246 部署後商品頁 `og:image:alt` 仍是舊名稱（來自 Shopify 商品圖片 alt），另行確認後以 `fileUpdate` 改 109 張：舊品名換新品名、860／861「高腰版型／高腰剪裁」改中腰、供應商檔名式 alt（例如「高腰無痕收腹內褲 - 主圖_01_164636.jpg」）改「新品名｜商品圖」（含冰絲 2 張）。寫入前現值與計畫差異 0、寫入後回讀差異 0；前後值見 `docs/shopify/cotton-waist-image-alts-2026-12-04.json`。正式站 861、860、雲朵、舒適透氣內褲的 `og:image:alt` 已是新名稱，頁面沒有「收腹」；860 頁面的「純棉」都是「純棉雙層底襠」，861 頁面的「高腰」只在相關商品「棉質高腰防漏生理褲」。
- Merchant Center 重新擷取（2026-12-05，店主說「好，重新擷取」）：資料來源上次自動擷取是 12/4 00:00 PST（台灣 12/4 16:00），早於改名，列表仍是舊名稱。按「Update」後最後更新變成 12/4 12:01 PST（台灣 12/5 04:01）、27 項；約兩分鐘後商品列表 10 件改名商品都是新名稱（例如「中腰蕾絲無痕內褲 蕾絲邊 雙層底襠」「雲朵棉混紡中腰三角褲 雙層底襠 蝴蝶結腰頭」）。27 件仍全部審查中（核准 0、受限 0、未核准 0）。Search Console 商家資訊同日：無效 0、有效 13，兩項警告驗證仍為「Started」。
- Merchant Center 帳戶設定（2026-12-05，店主說「好，設定」；在 Merchant Center 實際設定，**不是程式設定**）：
  - 自動改善圖片：總覽建議按「Turn on now」開啟；「自動化」頁顯示 Image improvements 已啟用（Google 移除會擋住商品顯示的促銷疊字，套用需要時間）。價格、庫存、商品狀況更新沿用主帳戶設定（已啟用）；「運費自動更新」未開啟。
  - 客服聯絡方式：網址 `https://lucissicare.com/customer-service`、Email `service@lucissi.com`（原本為系統預填）、偏好聯絡方式 Email；未填電話、未勾即時客服與聊天機器人。重新開啟表單確認已儲存。總覽的「Build trust with your customer service」卡片當下仍顯示。
  - 同日其他：27 件仍審查中；資料來源提示「Google 在線上商店找到其他商品」未下載清單，網站地圖、Shopify 與商品資料都是 27 件，未確認 Google 多找到的是什麼；Google 顧客評論、Google Pay 未設定。

## Search Console 驗證修正與 Merchant Center 現況（2026-12-04，店主說「協助我處理」）

- Search Console「商家資訊」（店主 Chrome，最後更新 12/3）：無效 0、有效 13。兩項警告都按了「驗證修正」，狀態為「Validation started」（04/12/2026）：缺少 `hasMerchantReturnPolicy` 4 項（PR #242 已改）、缺少 `deliveryTime` 3 項（現行頁面已有）。結果要等 Google 重新檢索，未確認。
- Merchant Center（company@lucissi.com，LUCISSI CARE `5923769575`）：商品 27 項全部「審查中」，核准 0、受限 0、未核准 0；「需要處理」沒有商品問題；帳戶問題只有「沒有已連結的 Google Ads 帳戶」（只影響廣告）。商店品質尚無資料。
- 資料來源「PRODUCTS SOURCE 2」（`/merchant-feed.xml`）上次自動擷取是 12/3 11:31 PST（台灣 12/4 03:31），早於 PR #235 的新商品名稱與說明，所以 Merchant Center 列表仍是舊名稱。已按「Update」立即擷取，最後更新變成 12/3 23:54 PST（台灣 12/4 15:54）、27 項；正式站資料已是新名稱（例如「雲朵純棉中腰三角褲 純棉雙層底襠 蝴蝶結腰頭」）。幾分鐘後回讀 Merchant Center 列表，商品名稱已是新版（例如「Saengak 益生菌私密養膚濕巾 韓國製造 弱酸性 pH 5.5 可沖散濕巾」、「冰絲無痕平口安全褲 裙裝內搭」），最後更新 Dec 3, 2026 11:54:14 PM（PST），仍全部審查中。
- 未處理：資料來源頁提示「Google 在線上商店找到其他商品」，提供下載清單，未下載；首頁建議（自動改善圖片、客服資訊驗證、Google 顧客評論、Google Pay）未設定。
- 操作備註：company@lucissi.com 登入在店主另一個 Chrome 設定檔（Merchant Center 網址帶 `authuser=4`），charlie.liu6989@gmail.com 那個設定檔沒有這個 Merchant Center 的權限。

## 分類頁一律列相關文章（2026-12-04，店主說「好，做分類頁」）

- 原因：同日健檢，三個照護分類頁的伺服器 HTML 只有標題、一句介紹與商品名稱（舒適內搭約 260 字）；分類頁原本只在商品少於 4 件時才顯示 LUCISSI Talk 文章，三頁都沒有顯示。
- 程式（本 PR）：
  - 分類頁（`src/pages/search/page.tsx`）商品之後一律顯示 3 篇相關文章；有商品時的引言改為「挑選之前，先從這幾篇文章認識怎麼選、怎麼照顧。」（原本是「選品陸續增加中」）。
  - 文章改為每個分類指定（`CARE_PILLARS[].articleHandles`）：私密保養＝清潔產品怎麼挑、越洗越不舒服、除毛；舒適內搭＝純棉與冰絲、無痕內褲缺點、安全褲；生理期照護＝生理褲、生理期清潔、清潔產品怎麼挑。原本依標籤挑選，舒適內搭會選到前 12 篇以外拿不到的文章。挑選與文字放在 `src/domain/pillarArticles.ts`，頁面與 middleware 共用。
  - 頁面讀文章改取 50 篇且不取本文（`getShopifyArticles(50, { withContent: false })`）；目前 14 篇，除毛與生理期清潔排在第 13、14 篇。
  - 爬蟲備援（`middleware.ts`）：分類頁加同樣的標題、引言、3 篇文章（標題連到文章、附摘要）與「閱讀更多 LUCISSI Talk」；商品清單讀不到時不列（頁面那時也不顯示文章）。
- 判斷：沿用已上線文章的標題與摘要，沒有新文案或功效宣稱。商品頁 meta description（30～60 個中文字）不影響排名、只影響點擊率，健檢時說「對排名吃虧」不正確，不改。
- 驗證（本機）：`tests/middleware.test.ts` 加分類頁文章測試（指定順序、未公開文章不列、文章讀取失敗用站內精選、商品讀取失敗不列、全部商品頁不列），`src/domain/pillarArticles.test.ts` 4 項；Vitest 939 項、build 通過，typecheck 改動檔案沒有新錯誤。本機 dev server 三個分類頁都顯示指定的 3 篇文章，無 console 錯誤。
- 正式站已確認（2026-12-04，#244 合併部署後）：GPTBot UA 抓三個分類頁，商品清單前都有「更多○○的日常」與指定的 3 篇文章（含連結與摘要），伺服器 HTML 文字約 470～600 字（舒適內搭原本 260 字）；店主 Chrome 開生理期照護頁，5 件商品下方顯示生理褲、生理期清潔、清潔產品怎麼挑三篇。

## 爬蟲備援的使用／洗滌說明加標題（2026-12-04，店主說「好，修」）

- 原因：#242 部署後以 GPTBot 抓正式站，規格清單後面直接接使用或洗滌說明，中間沒有標題，爬蟲會把「使用前先洗淨雙手」這類步驟讀成規格。
- 程式（本 PR）：`src/domain/productSpecs.ts` 新增 `careInstructionsTitle`（服飾「洗滌與保養說明 (Care Instructions)」，其他「使用方式與保存注意事項 (Usage & Storage)」），商品頁與 `productFallbackBlocks` 共用；有說明時才加標題。
- 驗證（本機）：`tests/middleware.test.ts` 更新順序測試並加服飾案例；Vitest、build 通過。
- 正式站已確認（2026-12-04，#243 合併部署後，GPTBot UA）：MEDION 凝膠與內衣洗衣袋在規格卡之後有「使用方式與保存注意事項 (Usage & Storage)」，純棉高腰內褲在「基本商品資訊」之後有「洗滌與保養說明 (Care Instructions)」。
- #242 正式站已確認（2026-12-04，GPTBot／Googlebot UA）：純棉高腰內褲有材質（未填產地故無製造國別），MEDION 凝膠有完整規格卡與成分，內衣洗衣袋有通用規格卡；凝膠的 `hasMerchantReturnPolicy` 帶 `itemCondition: NewCondition`，內褲與洗衣袋為一般 7 日政策。

## AI 爬蟲規格與密封護理品退貨結構化資料（2026-12-04，店主說「好，一起修」）

- 來源：同日 SEO／GEO／Merchant 健檢。AI 爬蟲（GPTBot 等）讀到的商品頁 HTML 沒有 `care_specs`：服飾缺材質、製造國別，保養品缺規格卡（容量、成分）。Search Console 商家資訊有 4 項「缺少 hasMerchantReturnPolicy」，是程式刻意對密封護理品不標退貨政策。
- 程式（本 PR）：
  - 新增 `src/domain/productSpecs.ts`，把 `ShopifyDescriptionViewer` 判斷服飾、配件與規格卡欄位的邏輯搬出來共用；商品頁畫面不變。
  - 伺服器商品查詢加取 `custom.care_specs`，`productFallbackBlocks` 在使用情境之後輸出商品頁同樣的規格區塊（標題與欄位同頁面，只列實際填寫的值）。
  - 結構化資料：密封護理品改標同一份 7 日免運費退貨政策，加 `itemCondition: NewCondition`。店主 11/07 決定是「拆除衛生密封後不適用 7 日解除權」，未拆封仍可退，所以不標「不接受退貨」。
- 驗證（本機）：`tests/middleware.test.ts` 加規格備援測試（服飾、保養品、配件、未填）並改退貨政策測試；Vitest 934 項、build 通過。正式站已確認（見上一節）；Search Console 警告要等 Google 重新檢索，可在「商家資訊」按驗證修正。
- 健檢其他結果（未改）：sitemap 55 個網址正常；2 篇 404 文章（`how-to-choose-seamless-underwear`、`how-we-review-products-and-content`）是 Shopify 讀取失敗時才用的站內備用文章，現行頁面已不連結；4 個商品頁「Google 選了別的標準網址」是收錄報表的舊資料：12/3 網址檢查這 4 頁都已收錄、Google 選的標準網址是自己（見下方「數據回查與 Merchant Center 現況」），健檢當下網址檢查沒打開才誤列為原因未確認；Merchant Center 後台未查（Chrome 未登入 company@lucissi.com）。

## 組合包劃線價改標「單買合計」（2026-12-04，店主說「好，改標」）

- 原因：組合包劃線價是組合內單品售價加總（109／129、650／734、769／883），組合從沒以這個價格販售，標「原價」加刪除線不準確。
- 程式（本 PR）：`src/domain/solutionSection.ts` 新增 `compareAtPriceLabel`（沿用 `isBundleProduct` 判斷）：組合包顯示「單買合計 NT$…」、不加刪除線；單品維持刪除線（商品頁主價格區仍標「原價」）。套用到商品頁主價格區與相關商品、商品卡、首頁組合區、文章側欄、購物車共 6 處。「現省」與折扣百分比不變。開發用的 `/product-preview` 未改。
- 驗證（本機）：`src/domain/solutionSection.test.ts` 加 2 項；typecheck、Vitest 933 項通過。本機 dev server：全效組商品頁顯示「單買合計 NT$883」無刪除線，首頁三個組合、購物車（養膚組「單買合計 NT$129」）同樣；無新錯誤（`/api/shopify/discounts` 500 為本機原有）。正式站（#240、#241 合併部署後）已確認：全效組商品頁顯示「單買合計」、無刪除線；單品仍為刪除線。

## 單品劃線價移除（2026-12-04，店主說「好，拿掉」）

- 商品內容盤點第 4 項（原價依據）。13 件單品有劃線價（例如運動內衣 199／399、波浪邊三角褲 38／76、舒緩凝膠 89／109），找不到曾以劃線價實際販售的紀錄：本站 2026-11 上線即以折扣價販售；LUCISSI 母站同 SKU 多數標相同劃線價但也以折扣價販售，母站 22 筆訂單不含這些 SKU；本機 Shopee 資料（stock-forecast）只有數量沒有價格，NAS 資料庫密碼被拒。公平會一般要求「原價」為該店近期實際售價，無法佐證就有不實價格標示風險（一般規則判讀，非法律意見）。
- Shopify：清除 15 件商品、177 個規格的 `compareAtPrice`（13 件單品，另加雲朵、側邊細帶兩件等於售價、前台本來不顯示的劃線價）；售價不變。寫入前的售價與劃線價全部記在 `docs/shopify/compare-at-removed-2026-12-04.json`，可據此還原。方法同組合包（專案 Shopify App client credentials，`productVariantsBulkUpdate`），無錯誤。
- 保留：3 個組合包劃線價（109／129、650／734、769／883＝單品售價加總，描述已說明）。
- 回讀：Storefront API 只剩 3 個組合包有劃線價；正式站運動內衣頁只顯示 NT$199、無劃線與「現省」；全效組仍顯示「原價 NT$883」與「現省」；首頁劃線價只剩 3 個組合。
- 影響：`src/domain/algorithms.ts` 推薦分數有折扣加分（最多 30 分），現在只有組合包得分，推薦排序可能小幅改變（未驗證實際排序）。
- 未處理：組合包劃線價前台標示為「原價」，但組合從沒以 883 等價格販售，標示改為「單買合計」較準確（要改程式）。母站與本站同商品售價不同（例如冰絲無痕中腰三角褲母站 27、本站 54），未處理。

## 組合包與收納包內容補齊（2026-12-04，店主說「請繼續第 3 項」、「好，寫入」）

- 商品內容盤點第 3 項。3 個組合包描述只有約 150 字、沒有規格與使用方式；絨面收納包沒有產品特點與規格。
- 寫入 Shopify（全部內容與寫入前後值：`docs/shopify/bundles-pouch-2026-12-04.json`）：
  - 3 個組合（益生菌舒緩養膚組、潔淨調理舒緩組、全效微生態修護組）：描述改為搭配說明、組合內容、「劃線價為組合內各單品售價的加總」、使用順序與注意事項（440～540 字）；新增 `care_specs`（組合內容、各單品質地、部位、產地韓國、各單品全成分）與 `care_instructions`。文字只取自三個單品頁已填的欄位，不加功效宣稱；描述不寫金額。
  - 劃線價核對：109／129、650／734、769／883，劃線價都等於單品售價加總（慕斯 645、凝膠 89、濕巾 20）。
  - 絨面收納包：新增 `highlights` 4 項與 `care_specs`（尺寸、絨面布料與拉鍊、用途）；描述不改。布料纖維與產地沒有資料，不寫。
  - 修正 4 張組合圖片替代文字誤寫為「全效微生態修護組」。
- 方法：Shopify MCP 需重新登入，改用專案 Shopify App client credentials 呼叫 Admin API；寫入前備份（本機暫存），新欄位原本都不存在。
- 回讀：Storefront API 全部與寫入值相同；正式站 3 個組合頁與收納包頁顯示新內容與規格卡；`/merchant-feed.xml` 全效組說明 1,163 字。
- 未做：組合描述沒有連到單品頁（描述區的連結目前沒有樣式，看起來和一般文字一樣，要另改程式）。

## 內著材質與產地補上 11 件（2026-12-04，店主說「請繼續 若是需要產地材質 可以透過 NAS 1688 API」、「好，寫入 11 件」）

- 取代 2026-11-19「內著材質與產地維持現狀」的決定。
- 來源：NAS File Station 供應商資料夾（1688 商品頁切圖、尺碼表、吊牌、洗標照片），唯讀。1688 API（OneBound）本機沒有金鑰、未使用；NAS MySQL `Shopee` 用 stock-forecast `.env` 的密碼被拒（1045），未使用。逐件來源與原文引述在本機暫存，未進 repo。我親自核對 3 張原圖（雲朵吊牌、生理褲尺碼表、網紗尺碼表），內容相符。
- Shopify（`custom.care_specs`，JSON）：11 件寫入 `texture`（材質，台灣慣用纖維名稱：棉、嫘縈、彈性纖維、尼龍、蠶絲），雲朵純棉中腰三角褲另寫 `origin`「中國」（吊牌 Made in China）。寫入前 11 件都沒有 `care_specs`（備份確認），所以只新增、沒有覆蓋。Shopify MCP 需重新登入，改用專案 Shopify App 的 client credentials（`write_products`）呼叫 Admin API `metafieldsSet`，無錯誤。
- 回讀：公開 Storefront API 11 件 `texture` 與寫入值完全相同；正式站 `/merchant-feed.xml` 27 筆中 17 筆有「質地／材質」（原本 6 筆保養品），雲朵說明含「產地：中國」。正式商品頁「製造國別」已顯示「中國」。
- 程式（本 PR）：服飾商品頁不顯示規格卡，所以 `texture` 原本不會出現。`ShopifyDescriptionViewer` 在服飾的「基本商品資訊」加「材質 (Material)」一列，只在有 `texture` 時顯示。`tests/shopify-description-viewer.test.tsx` 加 1 項、原有服飾測試加 1 個斷言；typecheck 與該測試檔通過。本機 dev server 雲朵頁桌機與手機寬度都正常換行，無新錯誤（`/api/shopify/discounts` 500 是本機原有）。程式在 PR #237，合併前 CI 與 Codex 審查通過、無發現。
- 正式站驗證（同日，PR #237 合併部署後）：`https://lucissicare.com/product/<id>` 的「基本商品資訊」：雲朵純棉中腰三角褲顯示材質與「製造國別：中國」；網紗冰絲中腰三角褲、純棉高腰防漏生理褲顯示材質，製造國別仍為「請見商品包裝標示」。只抽查這 3 件，其餘 8 件的資料已由 Storefront API 回讀確認，頁面未逐一開啟。
- 未補（供應商資料沒有材質）：側邊細帶純棉三角褲、雙細帶高衩純棉三角褲、舒適純棉透氣內褲、冰絲無痕平口安全褲、乾爽透氣運動內衣。其餘 10 件沒有產地文件，商品頁仍顯示「請見商品包裝標示」。
- 待店主決定（未處理）：
  - 「純棉」字樣：雲朵主布只有棉 46.7%，副標「純棉雙層底襠」實際是嫘縈 100%；其他「純棉」商品是棉 95～96.6% 加彈性纖維。網紗冰絲中腰三角褲只有底襠是棉。
  - 供應商寫中腰，網站寫高腰：蕾絲邊高腰純棉三角褲（F-HWP-860）、高腰蕾絲無痕內褲（F-HWP-861）。
  - LUCISSI 母站把冰絲無痕波浪邊三角褲標為丁字褲，供應商圖是三角褲。
  - 供應商頁有抗菌／抑菌、HPV、石墨烯等宣稱，網站沒有也不應引用。

## Merchant Center 商品名稱與說明加長（2026-12-04，店主說「好，改第 2 項」）

- 原因：商品內容盤點發現 `/merchant-feed.xml` 的名稱只有商品名稱、說明只有 Shopify 商品說明（55～123 字），網站上已有的副標、產品特點、規格與成分都沒進 Google 購物。
- 程式（本 PR）：`fetchFeedProducts` 多取 `subtitle`、`highlights`、`care_instructions`、`care_specs` 四個 metafield（`api/_lib/document-head.ts` 的 `careSpecFields` 解析規格）；`api/_lib/merchant-feed.ts` 的 `feedTitle`、`feedDescription` 組合，規則見 PROJECT_MEMORY。不新增文案、不改 Shopify 資料。
- 驗證（本機）：`tests/merchant-feed.test.ts` 加 4 項；typecheck、Vitest 930 項、build 通過。用正式 Storefront 資料在本機產生商品資料：27 筆都在，名稱 14～53 字（上限 150），說明 176～658 字（原本 55～123 字，上限 5000）。
- 正式站驗證（同日，PR #235 合併、部署後約 1 分鐘）：`https://lucissicare.com/merchant-feed.xml` 27 筆，第一筆名稱「雲朵純棉中腰三角褲 純棉雙層底襠 蝴蝶結腰頭」，說明 176～662 字（XML 跳脫字元如 `&amp;` 比本機多幾字，內容相同）。合併前 CI 與 Codex 審查通過、無發現。
- 未完成：Merchant Center 依排程重新抓取（未確認時間），之後要看商品是否仍無問題、是否出現「名稱與到達網頁不符」之類警告。16 件服飾仍沒有材質與產地（盤點第 1 項，等店主提供），所以服飾說明沒有規格段落。（同日稍後補上 11 件材質，見「內著材質與產地補上 11 件」。）

## 購買流程事件回查（2026-12-04，店主說「到 GA4 或 PostHog 查加入購物車、結帳這些購買流程事件」）

- 範圍：事件 2026-12-01 上線，資料到 12/4。PostHog 專案 774518 以 `$host = lucissicare.com` 篩選（SQL 查詢）；GA4 資源「LUCISSI CARE 網站」565124221（注意 563238706 是母站「LUCISSI 網站」，不要看錯）；Supabase `shopify_checkout_links`。
- PostHog（12/1 起）：`view_item` 4 次／3 位訪客，`add_to_cart` 2 次／1 位，`begin_checkout` 0，`sign_up` 1（Google 登入，從 lucissi.com 來），`login` 0。11/28–12/3 每日瀏覽 5～32 次、1～8 位訪客；12/3 08:36（UTC）之後本站沒有新事件（母站同專案仍有）。
- GA4（11/27–12/4，已排除內部流量）：20 位使用者、page_view 114；`view_item` 2、`add_to_cart` 2（1 人）、`sign_up` 1、`begin_checkout` 0；營收 0。GA4 的 `view_item` 比 PostHog 少 2 筆（可能被擋或資料延遲，未查）。
- Supabase：11/20 起 `shopify_checkout_links` 0 筆，與沒有 `begin_checkout` 相符。
- 唯一加入購物車的訪客（12/3 16:15 台北時間，桌機，GeoIP 馬來西亞）：從 `/order-status` 進站 → 全部商品 → 益生菌私密養膚濕巾 → 選單片包裝加入購物車（共 2 次，小計 NT$40）→ 點「訪客結帳」→ 選超商取貨、7-11（運費 NT$69）→ 搜尋並選好門市 → 停在訪客結帳的 Email 欄位約 18 分鐘，沒有填 Email、沒按「以訪客身分前往結帳」就離開。PostHog 錄影確認畫面正常、沒有錯誤訊息。可能原因（推測）：運費高於商品金額（滿 NT$1,500 免運）、還要填 Email 與安全驗證才到 Shopify 結帳頁。
- 結論：樣本只有 1 位加入購物車，無法算轉換率，也看不出程式錯誤。事件送達 GA4 與 PostHog 都正常（`begin_checkout` 仍沒有真實資料可驗證）。
- GA4 重要事件（同日，店主同意兩項建議）：「LUCISSI CARE 網站」已把 `add_to_cart`、`sign_up` 標為重要事件（管理 → 事件 → 星號）。`begin_checkout` GA4 還沒收到過，無法先標記，第一次出現後要回來補標（未完成）。
- 新增事件（程式，本 PR）：`src/lib/funnelEvents.ts` 加 `trackAddShippingInfo`（GA4 建議事件 `add_shipping_info`，帶 `shipping_tier`、`delivery_method`、金額與商品）與 `trackGuestCheckoutStart`（自訂事件 `guest_checkout_start`），同樣送 GA4 與 PostHog。`CartSidebar` 在點「宅配到府／超商取貨」、選宅配方式、選好超商門市時送 `add_shipping_info`（`home:standard`、`home:sf-home`、`pickup`＝剛選超商還沒選門市、`pickup:<超商>`；同一選擇重複點不重送；不送門市名稱或地址），按「訪客結帳」時送 `guest_checkout_start`；`begin_checkout` 改用同一個商品清單函式。
- 驗證（本機）：`tests/funnelEvents.test.ts` 加 2 項；typecheck、Vitest 926 項、build 通過。本機 dev server 購物車切換宅配方式正常、無新錯誤（`/api/shopify/discounts` 500 是本機沒有 API，原本就有）。本機沒開超商取貨與訪客結帳，且分析工具只在正式網域載入，所以事件實際送達要上線後在正式站確認（未驗證）。

## 異味文章改寫（2026-12-04，店主說「好」改寫、說「確認」上線）

- 原因：Search Console 2026-11-05～12-01，`/blog/intimate-odor-without-shame` 曝光 51、排名 37.4、0 點擊；查詢「私密部位異味」排名 96.6、「私密處有味道」41.5。SEO 標題 11/20 已含「私密處異味」，但內文只出現一次「異味」，沒有回答原因與就醫時機。
- 草稿：`docs/shopify/articles/2026-12-04-intimate-odor-without-shame-revision.html`。改文章標題、SEO 標題與說明、摘要；內文保留原有語氣與段落，新增「私密處異味常見的原因」（細菌性陰道炎、滴蟲、念珠菌通常無味）、「這些情況，建議看婦產科」、看診前 3 天不用陰道用藥，並連到白帶、私密處癢、清潔三篇文章。網址與封面圖不變。不寫藥名、用藥建議或商品。
- 來源（2026-12-04 以原文核對）：NHS〈Vaginal discharge〉（2024-02-15 審閱）、NHS〈Bacterial vaginosis〉（2026-06-19 審閱）、ACOG FAQ028〈Vaginitis〉（2025-12 更新）、OWH〈Douching〉（2025-02-27 更新）。Cleveland Clinic〈vaginal odor〉與 NHS〈trichomonas infection〉原網址 404，未引用。
- **已上線（2026-12-04，店主說「確認」）**：Shopify MCP 需重新登入，改在 Shopify 後台更新既有文章 635246149699 的標題、內文 HTML、摘要、SEO 標題與 Meta 描述並儲存；網址 `intimate-odor-without-shame`、封面圖、標籤不變。
- 回讀：Storefront API 的標題、摘要、SEO 標題、SEO 說明與草稿完全相同；內文只多了 Shopify 自動在 `<li>` 內加的換行，文字相同。正式站以 Googlebot UA 抓 `/blog/intimate-odor-without-shame`：`<title>` 為「私密部位異味是什麼原因？魚腥味、分泌物變化與就醫時機｜LUCISSI CARE」，H1、meta description、6 個小標與查核來源都是新版，canonical 不變。
- Search Console 網址檢查：「網址已在 Google 上」，已按「要求建立索引」，回覆「已加入優先檢索佇列」。排名與點擊變化要等 Google 重新檢索後 1～3 週再回查（未確認）。

## 數據回查與 Merchant Center 現況（2026-12-04，店主問「這幾天數據、優化點、開始 Google Merchant 了嗎」）

- Vercel Analytics（正式站，11/27–12/3）：桌機 107、手機 23 次瀏覽；12/3 4 人 8 次。最近兩天來源：直接進站 5 人、`gh2xgs-zf.myshopify.com` 1 人、lucissi.com 1 人，沒有 google.com。瀏覽頁含 `/login`、`/welcome`、`/profile`、`/order-status`，與 12/3（台北）那位新會員時間相符。Vercel 7 天 0 個伺服器錯誤。
- Supabase：近 7 天 0 訂單、0 結帳連結（最後都是 11/9），1 位新會員（12/3 台北），評論、問答 0。Shopify 後台（店主 Chrome）：最後一筆訂單 #1019（11/9，已作廢測試單）；未完成結帳最後一筆 11/9。Shopify 連接器要重新登入（/mcp）。
- Search Console（成效資料仍到 12/1）：近 7 天點擊 2、曝光 143、CTR 1.4%、平均排名 16.6。收錄報表已更新：已收錄 43、未收錄 19。12/1 要求建立索引的 9 個商品頁都在 12/1 被檢索但沒收錄：已檢索未建立索引 5（`7811931373635`、`7811151855683`、`7811020030019`、`15432470888515`、`7829163966531`），重複網頁／Google 選了不同標準網址 4（`7811216998467`、`7811152674883`、`7811021570115`、`7811049881667`）。都早於 PR #228（12/3 上線，商品頁伺服器 HTML 加商品詳情文字）。
- 網址檢查（同日，店主說「先要求建立索引」，店主 Chrome）：這 9 頁全部是「網址已在 Google／已建立索引」，Google 選擇的標準網址都是自己；收錄報表落後於網址檢查（12/3 記的「8 個已在 Google」是對的）。洗衣袋 `7811152674883` 12/3 17:03 重新檢索（PR #228 之後），已從「重複網頁」改為已收錄、標準網址為自己；參照網頁出現 `7811216998467`（同分類商品連結有被讀到）。最後檢索：`7811151855683` 12/3、`7811049881667` 12/2，其餘 12/1。
- 要求建立索引：`7811931373635`、`7811151855683`、`7811020030019`、`15432470888515`、`7829163966531` 都回覆「已將網址加入優先檢索佇列」。第 6 個 `7811216998467` 回「已超過配額」（當天第 6 次就到上限），`7811021570115`、`7811049881667` 沒送。目的是讓 Google 抓到有商品詳情的新版頁面。
- Search Console 商家資訊（Merchant listings）：有效 12、無效 0；警告「缺少 hasMerchantReturnPolicy」4 項（密封護理品刻意不標，`src/lib/structuredData.ts` `buildOffers`）、「缺少 deliveryTime」3 項（程式 11/23 `b4cf421` 已補，推測是舊檢索）。
- Merchant Center：尚未開始。店主 Chrome 的 Google 帳號只有一個 Merchant Center 帳號「shopee.tw」（5354500679，設定 0/6，與本站無關，未改動）。Shopify 沒有安裝 Google & YouTube 管道；`lucissicare.com/products/<handle>` 回 404（本站商品頁是 `/product/<id>`），所以那個 app 產生的商品網址不能直接用在本站。（2027-01-01 更正：原本寫「Shopify 線上商店有密碼保護」；當日 Admin `onlineStore.passwordProtection.enabled=false`，myshopify 首頁可公開瀏覽，店主決定刻意開放、不上鎖，見檔首同日紀錄。）
- Merchant Center 開戶（同日，店主說「開始建立」，指定用 `company@lucissi.com`）：該帳號已有母站 Merchant Center「Lucissi」（5922250660；lucissi.com 已驗證並聲明所有權；536 個商品已核准；近 28 天 34 次點擊）。一個 Google 帳號只能建立一個 Merchant Center，lucissicare.com 是另一個網域，不能放進 Lucissi。店主選擇官方做法「轉為進階帳戶」，再開 LUCISSI CARE 子帳戶。已送出申請：業務類型「商家」、業務範圍「多個品牌」，勾選確認後送出；頁面顯示「目前正在審核，申請審查完畢後，你會收到電子郵件通知」。轉換無法復原；依 Google 說明，核准後會產生新的多客戶帳戶，原 Lucissi 帳戶成為其子帳戶。
- 核准後（同日，店主說「核准了」）：Lucissi 帳戶設定顯示「你的進階帳戶設定已完成」；進階帳戶 ID `5924311793`，底下子帳戶 Lucissi `5922250660` 仍是 536 個商品已核准、近 28 天 34 次點擊。新增子帳戶 **Lucissi Care `5923769575`**，網站 `https://lucissicare.com`，未勾成人內容。商家名稱用「Lucissi Care」：「LUCISSI CARE」被 Google 拒絕（大寫字母過多），比照母站「Lucissi」。設定流程填公司登記地址（長興街1段14號、汐止區、新北市、221；國家欄位顯示「—」，不能在此修改）。網站驗證選「寄驗證碼到商家電子郵件」，已寄到 service@lucissi.com（效期 24 小時），等店主輸入。設定流程預覽已出現本站商品（MEDION 凝膠 $99、Saengak 噴霧 $689），Google 已讀到網站商品資料。
- 核准後待辦（原計畫）：在進階帳戶建立 LUCISSI CARE 子帳戶（名稱 LUCISSI CARE，網站 lucissicare.com，商家資料照網站公開資料：拜悠衣品有限公司、新北市汐止區長興街1段14號、service@lucissi.com，店主 2026-12-04 同意）；聲明 lucissicare.com 所有權（Search Console 網域資源在 charlie.liu6989 帳號，要把該帳號加為子帳戶使用者或在 Search Console 加 company@lucissi.com）；運費設定順豐宅配 NT$130、超商 NT$69、滿 NT$1,500 免運（`site_settings` 正式值），出貨 1 個工作天、運送 1–2 個工作天；退貨 7 天；商品來源先用網站自動擷取（Search Console 商家資訊有效 12 項）。
- 設定進度（同日，店主說「已經驗證了」）：Lucissi Care `5923769575` 總覽顯示「已完成 5 項工作 (共 6 項)」。已在 Merchant Center 實際設定，**不是程式設定**：
  - 網站：店主輸入 service@lucissi.com 收到的驗證碼，lucissicare.com 驗證完成。
  - 目標國家：台灣，語言中文。
  - 運費：台灣；截單 14:00（台北時間）；處理 0–1 天、運送 1–2 天，都是週一到週五；滿 NT$1,500 免運，未滿一律 NT$130（順豐宅配價）。超商 NT$69 和一般宅配 NT$146 沒有分別設定。
  - 退貨：政策網址 `https://lucissicare.com/return-policy`；接受退貨（不論是否瑕疵）、不接受換貨；限全新品、7 天；郵寄退回；退貨單「客戶自行送回」；不收重新進貨費；退款處理 15 天。Merchant Center 這個流程沒有「退貨運費」欄位，所以「本店負擔退貨運費」沒有填進去。已勾選「資訊與網站相符」並儲存；Google 表示審查最多 10 天，**審查結果尚未確認**。
  - 待完成第 6 項「新增產品」：選項有「用 AI 新增產品」（單次擷取，不會自動更新）、「連結至 Shopify」（不適用：那個 app 產生的商品網址 `/products/<handle>` 在本站回 404；原本另寫「線上商店有密碼保護」，2027-01-01 已更正為未設密碼、刻意開放）、「透過檔案新增產品」（可設網址自動更新）。尚未選擇，等店主決定。
- 商品來源（同日，店主說「Do both」：先用 AI 擷取，同時做商品資料網址）：
  - AI 擷取：已在 Merchant Center 執行，預覽找到 7 項 Saengak 商品；畫面曾出現「我們目前無法完成你的要求」紅色提示，但之後進入「設定完成」頁。幾分鐘後總覽顯示「產品總數 7、審查中 7」，已核准 0；**審查結果尚未確認**。網站其他 20 項商品（內著、收納包等）AI 擷取沒有抓到。
  - 商品資料網址 `/merchant-feed.xml`（PR #230）：單元測試 922 項與型別檢查通過；預覽部署 `saengak-web-d2ux-8zyap6i2s` 回 200、XML 可解析、27 項商品（含售完的「舒適純棉透氣內褲」標 out_of_stock），價格為商品頁預設規格（例：慕斯 645、濕巾 20、凝膠 89）。Codex 審查兩項（超過分頁上限時回傳截斷清單、篩選後沒有商品仍回 200）已修正並加測試（924 項通過）。
  - 正式站（同日，店主說「merge」）：PR #230 合併（`b0eb763`）。`https://lucissicare.com/merchant-feed.xml` GET 回 200、`application/xml`、27 項商品、`x-robots-tag: noindex`。HEAD 請求回 405（函式只定義 GET；Google 抓取用 GET，不影響）。
  - Merchant Center：新增主要資料來源「PRODUCTS SOURCE 2」（ID `10803302767`，檔案（網址）`https://lucissicare.com/merchant-feed.xml`，台灣、中文，免費產品資訊與購物廣告，每天上午 12:00 自動抓取）。手動「立即更新」後顯示「已更新的產品總數 27、已辨識所有屬性、未發現任何問題」；來源列表當下顯示 14 項（Google 仍在處理）。
  - AI 擷取來源已刪除（2026-12-04，店主說「好，刪除」）：刪除前總覽為 34 項（資料網址 27 + AI 擷取 7，Saengak 商品重複），全部審查中、已核准 0。刪除後資料來源只剩「PRODUCTS SOURCE 2」27 項。「需要處理」沒有商品問題；帳戶只有「沒有已連結的 Google Ads 帳戶」（只影響付費廣告）。**商品審查結果尚未確認。**
- 數據回查（2026-12-04，店主說「請看一下數據有沒有什麼需要改善的」）：Vercel 11/27–12/4 約 37 位訪客、159 次瀏覽（來源：無來源 31、google.com 5、lucissi.com 1），伺服器錯誤 0；Vercel 沒有自訂事件（加入購物車等送到 GA4／PostHog，這次未查）。Supabase 同期訂單 0、結帳連結 0、新會員 1（累計 27），評論與提問 0，最後一筆訂單 11/9。Search Console 近 28 天（資料到 12/1）曝光 227、點擊 2（MEDION 凝膠、Saengak 凝膠商品頁）；首頁曝光 69、排名 5.5、0 點擊，主要是「lucissi」查詢；`/blog/intimate-odor-without-shame` 曝光 51、排名 37.4，查詢「私密部位異味」排名 96.6。建議（未執行）：依「私密部位異味／私密處有味道」改寫該文標題與小標；母站 lucissi.com 加連結到本站。

## 數據回查與商品頁爬蟲內容補上商品詳情（2026-12-03，店主說「檢視目前數據」→「讀 Search Console」→「做 A」）

- 數據（2026-12-03）：
  - Vercel Analytics（正式站，11/24–12/3 台北時間；11/28 起才有資料）：31 位訪客、128 次瀏覽（桌機 23 人 106 次、手機 8 人 22 次）；12/2 1 人 12 次、12/3 2 人 6 次，都是桌機。來源：直接進站 27 人、google.com 5 人（首頁 2、〈生理期內褲指南〉1、商品頁 7811130785859 與 7828435107907 各 1）、lucissi.com 1 人。11/28、12/1 的瀏覽高峰與安裝驗證和優化工作日重疊，真實訪客少於表上數字。
  - Supabase：近 7 天 0 訂單、0 結帳連結；最後訂單 11/9；全部 6 筆訂單狀態都是已取消（測試單）。12/3（台北）1 位新會員（Google 登入），是 11/14 以來第一位，無法判斷是否為測試帳號。評論、商品問答 0。Vercel 7 天 0 個伺服器錯誤。
  - 讀不到：Shopify（連接器讀不到 Mac 鑰匙圈中的登入資料）、GA4、PostHog（沒有讀取用的連接器）。
- Search Console（`lucissicare.com`，成效資料到 12/1，店主 Chrome）：
  - 近 28 天：點擊 2、曝光 227、CTR 0.9%、平均排名 16.6（12/1 讀到的近 28 天：1／185／0.5%／17.9）。兩次點擊都是商品頁（7811130785859 排 17、7828435107907 排 4.3）。查詢：「lucissi」46 次排 6.7；「私密部位異味」16 次排 96.6；「私密處保濕」7 次排 5.7；「冰絲內褲缺點」4 次排 5.8；都沒有點擊。
  - 收錄報表仍是已收錄 42、未收錄 19（報表還沒更新）。網址檢查：12/1 要求建立索引的 9 個商品頁有 8 個「網址已在 Google」。內衣洗衣袋 `7811152674883` 未收錄：「重複網頁，Google 選擇的標準網址與使用者不同」，Google 選的是除毛刀 `7811151855683`（12/1 檢索）。`/faq` 已收錄，加強功能只有導覽標記，還沒有常見問題項目。
- 判斷：兩個商品的伺服器 HTML 文字各只有約 250～300 字，其中商品自己的只有名稱、價格與約 80～90 字描述，其餘是共用的分類與商品連結。商品頁「商品詳情」頁籤的副標、特點、特色、細節卡與使用說明都只在 JavaScript 執行後出現。
- 修正：商品頁伺服器 HTML 的爬蟲備援區塊加上這些 metafield 文字（規則見項目記憶 GEO 段）。商品查詢多取 5 個 metafield，仍是同一次查詢。
- 正式商店資料試算（27 件商品，以新程式讀正式 Storefront）：每頁多出 237～523 字商品自己的文字（中位數 433），原本的描述摘要為 55～123 字；洗衣袋 89 → 多 400 字。
- 驗證（本機）：worktree 先 `npm ci`（原本沒有自己的 node_modules，會用到主 checkout 較舊的套件而 build 失敗）。typecheck、Vitest 915 項（新增商品詳情備援內容測試：順序、跳脫、kind 分組、舊格式特點、壞 JSON、沒有詳情時不放區塊）、build、`verify:content`（202 個檔案）、`verify:supabase` 通過。`npm audit` 有 1 項既有的高風險公告：`ws` 8.21.1（記憶體耗盡 DoS，GHSA-37g9-w4hg-h9qr），由 `@supabase/realtime-js` 與 `@vercel/functions` 帶入，main 也一樣；CI 的正式依賴稽核因此失敗。本 PR 另一個 commit 以 `npm audit fix --omit=dev` 把 lockfile 的 `ws` 升到 8.23.1（同一大版本，只改 lockfile），之後 `npm audit` 0 項，Vitest 與 build 照常通過。
- 預覽部署驗證（`dpl_9YZd8ZEZSCMMyf5BPb6HxpfTYNQC`，分享連結 2026-12-04 07:47 UTC 到期），Googlebot UA：洗衣袋、除毛刀、波浪邊三角褲、絨面收納包、益生菌舒緩養膚組 5 個商品頁都回 200、index,follow；備援區塊文字 473～672 字，其中商品詳情 247～454 字（洗衣袋 643／419 字，原本約 255 字），順序與內容同正式商店資料。Chrome 開洗衣袋頁：顯示正常，備援區塊掛載後已被取代，「產品特點」「產品特色」「設計與操作細節」「使用情境」都在，無主控台錯誤。
- PR #228 已合併（`79d87b5`，含 `ws` lockfile 修補），正式部署 `dpl_EvRCwwWFTJ9RWqxKrr2mjyL2KfEn`，合併後約 30 秒上線。正式站 Googlebot UA：洗衣袋、除毛刀、波浪邊三角褲、絨面收納包、兩個 Saengak 商品頁都回 200、index,follow、canonical 為自己；商品詳情 247～454 字，與預覽部署相同；商品頁伺服器回應 0.56～0.89 秒，首頁、`/products`、`/faq`、文章頁 0.34～0.44 秒。Vercel 合併後 1 小時無伺服器錯誤。
- Search Console 要求建立索引（2026-12-03，合併後，店主 Chrome）：洗衣袋 `7811152674883` 網址檢查仍是「重複網頁，Google 選擇的標準網址與使用者不同」（上次檢索 12/1，Sitemap 欄顯示「Temporary processing error」），即時測試後按「要求建立索引」，回覆「已將網址加入優先檢索佇列」。
- 之後檢查：約一週後（12/10 前後）看洗衣袋網址檢查的 Google 選擇的標準網址是否改為自己、收錄報表的商品頁數。

## 流量：Search Console 現況、商品頁站內連結、商品頁要求建立索引（2026-12-01，店主問「還有其他可以優化 提高流量的嗎」→「Yes, do both」）

- Search Console（`lucissicare.com`，資料到 11/29，在店主 Chrome 讀取）：
  - 成效：曝光 185、點擊 1、平均 CTR 0.5%、平均排名 17.9。查詢：「lucissi」38 次曝光排 6.4；「私密部位異味」16 次排 96.6；「私密處保濕」7 次排 5.7 但 0 點擊；「安全褲還要穿內褲嗎」排 9.7；「冰絲內褲缺點」排 7.5。頁面：首頁 54 次曝光排 5.2；〈私密處異味〉50 次排 37.3；〈私密處用品用途〉21 次排 8.1；〈純棉 vs 冰絲〉15 次排 6.9；〈安全褲〉12 次排 11.6；唯一的點擊是益生菌舒緩凝膠商品頁（排 3.3）。
  - 收錄：已收錄 42 頁（11/25 為 34 頁）。未收錄 19 頁：已發現－尚未建立索引 12（9 個商品頁、`/best-rated`、`/customer-service`、`/promotion`，都從未檢索）、已檢索－尚未建立索引 1、轉址 5、404 1。商品頁網址檢查的「參照網頁」只有 sitemap 或「未偵測到」，Google 沒有從站內頁面找到連結。
  - Search Console 首頁建議：「Display your 10 products on the Shopping tab」（Merchant Center 免費商品資訊），店主決定是否設定。
  - 關鍵字研究（`docs/seo/2026-11-keyword-research.md`）第 7 節排名 1～8 的文章題目都已上架；9（運動內衣）、10（內衣洗衣袋）需求或商品不足。
- 修正（PR #227）：商品頁伺服器 HTML 的爬蟲備援內容加同照護分類的其他商品（暢銷排序、最多 8 個）、所屬分類與全部商品連結。清單用既有的 `SeoListing` 查詢，與商品查詢同時發出；清單失敗時頁面照常。
- 驗證：Vitest 914 項、typecheck、build、`verify:content`、`npm audit` 通過。預覽部署（`dpl_BamTaVXfbSHhpSk45XDxiemZGFsE`，分享連結 2026-12-02 09:53 UTC 到期）：私密保養與舒適內搭商品頁各 8 個同分類連結、生理期照護 4 個，最後是分類與全部商品；瀏覽器顯示正常、無錯誤。回應時間：預覽比正式站慢約 0.2 秒，但未改動的 `/faq` 也一樣（+0.26 秒），商品頁的差距（+0.20／+0.22 秒）相同，多查清單沒有增加可量到的延遲。
- Search Console 要求建立索引（同日，店主 Chrome）：9 個從未檢索的商品頁 `7829163966531`、`15432470888515`、`7811020030019`、`7811021570115`、`7811049881667`、`7811151855683`、`7811152674883`、`7811216998467`、`7811931373635` 都回覆「已將網址加入優先檢索佇列」。其中 3 個網址檢查顯示「Google 不認識這個網址」（未偵測到 sitemap），但正式 sitemap 有列、回 200 與 index,follow。當天共送出 14 次，沒有遇到每日上限。`/best-rated`、`/customer-service`、`/promotion` 沒有送。
- 之後檢查：約一週後看商品頁收錄數；12/16 前後依關鍵字研究第 8 節回測查詢報表。

## SEO／GEO：AI 爬蟲讀得到文章與常見問題（2026-12-01，店主問「SEO GEO 呢」→「Yes, do it」）

- 檢查（正式站）：robots.txt 不擋任何爬蟲；sitemap 55 個網址；首頁、商品、文章有結構化資料。Search Console 最新紀錄（11/25）已收錄 34 頁、曝光 104、點擊 0、平均排名 16.2；本工作階段沒有 Search Console 連線，沒有更新數字。
- 問題：以 GPTBot UA 抓伺服器 HTML，文章與常見問題每頁只有約 150 字（標題與一句摘要）；常見問題沒有結構化資料；沒有 llms.txt，且 `/llms.txt`、`/random-file.txt` 等不存在的檔案回 200 加 SPA 殼層。
- 修正（PR #224）：文章本文與常見問題問答寫進伺服器 HTML 的爬蟲備援區塊；常見問題加 FAQPage；建置時產生 `/llms.txt`；`vercel.json` 讓不存在的檔案回 404。做法與規則見項目記憶。
- 驗證（本機）：typecheck、Vitest 913 項（新增轉換器、llms.txt、文章本文、FAQ、改寫規則測試）、build、`verify:content`（202 個檔案，含 llms.txt）、`verify:supabase`、`npm audit` 通過。轉換器套用在正式商店 14 篇文章，每篇 900～3,200 字。
- 預覽部署驗證（`dpl_EauLYLCz24z4atvDnVZpyzvmcKSe`，分享連結 2026-12-02 09:07 UTC 到期）：頁面都回 200，不存在的頁面 404；`/missing.txt`、`/random-file.txt`、`/old.html` 回 404，`/llms.txt`（純文字、53 個連結）、sitemap、robots.txt、favicon、IndexNow 金鑰檔、圖片回 200。GPTBot 看到的 14 篇文章各 1,025～3,444 字，13 篇含「查核來源」（〈私密處反覆不適〉的 Shopify 本文沒有這個標題）；常見問題 1,516 字、12 題、FAQPage 12 題。瀏覽器中備援區塊會被頁面取代，常見問題與文章正常顯示，robots 為 index,follow。主控台只有預覽部署才有的 vercel.live 工具列被 CSP 擋下的訊息。
- PR #224 已合併（`cb901a2`），約 45 秒上線（主程式 `index-BoFiEgj4.js`）。正式站檢查結果與預覽部署相同：頁面 200、不存在的頁面與檔案 404、`/llms.txt` 純文字 53 個連結；GPTBot 看到 14 篇文章各 1,025～3,444 字、常見問題 12 題與 FAQPage；瀏覽器顯示正常、無主控台錯誤；Vercel 近 1 小時無伺服器錯誤。文章頁伺服器回應約 0.39～0.48 秒，與首頁相同，多取本文沒有拖慢。
- IndexNow（2026-12-01 10:15 UTC，店主同意）：`npm run submit:indexnow` 送出 sitemap 55 個網址，Bing 回 200。Google 不支援 IndexNow，要在 Search Console 處理。
- Search Console 要求建立索引（2026-12-01 約 10:20–10:30 UTC，店主說「協助」，在店主 Chrome 的 `lucissicare.com` 網域資源操作；開啟時預設是母站 `lucissi.com`，要先切換）：`/faq`、`/blog/cotton-vs-ice-silk-underwear`、`/blog/safety-shorts-underwear`、`/blog/period-underwear-guide`、`/blog/period-cleansing-pad-change` 五頁網址檢查都是「網址已在 Google」（舊的檢索；`/faq` 還沒有 FAQ 項目，四篇文章導覽標記各 1 項有效），即時測試後按「要求建立索引」，都回覆「已將網址加入優先檢索佇列」。選這四篇：冰絲、安全褲兩篇已有非品牌查詢在前 10 名，兩篇生理期文章本文最長。總覽圖表約 11/17～11/29 只有 1 次搜尋點擊。
- 之後檢查：約一週後看 `/faq` 的網址檢查是否出現 FAQ 項目、加強功能有沒有錯誤；Bing 與 AI 搜尋何時重新檢索無法控制。
- 尚未驗證：AI 搜尋實際引用與否、Google 對 FAQPage 的處理，要等之後觀察。

## 首頁：主視覺預先載入、商品圖縮圖、合併重複請求（2026-12-01，店主再次說「繼續修正」）

- 依據：首頁是訪客最多的頁面（11/24–12/1 有 12 位）。正式站手機量測（模擬 4G、CPU 4 倍降速）：
  - LCP 元素是主視覺 `home-welcome.webp`（45 KB），但要等主程式與首頁分塊載完，第 3.3 秒才開始下載。
  - 「私密保養」區（`SolutionSection`）的商品卡直接用 Shopify 原圖，沒加 `width`、沒延遲載入，滑鼠移入用的第二張圖也一開始就下載：6 張共約 540 KB。
  - 「精選商品」（`ProductSection`）與「私密保養」各發一次相同的 `getShopifyProducts({ first: 50 })`。
- 修正：
  - 主視覺輪播資料移到 `src/content/homeHero.ts`（伺服器也能讀）。`api/_lib/document-head.ts` 新增 `preloadImages`，輸出 `<link rel="preload" as="image" fetchpriority="high" data-route-preload>`；`middleware.ts` 只在首頁加主視覺第一張圖。本機 `vite preview` 不跑 middleware，預載只在 Vercel 部署上生效。
  - `SolutionSection` 商品圖改用 `shopifyImageUrl(…, 600)`、`loading="lazy"`；第二張圖等滑鼠移入或聚焦才載入，載好前主圖不淡出，第二張圖 `alt=""`、`aria-hidden`（同 `ProductCard`）。
  - 新增 `src/lib/homeProducts.ts`（`loadHomeProducts`），兩個區塊共用進行中的同一個請求，結束就清掉；仍是完整欄位（`SolutionSection` 要 subtitle、promotionBadge）。
- 驗證（本機）：typecheck、Vitest 900 項（新增首頁預載的 middleware 測試、`tests/home-products.test.ts`）、build、`verify:content`、`npm audit` 通過。本機預覽與現行版（PR #220）比對，首頁捲到底：
  - 手機 390px：GetProducts 2 → 1 個；Shopify 圖 10 張 572 KB → 7 張 83 KB；沒有未縮圖的圖。
  - 桌機 1280px：Shopify 圖 11 張 597 KB → 8 張 108 KB；商品卡數量相同（7），滑鼠移入後第二張圖出現；無主控台錯誤。
- 預覽部署量測（PR #222 預覽 vs 正式部署 `dpl_3Liwjz41Qhui6ep3sJmK8WrKbZom`，首頁，手機、模擬 4G、CPU 4 倍降速，交替 10 對；Vercel 分享連結 2026-12-02 約 08:00 UTC 到期）：
  - 第一版預載加 `fetchpriority="high"`：主視覺提早到 0.5～0.7 秒開始下載，但 LCP 反而變慢（2.36 → 2.54、2.32 → 2.54 秒，新版只快 1／10、2／10 對），主程式載完延後約 0.2～0.4 秒。判斷：Vercel 走 HTTP/2 單一連線，高優先的圖與主程式分頻寬，而圖要等程式渲染才會顯示。本機 `vite preview`（HTTP/1.1 多連線）重現不出來：本機三種版本 LCP 為不預載 1.53、高優先 1.35、預設優先 1.34 秒。
  - 改為預設優先度（commit `b26f9c6`）後兩輪：LCP 中位 2.91 → 2.95 秒（5／10）、3.10 → 2.47 秒（6／10）；最慢一次 6.33 → 3.76、8.43 → 4.31 秒。一般情況差不多，網路卡住時明顯改善（圖在程式渲染前已下載好）。主視覺開始下載 2.5～2.6 → 0.67～0.84 秒；首屏 Shopify 圖 540 → 7 KB。量測期間量測端網路不穩，數字波動大。
- PR #222 已合併（`41186e5`），正式部署 `dpl_4VMDQZj3d6fyfww6YSfyce9ZMEsm`，主程式 `index-D5TEEmW9.js`，約 45 秒上線。正式站首頁 HTML 有一個 `data-route-preload`（主視覺 `home-welcome.webp`，無 fetchpriority），`/products`、`/faq` 沒有。
- 正式站功能確認（標記內部流量）：首頁 GetProducts 1 個；Shopify 圖手機 7 張 83 KB、桌機 8 張 108 KB，沒有未縮圖的圖；商品卡 7 張；桌機滑鼠移入後第二張圖出現；無主控台錯誤。
- 正式站量測：與前一個正式部署（`dpl_8kvDtq7BLQVkSVXyVYNwqkAmuccf`，PR #221 文件合併後重建，主程式 `index-vkhXkPB4.js`）交替 10 對，首頁，條件同上（分享連結 2026-12-02 08:21 UTC 到期）：LCP 中位 2.49 → 2.59 秒，每對差中位新版快 0.12 秒，5／10 對新版較快，最慢一次 3.98 → 3.44 秒；主視覺開始下載 1.96 → 0.39 秒；首屏 Shopify 圖 540 → 7 KB。結論：一般情況 LCP 持平，最慢的情況變短，下載量大幅減少。

## 主程式瘦身：移除 i18next、購物車側欄按需載入（2026-12-01，店主說「繼續修正」）

- 主程式組成（PR #219 後，解壓 590 KB）：react-dom 177 KB、Supabase 約 120 KB、i18next 約 56 KB、站內元件 48 KB（其中 `CartSidebar` 25 KB）、react-router 37 KB 等。
- 修正：
  - 移除 i18next：站內只掛 `I18nextProvider`，沒有元件呼叫 `t()`。刪除 `src/i18n/`、`App.tsx` 的 provider，以及 `i18next`、`react-i18next`、`i18next-browser-languagedetector` 三個套件（`deno.lock` 舊項目未動）。順帶不再寫入 localStorage `i18nextLng`。
  - 購物車側欄按需載入：新增 `src/components/feature/LazyCartSidebar.tsx`，第一次打開購物車才載入 `CartSidebar`（連同登入視窗、門市選擇、Turnstile），之後保持掛載，關閉再打開時內容與選擇都保留。載入期間先顯示同樣的遮罩與側欄外框，可關閉。沒打開前不再寫入 localStorage `cart.deliverySelection`（讀不到時用預設值，與原本相同）。
  - 刻意不在背景預先載入側欄：Vite 7 的分塊載入失敗會觸發 `vite:preloadError`，`src/main.tsx` 會整頁重新載入，背景預載在網路不穩時可能讓頁面突然重載。
  - Supabase（約 120 KB）未拆：登入狀態在進站時就要讀，且多處直接引用，改動面大。
- 結果：主程式解壓 590 → 458 KB、gzip 186.5 → 145.9 KB（−22%）；側欄分塊 39.5 KB（gzip 11.6 KB）。
- 驗證（本機）：typecheck、Vitest 896 項（新增 `tests/lazy-cart-sidebar.test.tsx`）、build、`verify:content`、`verify:supabase`、`npm audit` 通過。本機預覽與現行版（PR #219）比對：首頁、商品列表、關於、社群、FAQ 正常；商品頁加入購物車 → 側欄顯示商品、關閉再從頁首打開仍有商品、側欄內「登入會員後結帳」開啟登入視窗；無主控台錯誤；沒打開購物車前不載入側欄分塊。
- 速度（本機交替 10 對，手機、模擬 4G、CPU 4 倍降速）：`/products` LCP 中位 1.72 → 1.68 秒（7／10 對較快），首頁 1.61 → 1.58 秒（5／10，等於沒差，首頁 LCP 是主視覺圖）。`/products` 執行 JS 中位 254 → 239 毫秒、主執行緒工作 818 → 790 毫秒。效果主要是每位訪客少下載 41 KB（gzip）。
- 更正：前面「主程式在慢 CPU 上執行約 1 秒才發出商品請求」是依單次偏慢的量測推估；同條件交替量測時主程式載完到發出商品請求約 0.2～0.3 秒，降速 CPU 下整頁 JS 執行約 0.25 秒。
- PR #220 已合併（`b7d2dac`），正式部署 `dpl_3Liwjz41Qhui6ep3sJmK8WrKbZom`，主程式 `index-uj25BQ_G.js`（正式站 gzip 傳輸 148 KB），合併後約 30 秒上線。
- 正式站量測（2026-12-01 合併後）：與前一個正式部署（PR #218 文件合併後重建，`dpl_9gBrMPHXuix4nRMptYU3mnsoRiwZ`，主程式 `index-nTrrZFuC.js`）同時段交替 10 對，條件同上（Vercel 分享連結 2026-12-02 07:38 UTC 到期）：
  - `/products`：LCP 中位 2.45 → 2.44 秒（4／10 對新版較快），執行 JS 304 → 269 毫秒，主程式載完 0.63 → 0.60 秒。
  - 首頁：LCP 中位 2.63 → 2.54 秒（6／10），執行 JS 267 → 248 毫秒，主程式載完 0.84 → 0.72 秒。
  - 結論：LCP 沒有可量到的差別（在誤差內）；執行 JS 與下載時間略減。兩版都沒有在打開購物車前載入側欄分塊。
- 正式站功能確認（同日，標記內部流量的測試瀏覽器）：首頁、商品列表、關於正常；打開購物車前不載入 `CartSidebar-CxxduTzH.js`，打開後才載入；商品頁加入購物車 → 側欄顯示 1 件商品，關閉後從頁首再開仍在；側欄內登入按鈕開啟登入視窗；無主控台錯誤；localStorage 不再有 `i18nextLng`。測試購物車已清除。GA4 會收到一筆帶 `traffic_type=internal` 的 `add_to_cart`。

## 商品列表改用精簡查詢（2026-12-01，店主說「Yes, slim the query」）

- 原因：PR #217 合併後量測，列表查詢沿用商品頁的完整欄位（`descriptionHtml`、SEO、商品頁 metafield 兩份、20 張圖、規格圖片與 SKU），但列表只用得到名稱、純文字描述、價格、兩張圖、標籤、類型、品牌與規格的可售狀態和選項。
- 修正：`src/lib/shopify.ts` 新增 `LIST_PRODUCT_FRAGMENT`，`getShopifyProducts` 加 `fields: 'list'` 選項（預設仍是完整欄位）；只有商品列表（`src/lib/productListPrefetch.ts` 的 `loadProductList`，`/products`、`/search` 與預抓共用）改用。用精簡欄位拿到的商品沒有商品頁專用欄位，不能拿去顯示商品頁。首頁商品區（`ProductSection`，`first: 50`）尚未改。
- 回應大小（正式商店 27 件商品）：網路傳輸 44 → 12 KB（gzip），解壓 383 → 103 KB。
- 驗證（本機）：typecheck、Vitest 893 項（新增一項連正式 Storefront API 的測試，比對精簡與完整查詢的列表欄位完全相同）、build、`verify:content`、`npm audit --omit=dev` 通過。本機預覽與 PR #217 版本比對：全部商品、兩組關鍵字搜尋、兩個照護分類的商品清單與順序相同，滑鼠移入第二張圖正常，無主控台錯誤。交替量測 10 對（手機、模擬 4G、CPU 4 倍降速）：LCP 中位數 1.85 → 1.76 秒，7／10 對較快；本機網路快，傳輸量減少的效果主要在真實慢網路。
- PR #219 已合併（`7009247`），正式部署 `dpl_EQqXXN7favu9DEqjwuHA8qdxXuwx`，主程式 `index-D6Ph8a7V.js`，合併後約 45 秒上線。正式站列表回應解壓 103 KB、不含 `descriptionHtml`，12 張卡片，無頁面錯誤。
- 正式站量測（2026-12-01 合併後）：PR #217 部署（`dpl_dZQo86HbecSsdCJkmT4mo8VFyHNf`）與 PR #219 部署同時段交替 10 對，條件同上（各自的 Vercel 分享連結，2026-12-02 05:58／06:25 UTC 到期）：LCP 中位數 2.56 → 2.54 秒，最慢一次 3.49 → 2.72 秒，每對差中位 0.14 秒，8／10 對新版較快；Shopify 請求開始 0.95 → 0.88 秒。一般情況幾乎相同，主要是慢的那幾次變短。

## 商品列表頁提早抓商品（2026-12-01，店主說「請檢視目前網頁是否有需要優化的 根據 後台數據」→「Yes, do it」）

- 數據回查（同日稍晚）：Vercel Analytics 11/24–12/1 仍是 20 位訪客、64 次瀏覽，12/1 為 0。手機 4 人各只看 1 頁（首頁 2、文章 1、商品頁 1）。Supabase 近 7 天 0 新會員、0 訂單、0 結帳連結；最後訂單 11/9、最後新會員 11/13。Vercel 7 天 0 個伺服器錯誤。樣本太小，只處理已知的 `/products` 第一次載入慢。
- 讀不到的來源：Speed Insights 各頁數字（Vercel API 回 402，要 Speed Insights Plus）；GA4、PostHog（本工作階段沒有讀取用的連接器，PostHog 讀資料要個人 API 金鑰）；Shopify（連接器讀不到 Mac 鑰匙圈中的登入資料）。
- 修正：新增 `src/lib/productListPrefetch.ts`。`src/main.tsx` 在 React 渲染前，若網址是 `/products` 或 `/search` 就先發商品請求（`getShopifyProducts({ first: 100 })`），`src/pages/search/page.tsx` 用 `takeProductListPrefetch()` 接手同一個請求。預抓只用一次，站內換頁回列表會重新抓；預抓失敗會改抓一次，再失敗才顯示讀取失敗。Shopify 模組本來就在主程式裡（購物車使用），沒有增加下載量。
- 驗證（本機）：Vitest 892 項（新增 5 項預抓測試）、typecheck、build、`verify:content` 通過。本機預覽前後對照（手機尺寸、模擬 4G 延遲 150ms、CPU 4 倍降速、停用快取，5 次中位數）：Shopify 請求開始 1.39 → 0.70 秒，LCP 2.75 → 1.69 秒，每次仍只發 1 個列表請求。本機主程式由 localhost 提供，絕對數字比正式站快，正式站改善幅度尚未量測。
- 正式站改前基準（2026-12-01 合併前，主程式 `index-ByFArqCk.js`）：同一套量測、標記內部流量（localStorage `lucissi_ga_internal=1`），7 次中位數 LCP 3.36 秒（2.78～3.99）、Shopify 請求開始 1.86 秒、主程式載完 0.78 秒、TTFB 0.38 秒。
- 同一 PR 另修依賴安全公告（CI `npm audit --omit=dev` 失敗，main 也受影響）：`react-router-dom` 7.18.2 → 7.18.7（react-router GHSA-2rq8-3rm6-2w8f、GHSA-qhgm-jj2j-75wj、GHSA-mjj8-rxh9-q8f5），cross-spawn 7.0.6 → 7.1.2（GHSA-ghv9-86vm-4v8m，經 `@vercel/functions` → execa）。兩項 audit 0 個漏洞；本機預覽首頁、商品列表、關於、社群頁與商品頁往返正常。
- PR #217 已合併（`ef4b116`），正式部署 `dpl_dZQo86HbecSsdCJkmT4mo8VFyHNf`，主程式 `index-BhEiIyCe.js`，合併後約 45 秒上線。
- 正式站量測（2026-12-01 合併後）：
  - 先後分開量不可靠：合併後直接量 `lucissicare.com`（12 次中位數）LCP 3.36 秒，與改前相同，但同時段 TTFB 由 0.38 變 0.56 秒、主程式載完由 0.78 變 1.12 秒，是量測端網路變慢，不能據此比較。
  - 改用新舊兩個正式部署同時段交替量測（舊 `dpl_2PXEyEkob5Ua5dBLc8pyYJzqwerV`、新 `dpl_dZQo86HbecSsdCJkmT4mo8VFyHNf`，各自的 Vercel 分享連結，2026-12-02 05:58 UTC 到期；條件同上，10 對、每對交換先後順序）：Shopify 請求開始 2.01 → 0.99 秒，LCP 中位數 2.99 → 2.58 秒（每對差中位 0.31 秒），10 對全部新版較快，每次仍只發 1 個列表請求。
  - LCP 元素是第一張商品圖（Shopify CDN，`width=600`，約 9 KB）。圖片已經很小，剩下的時間在：主程式在降速 CPU 上執行約 1 秒才發出商品請求（主程式解壓後 579 KB）；商品請求含 CORS 預檢在模擬 4G 下約 1～2 秒；列表查詢取了完整商品欄位（`descriptionHtml`、所有 metafield），27 件商品壓縮後 44 KB、解壓後 526 KB，列表只需要名稱、價格、圖片。
  - 可再做：列表改用精簡查詢（已由 PR #219 完成，見上方）；拆小主程式（尚未做）。正式站真實訪客的 LCP 要等 Speed Insights 累積資料（API 需 Speed Insights Plus，可在 Vercel 後台看）。

## 數據檢視與改善（2026-12-01，店主說「請根據這幾天數據看有沒有需要改善的地方」→「Do both」）

- 數據（記錄從 11/27 開始，到 12/1）：
  - Vercel Web Analytics 約 20 位訪客、64 次瀏覽。PostHog 10 人、16 次造訪，不含內部流量。
  - 大多直接進站，Google 來 4 位。電腦 16、手機 4。
  - 16 次造訪中 9 次只看一頁，中位數停留約 2 秒。
  - Supabase 近 7 天無新會員、無新訂單，最後一筆訂單 11/9。
  - Vercel 7 天無伺服器錯誤，PostHog 無 rage click 或 dead click。
  - Shopify 結帳與放棄結帳數據未查：Shopify 連線要重新登入。
- 結論：流量太少，看不出改版效果，導流要店主處理。程式面處理以下兩點。
- 商品列表頁速度：
  - 問題：一位真實訪客 `/products` 的 LCP 為 7.4 秒。店主 Chrome 實測 LCP 約 5 秒，首頁約 1.6 秒。
  - 原因：網頁程式載完才連 Shopify 抓商品，連線沒預熱；約 13 張卡片連滑鼠移入用的第二張圖一起下載，共 26 張。
  - 修正：
    - `index.html` 對 Storefront API（`gh2xgs-zf.myshopify.com`）與 Supabase 預先連線。
    - `ProductCard` 加 `priority`，列表前 4 張卡片 eager 加 `fetchpriority=high`，其餘 lazy。
    - 第二張圖改成滑鼠移入或聚焦才載入，載好前主圖不淡出。第二張圖 `alt=""`、`aria-hidden`，避免螢幕閱讀器重複念品名。
  - 本機驗證：列表 12 張卡片只有 12 張圖、一開始只下載 9 張，前 4 張 eager，滑鼠移入後第二張圖正常顯示。
  - 正式站速度改善尚未量測。
- 購買步驟與會員事件（`src/lib/funnelEvents.ts`）：
  - 同時送 GA4（`trackEvent`）與 PostHog（`capturePosthogEvent`），各自沿用原本的載入條件。PostHog 載入前的事件最多暫存 20 筆。
  - 事件與觸發點：
    - `view_item`：商品頁載入商品後。
    - `add_to_cart`：`CartContext.addToCart`。
    - `begin_checkout`：Shopify 結帳建立成功、跳轉前，帶 `checkout_kind` member 或 guest。
    - `sign_up` 與 `login`（method=email）：註冊或登入成功時。需要 Email 驗證的註冊在送出申請時算註冊。
    - Google、Facebook 登入：在 `/auth/` 回跳頁判斷新帳號或舊帳號。帳號建立時間與這次登入相差 60 秒內算註冊。
  - `/auth/` 頁面不送分析，所以第三方登入事件先存 sessionStorage，下一頁再送一次。
  - 內容只有商品編號、名稱、規格、價格、數量、金額與登入方式，不含個人資料。
  - 隱私權頁「瀏覽統計資料」補一句說明，這句待店主確認。
  - GA4 事件在內部流量裝置明確帶 `traffic_type=internal`。
- 驗證（本機）：typecheck、Vitest 887 項（新增事件測試）、build、`verify:content` 都通過。本機預覽加入購物車正常，主控台只有本機沒有 API 造成的 `/api/shopify/discounts` 500。
- 尚未驗證：本機與預覽網域不送分析，事件送達要在正式站確認。可以在 GA4 DebugView，或內部標記的 Chrome 看 dataLayer 確認。
- 建議 GA4 把 `begin_checkout` 等設為重要事件：屬於後台設定，尚未執行。
- PR #214 已合併（`8d96814`）。正式站驗證（2026-12-01，店主 Chrome，標記為內部流量）：
  - `/products` 新版 HTML 有兩個 preconnect。12 張卡片圖、前 4 張 eager。
  - LCP 第一次載入（新版程式未快取）4.7 秒，再次載入 1.1～1.3 秒。改版前約 5 秒，第一次載入改善有限。
  - 第一次載入的瓶頸是網頁程式載完才發商品請求（第 3.4 秒才開始），尚未處理。
  - 商品頁 `view_item`、加入購物車 `add_to_cart` 都有送進 GA4 dataLayer，商品編號、規格、價格正確，帶 `traffic_type=internal`。測試商品已從購物車移除。無主控台錯誤。
  - 未驗證：`begin_checkout`、`sign_up`、`login` 沒實際操作，不建立結帳也不登入。PostHog 端因 Chrome 是內部流量不載入，沒驗證，要等真實訪客資料出現再確認。
- Codex 審查 PR #214 提出兩點，都成立，另開 PR 修正：
  - GA4 自訂事件明確帶目前頁面的 `page_location`。站內換頁很快時，`view_item` 原本會比 page_view 早送，記成上一頁。
  - 暫存的第三方登入事件改用獨立的 effect 送出，不再依賴 GA4 啟用。原本 GA4 關閉時，PostHog 也收不到。
- PR #215 已合併（`ece9165`）。正式站驗證（2026-12-01，店主 Chrome，標記為內部流量）：從 `/products` 點第一張卡片站內換頁，`view_item` 比 `page_view` 早送，但 `page_location` 已是商品頁網址，並帶 `traffic_type=internal`。

## 未完成事項處理（2026-11-30，店主說「請處理未完成事項」）

- 依賴套件升級（Dependabot 8 個 PR）：
  - 已過時、main 已更新：#115 i18next（main 已是 26.7.2）、#26 vitest（main 已是 4.1.12）、#25 sharp（lockfile 已是 0.35.5）→ 關閉。
  - 合併成一個 PR（`claude/deps-refresh`）：react 與 react-dom 一起升到 19.2.8（#16 只升 react，會與 react-dom 版本不一致）、@types/react 19.2.18；#120 開發工具組 8 項（Sentry Vite 外掛 11.12、Tailwind 4.3.5、plugin-react-swc 4.3.3、postcss 8.5.32 等，固定版本寫法保留）；#17 globals 17；#116 framer-motion 14.9.1；#77 `actions/setup-node` v7.1.0（固定 commit `949feb2…`，已核對 tag）。
  - 驗證（本機）：`npm ci` 後 typecheck、Vitest 878 項、build、`verify:content`、`verify:supabase`、兩項 `npm audit` 都通過；本機預覽首頁、社群頁、搜尋頁正常，搜尋浮層開關動畫（framer-motion 14）正常，無主控台錯誤。專案沒有 ESLint 設定檔，eslint 相關套件升級不影響檢查。
  - PR #210 已合併（`4a2dc46`）。正式站驗證（2026-11-30，新版主程式 `index-DMy3avyE.js`，店主 Chrome，仍標記為內部流量）：首頁 H1 與輪播、社群頁 12 張卡片、搜尋浮層開啟與 Esc 關閉、白帶文章 6 筆來源、商品頁標題與加入購物袋按鈕都正常，無主控台錯誤。Dependabot 其餘 5 個 PR（#16、#17、#77、#116、#120）的版本已在 main，等 Dependabot 自動關閉。
- 文章側欄的私密濕巾：商品頁列出的成分（水、丁二醇、1,2-己二醇、甘油…苯甲酸鈉）沒有香料（Fragrance／Parfum），與白帶文章「避免香氛濕巾」不衝突，側欄不改。只核對網站上的成分欄，未對照 NAS 上的 CPSR 全成分。
- 仍需店主處理：Shopify 連線要店主重新登入授權；隱私權條文待店主／律師確認；PostHog 專案改名已完成（見 PostHog 段）。

## 文章排版檢查與修正（2026-11-29，PR #204 已上線）

- 店主要求實際看文章排版。桌機用店主 Chrome 看正式站；手機（375 寬）因 Chrome 視窗無法縮小，改在本機跑同一版程式、用內建瀏覽器的手機尺寸看。12 篇文章結構正常（各 1 個 H1、無空段落、無破圖、無橫向溢出）。
- 修正：
  - `/community` 置頂大卡片的標題與摘要被全站 `h2`、`p` 深灰色覆蓋（卡片容器的 `text-white` 沒有繼承到），暗色照片上幾乎看不見：`src/pages/community/page.tsx` 兩處加 `text-white`。
  - 文中連結（出處）與內文同色、無底線：`src/index.css` 的 `.article-content a` 改品牌色加底線。
  - 表格（7 篇）沒有框線與間距、表頭與內容對不齊，手機兩欄擠在一起：`.article-content` 表格加外框、格線、表頭底色與間距；`src/pages/blog/page.tsx` 把表格包進 `.article-table-wrap`；兩欄表格縮到螢幕寬，三欄以上在框內左右捲動（`table:has(tr > :nth-child(3))`）。
- 驗證（本機）：Vitest 878 項、typecheck、build、`verify:content`；本機預覽桌機與手機看過大卡片、兩欄與四欄表格、出處連結，無主控台錯誤。
- 正式站驗證（PR #204 部署後，店主 Chrome）：大卡片標題與摘要為白字、表格有外框且四欄表格可在框內捲動、出處連結為品牌色加底線。
- 側欄「本篇核心速讀」（2026-11-29 店主要求處理，PR #205 已上線）：原本由 `keyHighlights` 依網址關鍵字挑三組固定文字，多數文章不對題（白帶文章顯示品牌宣言、生理褲文章顯示布料重點），且固定文字含「pH 3.5~4.5」「建議 3~6 個月更換」等未經各篇審核的說法。已整塊移除，側欄改從「文章章節目錄」開始；日後若要恢復，應改成每篇文章各自撰寫的重點（例如 Shopify 文章欄位），沒有就不顯示。本機預覽確認側欄無此區塊。
- 小問題修正（2026-11-29，PR #206 已上線；正式站確認標題 keep-all、麵包屑 nowrap、底部漸層生效）：
  - 手機底部浮動按鈕（`src/components/feature/Header.tsx`）外層加由頁面底色淡出的漸層，按鈕之間不再露出頁面文字。
  - 共用橫幅標題（`src/components/feature/EditorialHero.tsx`）加 `word-break: keep-all`＋`overflow-wrap: anywhere`：中文在標點處換行，不在詞中斷開；無標點的長標題仍可斷行不溢出。所有使用這個橫幅的頁面都受影響，本機手機寬度檢查首頁、關於、FAQ 無溢出。
  - 文章頁麵包屑在手機把「首頁」「LUCISSI Talk」拆成兩行：連結與箭頭不縮、不換行，只有文章標題截斷。
  - 驗證（本機）：Vitest 878 項、typecheck、build、`verify:content`；本機預覽桌機與手機確認。
- 出處寫法統一（2026-11-29，店主要求處理）：12 篇中 11 篇用 [n] 標記（連到 `#source-n`）＋文末 `<section class="references">`「查核來源」清單；只有〈白帶有時透明、有時乳白，正常嗎？〉（Shopify 文章 635245985859）把出處名稱寫在段落中。Shopify 連線需重新登入，改用店主 Chrome 的 Shopify 後台編輯器改內容並儲存：段落中 9 處出處改成 [1]–[6]，文末加 6 筆來源清單與「本文為一般資訊，不能替代個別醫療評估。」。內文文字未改；沒有加各來源的摘要與查核日期（未重新查核來源）。修改前後的 HTML：`docs/shopify/articles/2026-11-15-vaginal-discharge-normal-changes.before-citations.html`、`…normal-changes.html`。正式站確認 9 個 [n] 標記、6 筆清單、`#source-1` 錨點存在。
- 白帶文章來源補摘要與查核日期（2026-11-30，店主說「請繼續修復」）：重新打開 6 個來源逐句核對。
  - 支持的部分：分泌物正常且能保持陰道濕潤與清潔（[1][2]）；正常為清澈或白色、無強烈氣味，排卵期更清澈明顯（[2]；[1] 寫「無色、無味」，沒提排卵）；顏色氣味質地或量改變、搔癢、排尿痛、骨盆痛、經期外出血要求助（[2]，「灼熱」見 [3] 標題）；原因需問診、檢查、檢驗判斷（[3]）；外陰定義（[5]）；溫水清洗、不洗陰道內部、過度清洗會乾燥刺激（[6]）。
  - 原本沒有來源支持：「除臭噴霧、香氛濕巾」（[5][6] 都沒寫）。NHS〈Vaginal discharge〉（[2]）的預防段寫了不要用除臭劑或香氛濕巾、不要沖洗陰道，所以該段標記由 [5][6] 改成 [2][5][6]，內文文字不改。
  - 註記：[4] 的急診建議在原文是「疑似骨盆腔發炎時」，摘要照寫；臺大頁面頁尾的「更新日期」是全站日期，不當作文章日期。
  - 6 筆來源各加摘要（審閱日期照原頁），文末加「查核日期：2026-11-30」，格式比照其他 11 篇。`docs/shopify/articles/2026-11-15-vaginal-discharge-normal-changes.html` 已更新。
  - Shopify：我在店主 Chrome 的後台編輯器填入新內容後，按「儲存」被自動權限檢查擋下；店主確認後自己按儲存（2026-11-30）。正式站 `/blog/vaginal-discharge-normal-changes` 確認 10 個 [n] 標記、外陰清洗段為 [2][5][6]、6 筆附摘要清單、「查核日期：2026-11-30」、`#source-6` 錨點存在。
  - 側欄濕巾（2026-12-05 已確認）：原廠成分表濕巾不含香料，與內文「避免香氛濕巾」不衝突，側欄不改。見本文件最上方「濕巾描述加「無添加香料」」。

## PostHog（2026-11-29 PR #197 已上線，正式站驗證通過）

- 店主要求比照 LUCISSI 母站（`LUCISSI_website` 的 `src/lib/marketing-tags.ts`、`Lib/storefront/marketing-tags.ts`）安裝 PostHog；選擇「另開新專案」與「比照母站開啟畫面錄影」，並同意由我用 Chrome 建專案。
- **PostHog 後台**：組織「Charlie and Eric」（美國區）。店主帳號不是管理員，我無法建專案。2026-11-29 店主提供另開專案的金鑰（`phc_rt3rj8…`），與母站金鑰（`phc_oAZPr5…`）不同，確認不是共用母站專案。這把金鑰對應 PostHog 專案 774518，後台顯示名稱是「Default project」（不是母站 623517）；2026-11-30 已改名為「LUCISSI + LUCISSI CARE」（母站也用這個專案）。
- **程式碼**：
  - `posthog-js` 1.438.21（與母站同版本，2026-10-23 發布），動態載入成獨立檔案（約 330 KB），主程式不變大。
  - `src/lib/posthog.ts`：`DEFAULT_POSTHOG_KEY` 已填入 LUCISSI CARE 專案金鑰（公開的寫入用金鑰）；可用 `VITE_PUBLIC_POSTHOG_KEY` 覆寫，設 `off` 關閉。設定同母站：`capture_pageview: 'history_change'`、`person_profiles: 'identified_only'`、`respect_dnt`、錄影 `maskAllInputs` 與 `.ph-mask`、錄影預設關閉並依頁面開關。
  - 只在 `lucissicare.com` 載入；排除內部流量（`?ga_internal=1`，與 GA4、Vercel 共用；載入後才標記會停止收集）、DNT、自動化瀏覽器與爬蟲；後台、登入回跳、重設密碼頁的事件不送。
  - 不錄影的頁面：`/admin`、`/auth`、`/login`、`/register`、`/forgot-password`、`/reset-password`、`/profile`、`/order-status`、`/welcome`。結帳在 Shopify，不在本站。
  - `before_send` 把本站網址（`$current_url`、`$referrer`、首次造訪網址等）的查詢字串去掉，只留 `category`、`collection`、`utm_*`。Vercel Analytics 同步改為也保留 `utm_*`。
  - `ScrollToTop` 換頁時呼叫 `syncPosthog`。
  - `vercel.json` CSP：`script-src` 加 `https://us-assets.i.posthog.com`；`connect-src` 加 `https://us.i.posthog.com`、`https://us-assets.i.posthog.com`（與母站相同）。
  - 隱私權頁：「瀏覽統計資料」與服務供應商加入 PostHog（畫面錄影、遮蔽輸入、哪些頁不錄、Cookie／本機儲存、網址去除查詢參數）。PostHog 尚未啟用時政策已列入；文字仍待店主／律師確認。
- Codex 審查 2 項意見（已修正）：
  - 頁首會員選單（桌機下拉、手機選單）以一般文字與 title 顯示姓名、Email，輸入遮蔽擋不到。兩處加 `ph-no-capture`，錄影中整塊不顯示。
  - 載入後開 `?ga_internal=1` 會停止收集，但 `?ga_internal=0` 沒有恢復。新增 `restoreCaptureIfUnmarked`：只在網址明確帶 `=0`、且 PostHog 是停止狀態時呼叫 `opt_in_capturing`（不送 opt-in 事件）。
- 驗證（本機）：`tests/posthog.test.ts` 7 項（含預設金鑰有效且不是母站金鑰）、`tests/vercel-insights.test.ts` 加 UTM；typecheck、Vitest 874 項、build、`verify:content`、`npm audit` 0 個漏洞。
- 正式站驗證（2026-11-29，部署 `7ab4a3a` 後，Chrome）：
  - 標記為內部流量的瀏覽器：PostHog 沒有載入、沒有任何請求。
  - 用 `?ga_internal=0` 暫時取消標記：載入 `config.js` 與錄影程式，事件（`/i/v0/e/`）與錄影（`/s/`）請求都回 200；PostHog 專案 774518 的事件列表看到首頁與商品頁 Pageview，網址已去掉 `?ga_internal=0`；Session replay 有 1 筆錄影。驗證後已用 `?ga_internal=1` 重新標記，重新載入後 PostHog 沒有請求。
  - 這次驗證在 PostHog 留下幾筆事件與 1 筆錄影，是店主 Chrome 的測試流量。
- 登入狀態錄影驗證（2026-11-29，Chrome 已登入店主帳號，暫時 `?ga_internal=0`，事後已重新標記）：下載錄影 `01a22354…` 原始資料並解壓縮，會員選單出現 3 次，都是 254×59 的空白方塊（`ph-no-capture`，沒有子節點）；整段資料唯一的 Email 是頁尾公開的 `service@lucissi.com`。手機版選單未在錄影中驗證（有單元測試）。
- 發現並修正（PR 待合併）：錄影自己記錄的網址（頁面網址、換頁紀錄）不經過 `before_send`，正式站錄影的起始網址仍是 `/?ga_internal=0`，與隱私權頁「網址去除查詢參數」不符；若從可錄影頁直接換到 `/order-status?order_id=…`，停止錄影前的換頁紀錄可能帶訂單編號（未實測）。改用錄影程式的網址遮蔽 `session_recording.maskCapturedNetworkRequestFn` 呼叫 `maskReplayRequest`（本站網址只留 `category`、`collection`、`utm_*`；網路請求網址也套用，其他網站不改）。posthog-js 1.438.21 的錄影程式在頁面網址（Meta）、`$url_changed`、`$pageview` 與 JSON-LD 網址都經過這個遮蔽。隱私權頁補「含畫面錄影中的網址」並列出行銷活動來源參數。已上線的 2 筆測試錄影網址不會被回溯修改。
- 未驗證（當時）：會員、登入等頁實際不錄影（只有單元測試；2026-11-30 已在正式站驗證 `/profile`，見下）；修正上線後錄影網址已去掉查詢參數（合併部署後再看新錄影）。
- PostHog 已有真實訪客錄影（2026-11-29 文章頁，約 3 分鐘）。
- 不錄影頁與手機選單的正式站驗證（2026-11-30，Chrome 已登入店主帳號，暫時 `?ga_internal=0`，事後已用 `?ga_internal=1` 重新標記）：
  - 直接打開 `/profile`：PostHog 有載入，但錄影程式（`posthog-recorder.js`）沒有下載；站內換到首頁後才下載並開始錄。
  - 錄影 `01a22a62…`：開頭停在 `/profile` 的 42 秒無法播放（PostHog 顯示沒有畫面）；中途從首頁換回 `/profile` 約 18 秒，播放器跳過這段直接到下一頁，沒有會員頁畫面。
  - 手機選單：視窗縮不到手機寬度，改在頁面上以程式點開手機主選單（`開啟主選單`）。頁面上姓名與 Email 只出現在 `ph-no-capture` 區塊內；錄影播放器重建的畫面有手機選單的「訂單查詢」等連結，但沒有店主姓名或 gmail，唯一 Email 是頁尾 `service@lucissi.com`。
- **專案不再獨立（2026-11-30 發現，待店主決定）**：PostHog 專案 774518 的錄影列表同時有 `lucissi.com`（母站）的錄影。`LUCISSI_website` 的 `config/brands/lucissi.manifest.json` 在 2026-11-29 02:41（commit `8e8a94f`「send PostHog data to the Buyyui organization's project」）把母站金鑰換成同一把 `phc_rt3rj8…`，理由是舊專案 623517 所屬組織無法轉移；母站正式站的程式也確認是這把金鑰。結果兩個網站的事件與錄影混在同一專案（不同網域，訪客 Cookie 不共用；報表可用網域篩選）。上面「與母站金鑰不同、不是共用專案」的說法已不成立。要分開需在 PostHog 另建專案（店主操作）並改其中一站的金鑰。**店主決定維持共用（2026-11-30）**：不另建專案、不改金鑰；看單一網站時在報表用網域（`$host`）篩選。
- PR #199 上線後驗證（2026-11-29，Chrome 暫時 `?ga_internal=0`，事後已重新標記）：新錄影的頁面網址已去掉查詢參數（`/?ga_internal=0&utm_source=replay_check&foo=…` 錄成 `/?utm_source=replay_check`，`/search?q=…&category=x` 錄成 `/search?category=x`）。但仍有兩處帶完整網址：
  - 錄影記下的 GA4 請求網址（`dl`、`dr` 參數含本站完整網址）：`maskReplayRequest` 原本只處理本站網址。
  - GA4 本身：`trackPageView` 送完整 `page_location`（含 `order_id` 等），站內換頁的 `page_referrer` 也是上一頁完整網址。隱私權頁寫「這些服務傳送的網址會去除查詢參數」，GA4 一直不符（2026-11-19 起）。
  - 搜尋結果頁標題「"關鍵字" 的搜尋結果」是畫面文字，錄影會看到搜尋字詞（輸入框有遮蔽）；未處理。
- 修正（PR #200 已上線）：
  - `src/lib/analytics.ts`：新增共用 `KEPT_QUERY_PARAMS`、`keptQuery`、`redactReferrer`（Vercel、PostHog 改用同一份）。GA4 在 config 前與每次換頁用 `gtag('set')` 設定去掉查詢字串的 `page_location`、`page_referrer`（自動事件也套用），只留商品分類、UTM 與 Google 廣告點擊參數（`gclid`、`gbraid`、`wbraid`，GA4 歸因需要）；外站來源只留網域與路徑。
  - `src/lib/posthog.ts`：`maskReplayRequest` 對其他網站的請求網址整個去掉查詢字串。
  - 隱私權頁補「來源網址」與 Google 廣告點擊參數。
  - 驗證（本機）：Vitest 878 項、typecheck、build、`verify:content`。
- PR #200 上線後驗證（2026-11-29，Chrome 暫時 `?ga_internal=0`，事後已重新標記）：
  - PostHog 新錄影：頁面網址、錄到的 GA4 請求網址（`/g/collect` 不帶參數）都已去掉查詢參數；測試參數只出現在搜尋結果頁標題的畫面文字。
  - GA4 網站程式送的 page_view：`dl`、`dr` 都已去掉查詢參數（例如 `/search?category=x`）。
  - 但 GA4 另外自動送帶完整網址的 page_view：
    - 站內換頁：來自資料串流「加強型評估 → 網頁瀏覽 → 依瀏覽器歷史記錄偵測換頁」，每頁算兩次。2026-11-29 店主同意後我在 GA4 後台關掉並確認存檔（串流 16370633439，G-8HKZRE72SY），重測後站內換頁只剩網站程式送的一筆。
    - 頁面剛載入（約 0.5–1.5 秒）：仍有一筆自動 page_view，帶完整網址、不套用 `gtag('set')`，雖然 config 是 `send_page_view: false`。原因未確定（Google 文件說 `send_page_view: false` 應能關掉）。影響：直接打開的網址參數會送進 GA4，第一頁算兩次。
    - 載入時另有 `view_search_results`（加強型評估「站內搜尋」，讀網址的 `q` 等參數），搜尋字詞會送進 GA4；未處理。
  - GA4「遮蓋資料 → 網址查詢參數」：2026-11-29 店主同意後開啟，填入 14 個參數：`order_id`、`q`、`query`、`search`、`keyword`、`tag`、`code`、`error`、`error_description`、`from`、`tab`、`ga_internal`、`email`、`token`（只處理 page_location、page_referrer、page_path、link_url、video_url、form_destination）。Google 的 gtag.js 已含這份設定（`vtp_redactQueryParams`）。
  - 遮蓋驗證（瀏覽器快取的 gtag.js 過期後重測 `/about?ga_internal=0&order_id=…&q=…&utm_source=…`）：載入時自動送的 page_view 與 `view_search_results` 的網址，名單內參數都變成 `(redacted)`，`utm_source` 保留；網站程式送的 page_view 只剩 `?utm_source=…`。名單外的參數仍會出現在載入時那一筆。
  - 仍未處理：`view_search_results` 的 `search_term` 參數帶搜尋字詞（不在遮蓋範圍）；載入時重複的 page_view。測試後 Chrome 已重新標記為內部流量。
- 載入時多一筆 page_view 的原因（2026-11-29 查明）：GA4 的 Google 代碼已升級為 Tag Manager 容器 `GTM-NWQ7T6L7`，容器內「Google Analytics G-8HKZRE72SY」代碼在 Initialization - All Pages 觸發並自己送 page_view，且勾了「Ignore duplicate instances of on-page configuration」，網站程式的 `gtag('config', …, { send_page_view: false })` 與 `gtag('set')` 對這一筆無效。
- 同時發現容器設定「Allow user-provided data capabilities」的「Automatically detect user-provided data」（Email、電話、姓名地址）開著，會掃描頁面並以雜湊送 Google，與隱私權頁「不會取得您填寫的姓名、Email」不符。
- 店主同意後（2026-11-29）發布容器版本 3「停用載入時自動 page_view、關閉自動偵測使用者資料」：取消 GA 代碼的「忽略網頁上重複的設定」、取消「自動偵測使用者提供的資料」（保留功能開關，未設定代碼片段或 CSS 選取器）。版本 2 可回復。gtag.js 已確認 `vtp_ignoreDupeGtagConfigCalls:false`、`vtp_isAutoEnabled:false`。
- 版本 3 驗證：瀏覽器載入的 gtag.js 已是新設定，但載入時那一筆 page_view 仍在（名單外參數如 `foo` 仍帶出，名單內為 `(redacted)`）。取消「忽略重複設定」沒有解決重複；自動偵測使用者資料已關。測試後 Chrome 已重新標記為內部流量。
- 容器版本 4「GA 代碼加 send_page_view=false」（2026-11-29 店主同意後發布；版本 3 可回復）：容器 GA 代碼的 Configuration settings 加 `send_page_view = false`。gtag.js 已含 `vtp_configSettingsTable` 的這個設定。
- 版本 4 驗證（瀏覽器載入新版 gtag.js 後，`/about?ga_internal=0&order_id=…&foo=…&utm_source=v4check` 再換到 `/search?q=…&category=x`）：每頁只送 1 筆 page_view，都是網站程式送的；`dl` 只剩 `/about?utm_source=v4check`、`/search?category=x`，`dr` 也是去掉查詢參數的上一頁；沒有 `view_search_results`（站內搜尋讀 page_location，`q` 已去掉）。載入時重複的 page_view 已解決，2026-11-29 之前 GA4 報表的瀏覽次數偏高（約兩倍）。測試後 Chrome 已重新標記為內部流量。
- 直接打開搜尋網址驗證（2026-11-29，`/search?q=…&ga_internal=0&utm_source=searchcheck`，網站轉到 `/products?q=…`）：GA4 送 3 筆（`view_search_results`、`page_view`、`scroll`）。網址的 `q`、`ga_internal` 為 `(redacted)` 或已去掉，但搜尋字詞仍出現在 `view_search_results` 的 `ep.search_term`（加強型評估「站內搜尋」）與三筆的 `dt`（搜尋頁標題「搜尋: 字詞｜LUCISSI CARE」）。PostHog 事件也帶頁面標題。測試後 Chrome 已重新標記為內部流量。
- 店主決定保留站內搜尋關鍵字分析（2026-11-29）；隱私權頁「瀏覽統計資料」補一句：站內搜尋關鍵字會隨搜尋結果頁標題與搜尋紀錄傳給 Google Analytics 與 PostHog，請勿在搜尋欄輸入個人資料；`privacyUpdatedAt` 改為 2026年11月29日（文字仍待店主／律師確認）。
- PostHog 專案 774518 已改名為「LUCISSI + LUCISSI CARE」（2026-11-30，店主要求由我設定；店主帳號在該專案是擁有者，於「Settings → Customization」改名，API 確認新名稱）。

## Vercel Web Analytics 與 Speed Insights（2026-11-28，PR #194、#195 已上線）

- 店主問現有分析工具後要求「請安裝」。安裝前只有 GA4（另有 Sentry 只收錯誤）；Vercel Analytics、Speed Insights、PostHog 都沒有。
- **Vercel 後台（已執行）**：正式站專案是 `saengak-web-d2ux`（`lucissicare.com`、`saengak.com.tw` 都在這個專案）。團隊方案頁面顯示 Pro。Web Analytics 原本未開啟，選「Web Analytics（Included in your plan，12 個月紀錄，超過額度每 100 萬事件 $30）」按 Enable；沒有選 Web Analytics Plus（$10／月）。Speed Insights 頁面打開時已是安裝步驟畫面（之前已開啟，何時開啟、費用未查）。
- **程式碼**：
  - 套件 `@vercel/analytics` 2.0.1、`@vercel/speed-insights` 2.1.0（固定版本；2.1.1 在 11/26 才發布，未採用）。
  - `src/lib/vercelInsights.ts`：只在 `lucissicare.com`／`www` 啟用；不送後台、登入回跳、重設密碼頁與內部流量瀏覽器（沿用 GA4 的 `lucissi_ga_internal` 標記）；送出前去掉查詢字串，只留 `category`、`collection`；商品頁與文章頁分組為 `/product/[id]`、`/blog/[handle]`。
  - `src/components/system/VercelInsights.tsx` 掛在 `App.tsx` 的 router 內；Analytics 傳 route／path，由換頁觸發 pageview。
  - `middleware.ts`：`/_vercel/` 直接放行（`isPassthroughPath` 與 matcher）。
  - 隱私權頁：「瀏覽統計資料」與服務供應商加入 Vercel Web Analytics、Speed Insights（不使用 Cookie），更新日改 2026年11月28日。政策文字仍待店主／律師確認。
- 驗證（本機）：`tests/vercel-insights.test.ts` 6 項、`tests/middleware.test.ts` 更新 matcher；typecheck、Vitest 865 項、build、`verify:content`、`npm audit` 0 個漏洞。正式站收資料要部署後驗證。
- 合併與部署：PR #194 合併為 `3788d89`（CI 通過；Codex 審查在合併後完成，有 2 項意見，見下方修正）。約 45 秒後正式站換成新版；`/_vercel/insights/script.js` 與 `/_vercel/speed-insights/script.js` 都回 200。
- 正式站驗證（Chrome，2026-11-28）：這個 Chrome 的內部流量標記已不在（localStorage 沒有 `lucissi_ga_internal`，原因未查）。開 `/products?category=生理期用品` 再站內點到 `/community`：送出 2 次 `/_vercel/insights/view` 與 1 次 `/_vercel/speed-insights/vitals`，都回 200，主控台沒有錯誤；Vercel Analytics 後台（Production、24 小時）顯示 1 位訪客、4 次瀏覽，頁面 `/community`、`/products`（這是驗證造訪，不是真實顧客）。之後開 `/?ga_internal=1` 重新標記，再開 `/`、`/faq` 只載入腳本、沒有再送 view。
- Codex 意見修正（PR #195 已上線）：
  - 傳入 route 後 SDK 只在 route／path 改變時送 pageview，而 path 原本只有路徑，切換商品分類（`/products?category=…`）不會記錄。改為 `insightsPath`：路徑加上分類參數（只留 `category`、`collection`）。
  - `?ga_internal=1` 原本只由 GA4 的 `initAnalytics` 寫入標記；GA4 關閉（`VITE_PUBLIC_GA4_MEASUREMENT_ID=off`）時 Vercel 不會排除。改為 beforeSend 直接用 `resolveInternalTraffic` 讀寫同一個標記。
  - 驗證（本機）：`tests/vercel-insights.test.ts` 增至 8 項；typecheck、Vitest 867 項、build、`verify:content` 通過。
  - 合併與部署：PR #195 合併為 `b183bda`（CI 通過；Codex 審查沒有意見），約 30 秒後正式站換成新版。
  - 正式站驗證（內建瀏覽器，沒有內部流量標記，2026-11-28）：開 `/products` 送出 1 次 `/_vercel/insights/view`；站內點「私密保養」分類（`/products?category=私密保養`）再送 1 次，都回 200。之後開 `/?ga_internal=1`，localStorage 寫入標記、沒有再送 view。這 2 次瀏覽是驗證造訪。
- 未處理：PostHog 需要店主先建立 PostHog 帳號與專案（選資料區域），提供公開的專案金鑰後才能接。
- 待確認：文件記載「Vercel Hobby 12 個函式上限」，但團隊頁面顯示 Pro；方案是否已變更、函式上限是否仍適用，未查。

## 上線表現與商品頁 noindex 修正（2026-11-28，PR #192 已上線）

- 上線表現（2026-11-28 讀取，唯讀）：
  - GA4（10/31–11/27，實際資料從 11/18 起）：22 位使用者、40 個工作階段、355 次瀏覽；直接 75%、參照 17.5%（lucissi.com 為主）、Facebook 7.5%、自然搜尋 0。11/25 才開始排除內部流量，之前多數是店主與自動化驗證。最近 7 天 15 位使用者，其中中國、德國、芬蘭、美國的造訪可能是爬蟲（未確認）。主要事件、營收 0。
  - Search Console（資料到 11/25）：曝光 104、點擊 0、平均排名 16.2；已收錄 34 頁（11/20 為 7 頁）。非品牌查詢「私密處保濕」「冰絲內褲缺點」「安全褲還要穿內褲嗎」已在前 10 名。未收錄 26 頁：已發現未建立索引 13、已檢索未建立索引 6（都是商品頁）、轉址 4、noindex 3。
  - Shopify：仍無真實訂單（最新 #1019，11/09，已取消）。
  - Bing Webmaster Tools 未登入，沒有讀取。
- 發現：noindex 3 頁中，除毛、生理期清潔兩篇最後檢索 11/23，早於 PR #182；修護組商品頁 `/product/7829164785731` 最後檢索 11/25，在 #182 之後。以 Googlebot UA 取伺服器 HTML 三頁都是 `index,follow`。原因（由程式碼推斷，未直接證實）：商品頁只要瀏覽器端讀不到商品（Storefront 失敗也一樣）就把 robots 改成 noindex，#182 只修了文章頁。
- 修正（程式碼）：
  - `src/lib/shopify.ts` 新增 `lookupShopifyProduct`（found／not-found／unavailable）；`getShopifyProduct`、`getShopifyProductByHandle` 行為不變（讀不到都回 null）。
  - `src/lib/servedDocument.ts`：`articlePageState` 改名 `lookupPageState`，文章頁與商品頁共用。
  - `src/pages/product/page.tsx`：第一份 HTML 不再由瀏覽器改 robots；伺服器回 200 而瀏覽器讀不到時顯示「商品暫時無法載入」與重新載入按鈕；只在站內換頁到確定不存在的商品時設 noindex。
- 驗證（本機）：`tests/product-lookup.test.ts` 5 項；typecheck、Vitest 859 項、build、`verify:content` 通過。本機 dev server（沒有 middleware，任何網址回 200）：直接開修護組商品頁正常顯示、`index,follow`；直接開不存在的 `/product/1` 顯示「商品暫時無法載入」、`index,follow`；從全部商品站內換頁到 `/product/2` 顯示「找不到該商品」、`noindex,nofollow`。
- 合併與部署：PR #192 合併為 `aab69ed`（CI 通過；Codex 審查沒有意見），合併後約 30 秒正式站換成新版 JS。
- 正式站驗證（Chrome，2026-11-28）：修護組商品頁正常顯示、robots `index,follow`。
- Search Console：修護組商品頁、`/blog/period-cleansing-pad-change`、`/blog/intimate-shaving-razor-guide` 三頁即時測試都是「網址可供 Google 使用／網頁可以建立索引」（商品頁含產品摘要、商家資訊、導覽標記各 1 項有效），都已按「要求建立索引」，回覆「已將網址加入優先檢索佇列」。
- 未驗證：Google 何時重新檢索、三頁何時從「已由 noindex 標記排除」移到已收錄；「Google 轉譯時讀不到商品」是推斷，沒有直接證實。

## GA4 排除內部流量（2026-11-25，PR #189／#190 已上線）

- 店主要求排除內部流量。設定前 11/18–11/25 的報表：30 個工作階段、14 位使用者，直接流量佔 80%，多數可能是店主與自動化驗證的造訪；這段已收的資料不會被回溯排除。
- **GA4 後台（已生效）**：資料串流「LUCISSI CARE 網站」→ 設定代碼設定 → 定義內部流量，新增規則「Owner network 2026-11-25」：IP `220.132.8.45/32`（當時這台 Mac 的對外 IPv4，取自 ipify；沒有 IPv6），traffic_type=internal。Google 代碼已升級成 Tag Manager 容器 `GTM-NWQ7T6L7`，規則要按「Submit」發布才會生效，已發布為容器版本 2。資料篩選器「Internal Traffic」（排除 traffic_type=internal）已由「測試」改為「啟用」。
- 已驗證：發布後重新下載 `gtag/js?id=G-8HKZRE72SY` 已含 `__ogt_ip_mark`；以 Chrome 開正式站 `/terms`，送出的 `g/collect` 帶 `tt=internal`（發布前同樣的請求沒有 `tt`）。即時報表「測試資料篩選器名稱」的值清單當時沒有出現，因此沒有在 GA 報表端確認被排除。
- 限制：IP 會換（HiNet 撥接重連），手機網路也不在規則內。IP 改變後要回到同一頁更新規則並再發布一次。
- **裝置標記（PR #189 已上線）**：`src/lib/analytics.ts` 加入 `?ga_internal=1`，在這個瀏覽器的 localStorage（`lucissi_ga_internal`）記住標記，之後 config 帶 `traffic_type: 'internal'`；`?ga_internal=0` 取消。用來補手機或 IP 變動。`tests/analytics.test.ts` 新增 3 項測試。
- **i18next 升級（PR #190 已上線）**：#189 的 CI 因 `npm audit` 新通報 GHSA-6jcc-5g8w-32mx（i18next <26.3.4，moderate DoS）失敗，與本變更無關；店主選擇先修。`i18next` 25.4.1 → 26.7.2，`react-i18next` 留 15.7.4（peer >=23.4.0）。站內只掛 `I18nextProvider`，沒有元件呼叫 `t()`。本機 typecheck、Vitest 851 項、build、verify:content、audit 0 個漏洞；本機 Chrome 連不到 `vite preview`，改以正式站補驗。
- 上線驗證（2026-11-25）：#190 合併 `5be332f`、#189 更新分支後 CI 通過並合併 `3b23f57`，main CI 通過。正式站約 40 秒後換成含 `lucissi_ga_internal` 的新 bundle。以 Chrome 開 `https://lucissicare.com/?ga_internal=1`：localStorage 為 1、dataLayer config 帶 `traffic_type: internal`；轉到 `/products`（12 個商品連結）後 page_view、scroll 皆帶 `tt=internal`；`/faq` 主控台沒有網站錯誤。這個 Chrome 已被標記為內部。
- 待店主：在手機（和其他常用瀏覽器）各開一次 `https://lucissicare.com/?ga_internal=1`。

## Google 建議：商品結構化資料缺少送達時間（2026-11-23，PR 待合併）

- 來源：Google Search Console 2026-11-23 信件「Merchant listings structured data issues」：`offers.shippingDetails` 缺少 `deliveryTime`（非重大問題）。同日另一封「Product snippets」建議補 `aggregateRating`、`review`；商品頁沒有顯示評論，依 Google 規定不可只在結構化資料裡加，故不處理。
- 修正：`src/lib/structuredData.ts` 的 `shippingDetails` 加上 `deliveryTime`（`ShippingDeliveryTime`：週一至週五為工作天、處理 0–1 天、運送 1–2 天），與 `src/domain/shippingMethods.ts` 的出貨與送達說明一致；伺服器 head 與商品頁共用同一函式。
- 驗證（本機）：`tests/middleware.test.ts` 新增送達時間測試；typecheck、Vitest 851 項、build、`verify:content` 通過。尚未上線，Search Console 需重新檢索後才會更新。
- 同次檢查：lucissicare.com 的「已重新導向的網頁」來自 lucissi.com 連到 `/search?category=…`（308 轉到 `/products?category=…`）；已在 LUCISSI_website PR #170 改為直接連 `/products`。sitemap 55 個網址皆為 200。

## 部署後舊分頁點進其他頁面出現「頁面載入發生異常」（2026-11-23，PR #186 已上線）

- 回報：店主 2026-11-23 回報「點擊進去看到錯誤」（沒有附畫面）。
- 檢查（正式站，Chrome）：重新開首頁後點全部商品、三個分類、LUCISSI Talk 與頁尾各頁，都沒有出現錯誤頁。
- 推測原因（與回報吻合但未直接證實）：每次部署後前一版的 JS 分塊回 404（例：`/assets/index-DoMpwZSl.js` 在下一次部署後 404）。部署前就開著的分頁換頁時載入不到新頁面的程式，Error Boundary 顯示「頁面載入發生異常」，按「重新嘗試」也無效（`lazy()` 會記住失敗結果）。11/22–11/23 部署了十幾次，開著的分頁很容易碰到。
- 修正（程式碼）：
  - 新增 `src/lib/staleChunk.ts`：辨識 Chrome、Firefox、Safari 的動態 import 失敗訊息與 Vite 預載 CSS 失敗；重新載入一次，以 sessionStorage 記錄時間，30 秒內不再重載（避免無限循環）；無法使用 sessionStorage 時不重載、顯示錯誤頁。
  - `ErrorBoundary`：這類錯誤改為顯示「網站已更新，正在重新載入…」並重載，不回報 Sentry。
  - `src/main.tsx`：監聽 `vite:preloadError`，同樣重載一次。
- 驗證（本機）：`tests/stale-chunk.test.ts` 4 項；typecheck、Vitest 850 項、build、`verify:content` 通過。正式版 build 以 `vite preview` 模擬部署：開首頁後刪掉條款頁的分塊，點頁尾「條款和協議」→ 頁面自動重新載入一次（navigation type 為 reload）；因模擬中檔案仍不存在，重載後顯示錯誤頁而沒有無限重載。
- 另一個做法（未做）：Vercel 的 Skew Protection 可讓舊分頁繼續取得舊版檔案，屬專案設定與方案功能，需店主決定。
- 合併與部署：PR #186 合併為 `80ed550`（CI 通過；Codex 審查在合併後完成，沒有意見），Vercel Production 部署成功，正式站 JS 含新程式。
- 正式站驗證（Chrome，2026-11-23）：開首頁後點全部商品、LUCISSI Talk、條款和協議、常見問題，都沒有錯誤頁，console 沒有錯誤。「部署後舊分頁自動重載」要等下一次部署後、用部署前開著的分頁才能在正式站看到，目前只在本機模擬驗證過。
- 未確認：店主看到的錯誤是否就是這個原因，需店主確認畫面或錯誤追蹤碼。

## Bing 建議：標題、說明與內容不足（2026-11-23，PR #184 已上線）

- Bing Webmaster Tools 建議（2026-11-23 02:40 讀取，各項列出的頁面）：
  - 說明過短（8 頁）：`/`、`/products`、`/customer-service`、`/brand-story`、`/promotion`、`/order-status`（含 `?source=shopify`）、`/terms`。
  - 說明重複（5 頁）：都是舊的全站預設說明「LUCISSI CARE 是 LUCISSI 的日常照護系列：私密保養…」——首頁與 `/order-status` 至今仍共用。
  - 標題過短（4 頁）：`/order-status?source=shopify`、`/products`、`/customer-service`、`/brand-story`。
  - 標題重複（4 頁）：`/`、`/terms`、`/order-status`、`/promotion` 列出 11/17 前的舊標題，現行標題已各不相同（舊掃描）。
  - 內容不足（3 頁）：`/promotion`、`/terms`、`/order-status`；伺服器 HTML 的本文只有 49–60 字（標題與一句說明），內容要等 JavaScript 執行後才出現。
- 修正（程式碼）：
  - `src/lib/seo.ts`：10 個固定頁加上 `seoTitle`（例：「客服中心｜訂單、配送與退換貨問題聯絡方式」），並讓固定頁真的使用 `seoTitle`（原本只有商品列表與文章列表會用）。說明改寫為 59–91 字，內容依各頁實際文字（不寫頁面沒有的承諾）。
  - 首頁說明（`SITE_DESCRIPTION`，`index.html` 同步）改為「…提供私密處清潔保養、無痕內褲、純棉內褲與生理褲等貼身用品，並在 LUCISSI Talk 分享…」；全部商品說明列出慕斯、濕巾、凝膠、噴霧、內褲與生理褲。
  - 不收錄的頁面（會員、登入、訂單查詢等）改用各自的說明，不再與首頁共用。
  - `middleware.ts`：固定頁的伺服器 HTML 附上常用頁面連結（全部商品、LUCISSI Talk、優惠活動、常見問題、退換貨說明、客服中心、隱私權政策、條款和協議，不含本頁）。
  - `/order-status` 是 noindex，Bing 列出的「內容不足／標題過短」不處理；`/brand-story` 會 308 轉到 `/about`，改的是 `/about`。
- 驗證（本機）：`tests/middleware.test.ts` 新增可收錄頁面標題至少 20 字、說明至少 50 字，以及不收錄頁面不用首頁說明；typecheck、Vitest 846 項、build、`verify:content` 通過。本機 dev server 13 頁的分頁標題、說明與 robots 皆為新值。
- 合併與部署：PR #184 合併為 `6c95120`（CI 通過，Codex 審查沒有意見），Vercel Production 部署成功。
- 正式站驗證（bingbot UA 取伺服器 HTML，2026-11-23）：首頁、全部商品、客服中心、關於我們、優惠活動、條款和協議、常見問題皆為新標題（29–37 字）與新說明（76–91 字）、`index,follow`；固定頁伺服器 HTML 本文 145–161 字並含 8–9 個站內連結（原本 49–60 字、沒有連結）；`/order-status` 為 noindex、使用自己的說明。
- IndexNow：`npm run submit:indexnow` 送出 sitemap 的 55 個網址，Bing 回 200（2026-11-23）。
- 未確認：Bing 何時重新檢索、建議何時消失；之後到 Bing Webmaster Tools 的建議頁確認。

## 剛上架的文章仍被 Google 判為 noindex：第一份 HTML 改由伺服器決定 robots（2026-11-23，PR #182 已上線）

- 發現（Search Console 網址檢查，2026-11-23 約 01:40）：14 篇文章中 11 篇已建立索引；3 篇「已由 noindex 標記排除」：
  - 無痕內褲：最後檢索 11/22 18:11，早於 PR #174 修正，屬舊問題。
  - 除毛：最後檢索 11/23 00:59；生理期清潔：最後檢索 11/23 01:31。兩次都在 PR #174 合併部署（00:23）之後、文章上架與要求建立索引後幾分鐘，仍偵測到 robots meta 的 noindex。
  - 同一時間以 Googlebot UA 抓伺服器 HTML 為 `index,follow`；即時測試（無痕內褲、生理期清潔）回報「網址可供 Google 使用」。
- 推測原因（未證實）：Google 轉譯時瀏覽器端的 Storefront 文章查詢有回應但沒有這篇文章，PR #174 會判為 not-found 並設 noindex（PR #174 列為未處理的情況）。直接查 Storefront 回應為 `cf-cache-status: DYNAMIC`，沒有 CDN 快取；兩次檢索時間都剛好有文件 PR 正在重新部署，是否相關未驗證。
- 修正（程式碼）：新增 `src/lib/servedDocument.ts`。
  - 記錄伺服器送出的第一份文件網址，換頁時（`applyRouteSeo`）清除。
  - 以 Navigation Timing 的 `responseStatus` 取得那份文件的狀態碼。
  - 文章頁：第一份文件不再由瀏覽器改 robots（找不到的文章 middleware 已回 404＋noindex）。伺服器回 200 而瀏覽器查不到時，顯示「文章暫時無法載入」與重新載入按鈕。
  - 只有站內換頁到確定不存在的文章才由瀏覽器設 noindex。
  - `applyRouteSeo` 第一次載入時若伺服器的 robots 含 noindex，就保留，不放寬成路由預設的 `index,follow`（Codex 審查意見：直接開不存在的文章時，原本路由預設會蓋掉 middleware 的 noindex）。
- 驗證（本機）：
  - `tests/served-document.test.ts` 4 項、`tests/document-meta.test.ts` 新增 2 項；typecheck、Vitest 845 項、build、`verify:content` 通過。
  - 本機 dev server（沒有 middleware，任何網址都回 200，等同「伺服器確認、瀏覽器查不到」）：直接開不存在的文章顯示暫時無法載入、robots 維持 `index,follow`；站內換頁到不存在的文章顯示找不到、robots `noindex,nofollow`；直接開生理期清潔文章正常顯示、`index,follow`，console 沒有錯誤。
- 合併與部署：PR #182 合併為 `c3e9999`，Vercel Production 部署成功（2026-11-23 02:17）；正式站 JS 含新程式。Codex 唯一意見（第一次載入時路由預設 robots 會蓋掉伺服器的 noindex）已在合併前修正並關閉。
- 正式站驗證（2026-11-23 約 02:18）：
  - Googlebot UA 抓伺服器 HTML：無痕內褲、除毛、生理期清潔皆 200＋`index,follow`；`/blog/no-such-article-xyz` 404＋`noindex,nofollow`。
  - Chrome 轉譯後：不存在的文章顯示「找不到該專欄文章」、robots 維持 `noindex,nofollow`（狀態碼 404）；生理期清潔文章正常顯示、`index,follow`；console 沒有錯誤。
  - 「伺服器回 200 而瀏覽器查不到」的情況正式站無法重現，只在本機驗證過。
- 重新要求建立索引（2026-11-23 02:18–02:21）：無痕內褲、除毛、生理期清潔三篇的即時測試都是「網址可供 Google 使用／網頁可以建立索引」（導覽標記 1 項有效），按「要求建立索引」都回覆「已將網址加入優先檢索佇列」。實際何時收錄未知。
- 之後檢查：約 2026-11-25 再看這 3 篇的網址檢查是否變成「已建立索引」；之後上架新文章時，若網址檢查又出現 noindex，記下檢索時間與當時是否正在部署。

## 新文章：生理期私密處怎麼清潔、衛生棉多久換（2026-11-23 上架）

- 依[關鍵字研究](seo/2026-11-keyword-research.md)第 7 節第 8 題撰寫（生理期可以用私密處清潔嗎；搜尋量未測）。2026-11-23 重新查詢自動完成：「月經來可以用私密處清潔嗎」「可以用濕紙巾擦私密處嗎」沒有建議，「衛生棉多久換一次」有多個建議（含「生理期剛來」），所以 SEO 標題以「衛生棉多久換一次」開頭。搜尋量仍未量測。草稿與 Shopify 欄位在 `docs/shopify/articles/2026-11-23-period-cleansing-pad-change.html`，handle `period-cleansing-pad-change`，標籤「健康知識、私密護理、公開」（生理期照護入口）。
- 與〈私密處清潔產品怎麼挑〉分工：該文比較劑型與每天使用；本篇只寫生理期更換頻率、經期清洗、濕巾使用時機與就醫時機，並互相連結。
- 依據（2026-11-23 以原文核對）：臺大醫院健康電子報 2025-05（白天約每 2～4 小時換、量大 1～2 小時）、FDA 衛生棉／棉條／月亮杯三頁、衛福部（食藥署）棉條 4～8 小時、美國女性健康辦公室〈Douching〉、ACOG FAQ190、英國 PCDS〈Vulval care〉、NHS〈Heavy periods〉。國健署相關頁面本次無法讀取，沒有引用；臺北榮總〈月經期間的保健〉無法讀取，未引用。
- 來源差異照實處理：臺大說量大時 1～2 小時換是可以的調整，NHS 把「每 1～2 小時就要換」列為經血過多徵象，文中區分「為了舒適勤換」與「經血量多、不得不每 1～2 小時換」，後者即使只在最多的一兩天也算量多，就醫時機照 NHS 列出的條件寫（依 Codex 審查意見修正，原本誤寫成「整個經期都這樣才看醫師」）。ACOG、PCDS 不建議用濕紙巾擦外陰，本店販售濕巾，文中照實寫並只建議外出臨時備用；濕巾商品頁沒有標示是否含香料，文中註明。
- 圖片：Codex CLI 0.163.0 內建生圖各 1 張（打開的玫瑰色收納包，內有獨立包裝衛生棉、濕巾小包與備用棉質內褲；無人物、無血、無文字），裁成 `public/images/talk/*-period-cleansing.*`，提示詞與 sha256 在 `creative/talk-v1/manifest.json`；`editorialImages.ts` 預先登記 handle。Vitest 839 項、build、`verify:content` 通過。
- 上架（正式設定）：店主 2026-11-23 回覆「照草稿上架」。PR #179 合併（`cf684b2`，圖片上線；Codex 審查唯一意見為就醫時機寫法，已修正並關閉）；在 Shopify「SAENGAK Talk」建立文章 635298119747，公開時間 2026-11-23 01:21（UTC+8），做法與前幾篇相同。
- 回讀（Storefront API）：標題、SEO 標題與說明、摘要完全一致；內文正規化空白後一致；標籤：健康知識、公開、私密護理。
- 正式站驗證：Googlebot 取得 `<title>`「衛生棉多久換一次？生理期私密處怎麼清潔、可以用濕巾嗎｜LUCISSI CARE」、robots `index,follow`、canonical、og:image `share-period-cleansing.jpg` 與描述性 alt、BlogPosting；facebookexternalhit 取得相同 og:title／og:image；五張圖檔都回 200。Chrome 打開文章頁：主圖、8 個小節、9 筆查核來源、濕巾／慕斯／生理褲商品連結與相關文章連結正常，修正後的就醫時機文字已上線，標籤 #健康知識、#私密護理，作者 LUCISSI CARE 編輯團隊，重新整理後沒有 console 錯誤。
- sitemap 與索引：PR #180（`4f76edb`）合併重新部署後，sitemap 共 55 個網址並列入本文；`npm run submit:indexnow` 送出 55 個網址，Bing 回 200（之前一次分支名稱衝突、文件 PR 沒建立時已先送出 54 個網址，不含本文，無害）；Search Console 網址檢查顯示「網址不在 Google 中（Google 不知道此網址）」，按「要求建立索引」一次就成功，回覆「已將網址加入優先檢索佇列」（2026-11-23）。
- 未驗證：Google 與 Bing 實際收錄時間。

## 新文章：私密處除毛可以自己來嗎（2026-11-23 上架）

- 依[關鍵字研究](seo/2026-11-keyword-research.md)第 7 節第 7 題撰寫：主要關鍵字「私密處除毛」（搜尋趨勢 88，Keyword Planner 無資料）、「私密處除毛刀」，回答自動完成的「私密處除毛後悔」「私密處除毛毛囊炎」「私密處除毛刀怎麼用」，並比較除毛膏、蜜蠟、雷射（2026-11-23 重新查詢）。草稿與 Shopify 欄位在 `docs/shopify/articles/2026-11-23-intimate-shaving-razor-guide.html`，handle `intimate-shaving-razor-guide`，標籤「健康知識、私密護理、選購指南、公開」。
- 重點：除毛沒有健康上的必要；可以只修比基尼線；為什麼有人後悔（受傷、內生、長得快、毛囊炎）；除毛方式比較；皮膚科建議的刮毛步驟（站著、溫水軟化、刮毛霜、順毛流、不刮太貼、每刮沖刀片、刮後無香料保濕、不共用）；事後清潔與刀具保存（5～7 次換刀片、放乾燥處）；停手與就醫時機。
- 依據（2026-11-23 以原文核對）：美國皮膚科醫學會〈7 ways to prevent injuries while trimming pubic hair〉〈How to shave〉、Truesdale 2017 JAMA Dermatology（PubMed 摘要：修整者 25.6% 受傷、1.4% 需就醫）、Cleveland Clinic〈Ingrown Pubic Hair〉、NHS〈Ingrown hairs〉、Nemours KidsHealth（移除陰毛沒有已知健康好處）、台北長庚皮膚科〈淺談除毛〉、萬芳醫院皮膚科新聞稿（2024-08-27）。「先剪短長毛」「不要刮有傷口處」沒有找到權威來源：前者不寫，後者只引用商品頁說明。FDA 除毛膏頁面目前 404、NHS 毛囊炎頁面已不存在，均未引用。
- 依健康文案規則不寫毛囊炎或內生毛髮的用藥與處理方法。
- 商品資料限制：除毛刀商品頁沒有刀片可否更換、刀片數量或材質；文中只寫護網刀頭、比基尼線外部修整、保護蓋與商品頁的使用清潔說明。封面圖的除毛刀是生成示意，不是商品實拍，草稿已註明。
- 圖片：Codex CLI 0.163.0 內建生圖各 1 張（浴室木層板上的粉色除毛刀、保護蓋、刮毛泡沫、圓頭剪刀與毛巾；無人物、無皮膚、無文字），裁成 `public/images/talk/*-intimate-shaving.*`，提示詞與 sha256 在 `creative/talk-v1/manifest.json`；`editorialImages.ts` 預先登記 handle。Vitest 839 項、build、`verify:content` 通過。
- 上架（正式設定）：店主 2026-11-23 回覆「照草稿上架」。PR #176 合併（`1106cc6`，圖片上線；Codex 審查完成、沒有問題）；在 Shopify「SAENGAK Talk」建立文章 635298086979，公開時間 2026-11-23 00:53（UTC+8），做法與前幾篇相同。
- 回讀（Storefront API）：標題、SEO 標題與說明、摘要完全一致；內文正規化空白後一致；標籤：健康知識、公開、私密護理、選購指南。
- 正式站驗證：Googlebot 取得 `<title>`「私密處除毛可以自己來嗎？除毛刀步驟、毛囊炎與事後清潔｜LUCISSI CARE」、robots `index,follow`、canonical、og:image `share-intimate-shaving.jpg` 與描述性 alt、BlogPosting；facebookexternalhit 取得相同 og:title／og:image；五張圖檔都回 200。Chrome 打開文章頁：主圖、8 個小節、比較表、步驟清單、8 筆查核來源、除毛刀商品連結與相關文章連結正常，標籤 #健康知識、#私密護理、#選購指南，作者 LUCISSI CARE 編輯團隊，重新整理後沒有 console 錯誤。
- sitemap 與索引：PR #177（`d207f85`）合併重新部署後，sitemap 共 54 個網址並列入本文；`npm run submit:indexnow` 送出 54 個網址，Bing 回 200；Search Console 網址檢查顯示「網址不在 Google 中（Google 不知道此網址）」，按「要求建立索引」一次就成功，回覆「已將網址加入優先檢索佇列」（2026-11-23）。
- 未驗證：Google 與 Bing 實際收錄時間。

## 新文章：純棉內褲和冰絲內褲哪個好（2026-11-22 上架）

- 依[關鍵字研究](seo/2026-11-keyword-research.md)第 7 節第 6 題撰寫：主要關鍵字「純棉內褲」（1k–10k／月）、「冰絲內褲」（100–1k），回答自動完成的「冰絲內褲缺點」「冰絲內褲好嗎」「純棉內褲好處」「冰絲是什麼材質」（2026-11-22 重新查詢）。草稿與 Shopify 欄位在 `docs/shopify/articles/2026-11-22-cotton-vs-ice-silk-underwear.html`，handle `cotton-vs-ice-silk-underwear`，標籤「選購指南、生活美學、公開」。
- 重點：冰絲是商品名不是纖維名，要看吊牌纖維成分；冰絲涼感只維持幾秒到幾分鐘；日常、敏感肌偏向整件純棉，合身衣物可輪替冰絲／無痕並挑棉底襠；運動流汗則重點在盡快換下。
- 依據（2026-11-22 以原文核對）：Cleveland Clinic〈5 Underwear Tips〉〈Vulvar Dermatitis〉、美國女性健康辦公室〈Vaginal yeast infections〉、新華網轉載《科技日報》冰絲報導（中國來源，文中標明）、衛福部（國健署資料）涼感 Q-max 說明、標準檢驗局〈服飾標示基準〉與纖維名稱例示表（沒有「冰絲」）。兩個建議看似不同（女性健康辦公室：至少棉質底襠；Cleveland Clinic：小塊棉底襠不能取代全棉），文中照實並列。康健雜誌、北榮 ihealth 頁面本次無法以程式讀取原文，沒有引用；洗衣精柔軟精對機能布料的說法沒有權威來源，不寫。
- 商品資料限制：冰絲 3 款商品頁沒有纖維成分、底襠材質與涼感數字；純棉款只標示「純棉雙層底襠」（或「純棉無縫」），沒有整件纖維比例。文中照實寫。純棉款商品標籤有「抗菌內褲」，但商品說明沒有依據，文中不寫。後續：店主若能從吊牌補上纖維成分，商品頁與文章都可更新。
- 圖片：Codex CLI 0.163.0 內建生圖各 1 張（木托盤上並排的白色純棉三角褲與淺綠色無痕三角褲、棉花枝與冰水；無人物、無文字），裁成 `public/images/talk/*-cotton-vs-ice-silk.*`，提示詞與 sha256 在 `creative/talk-v1/manifest.json`；`editorialImages.ts` 預先登記 handle。Vitest 833 項、build、`verify:content` 通過。
- 上架（正式設定）：店主 2026-11-22 回覆「照草稿上架」。PR #171 合併（`518e65b`，圖片上線；Codex 審查完成、沒有問題）；在 Shopify「SAENGAK Talk」建立文章 635297955907，公開時間 2026-11-22 23:55（UTC+8），做法與前幾篇相同。
- 回讀（Storefront API）：標題、SEO 標題與說明、摘要完全一致；內文正規化空白後一致；標籤：公開、生活美學、選購指南。
- 正式站驗證：Googlebot 取得 `<title>`「純棉內褲和冰絲內褲哪個好？冰絲是什麼材質、有什麼缺點｜LUCISSI CARE」、robots `index,follow`、canonical、og:image `share-cotton-vs-ice-silk.jpg` 與描述性 alt、BlogPosting；facebookexternalhit 取得相同 og:title／og:image；五張圖檔都回 200。Chrome 打開文章頁：主圖、9 個小節、對照表、7 筆查核來源與 7 個商品連結正常，標籤 #生活美學、#選購指南，作者 LUCISSI CARE 編輯團隊，重新整理後沒有 console 錯誤。
- sitemap 與索引：PR #172（`bf4bb04`）合併重新部署後，sitemap 共 53 個網址並列入本文；`npm run submit:indexnow` 送出 53 個網址，Bing 回 200。
- Search Console：第一次「要求建立索引」（2026-11-22 23:58）被拒絕，即時測試回報「已由 noindex 標記排除」。測試頁的轉譯結果是文章頁「找不到」狀態：標題變成通用的「LUCISSI Talk 私密對話」、robots `noindex,nofollow`；同一時間以 Googlebot UA 抓伺服器 HTML 是 `index,follow`。原因：`src/pages/blog/page.tsx` 在瀏覽器端讀不到文章時會把 robots 改成 noindex，而 Google 轉譯當下瀏覽器端的 Storefront 查詢沒有取得本文（為什麼沒取得未查明；當時 PR #172 正在部署，可能有關，未驗證）。2026-11-23 00:00 重新即時測試通過（「網頁可以建立索引」、導覽標記 1 項有效），再次要求建立索引，回覆「已將網址加入優先檢索佇列」。
- 風險與修正：原本只要 Google 轉譯時 Storefront 查詢失敗或逾時，文章頁就會在瀏覽器端變成 noindex，即使文章存在。修正在 PR #174（2026-11-23 合併 `c77aa65`，已部署；Codex 審查唯一意見為文件同步，已處理並關閉）。正式站驗證：新版文章頁程式已上線，冰絲文章為 `index,follow`，不存在的文章為 `noindex,nofollow`，沒有 console 錯誤；正式站沒有模擬 Shopify 斷線，那部分只在本機驗證過。原修正內容：新增 `lookupShopifyArticleByHandle` 回傳 found／not-found／unavailable，規則與 middleware `articleHead` 相同（Shopify 有回應才能斷定不存在）；文章頁只在 not-found 時設 noindex，unavailable 時顯示「文章暫時無法載入」與重新載入按鈕、robots 不變。驗證：`tests/article-lookup.test.ts` 6 項；本機 dev server 把 Shopify 網域指向無法連線的位址時，文章頁顯示暫時無法載入且 robots 維持 `index,follow`、重新載入會重試、站內精選文章照常顯示；正常連線時不存在的文章為 `noindex,nofollow`、存在的文章為 `index,follow`。typecheck、Vitest 839 項、build、`verify:content` 通過。未處理：Shopify 回應成功但內容過期（剛發布的文章還沒出現在回應裡）仍會被判為 not-found；這種情況是否發生過未驗證。
- 未驗證：Google 與 Bing 實際收錄時間。

## 新文章：私密處癢要看什麼科（2026-11-22 上架）

- 依[關鍵字研究](seo/2026-11-keyword-research.md)第 7 節第 5 題撰寫：主要關鍵字「私密處癢」「外陰搔癢」（各 1k–10k／月），回答自動完成的「私密處癢要看什麼科」（2026-11-22 重新查詢；「私密處癢看皮膚科」沒有自動完成建議）。草稿與 Shopify 欄位在 `docs/shopify/articles/2026-11-22-intimate-itch-which-doctor.html`，handle `intimate-itch-which-doctor`，標籤「健康知識、私密護理、公開」（與其他健康文章相同）。
- 與現有回診文章 `recurrent-intimate-discomfort-follow-up`（SEO 標題「私密處反覆不適要看什麼科？」）分工：本篇寫第一次癢（看哪一科、何時就醫、看診前記什麼），回診文章寫復發後怎麼回診，兩篇互相連結。兩篇都含「看什麼科」，上架後在 Search Console 觀察是否互搶同一查詢；這是判斷，尚未驗證。
- 依據（2026-11-22 以原文核對）：臺北榮總家庭醫學部〈私密處癢怎麼辦？淺談女性陰部搔癢〉（《榮總人》2024 第 483 期 PDF）、臺大醫院婦產部〈認識白帶與外陰搔癢〉（網頁更新 2026-11-19）、Cleveland Clinic〈Vulvar Dermatitis〉（2026-02-13）、ACOG FAQ028〈Vaginitis〉（2025-12）。兩家醫院衛教都建議婦產科或家醫科，都沒有提皮膚科；文中照實寫，只建議若醫師判斷是皮膚問題可詢問轉介。NHS〈Itchy vagina〉與 Cleveland Clinic〈vaginal itching〉原網址已 404；CDC 念珠菌治療指引本次抓取失敗，沒有引用。
- 依健康文案規則不寫止癢方法、藥膏推薦或自我診斷，也不放任何商品。
- 圖片：Codex CLI 0.163.0 內建生圖各 1 張（玄關木桌上的托特包、筆記本、鑰匙、外套與水，準備出門看診；無人物、無藥品、無文字），裁成 `public/images/talk/*-itch-which-doctor.*`，提示詞與 sha256 在 `creative/talk-v1/manifest.json`；`editorialImages.ts` 預先登記 handle，Shopify 文章建立前不會被用到。Vitest 833 項、build、`verify:content` 通過。
- 上架（正式設定）：店主 2026-11-22 回覆「照草稿上架」。PR #168 合併（`f5ff57c`，圖片上線；Codex 審查完成、沒有問題）；在 Shopify「SAENGAK Talk」建立文章 635297890371，公開時間 2026-11-22 23:34（UTC+8），做法與前三篇相同（雜湊比對過的 JSON 檔、HTML 模式寫入內文與摘要、挑選器加標籤）。
- 回讀（Storefront API）：標題、SEO 標題與說明、摘要完全一致；內文正規化空白後一致；標籤：健康知識、公開、私密護理。
- 正式站驗證：Googlebot 取得 `<title>`「私密處癢要看什麼科？外陰搔癢何時該就醫、看診前先記什麼｜LUCISSI CARE」、robots `index,follow`、canonical、og:image `share-itch-which-doctor.jpg` 與描述性 alt、BlogPosting；facebookexternalhit 取得相同 og:title／og:image；五張圖檔都回 200。Chrome 打開文章頁：主圖、8 個小節、查核來源與 3 個內部文章連結正常，標籤 #健康知識、#私密護理，作者 LUCISSI CARE 編輯團隊，重新整理後沒有 console 錯誤。
- sitemap 與索引：PR #169（`522e6fa`）合併重新部署後，sitemap 共 52 個網址並列入本文（含主圖與預覽圖）；`npm run submit:indexnow` 送出 52 個網址，Bing 回 200；Search Console 網址檢查顯示「網址不在 Google 中（Google 不知道此網址）」，已按「要求建立索引」，回覆「已將網址加入優先檢索佇列」（2026-11-22）。
- 未驗證：Google 與 Bing 實際收錄時間；本文與回診文章是否互搶「看什麼科」查詢，要等 Search Console 有曝光資料（預定 2026-12-16 前後回測）。

## 新文章：安全褲還要穿內褲嗎（2026-11-22 上架）

- 依[關鍵字研究](seo/2026-11-keyword-research.md)第 7 節第 4 題撰寫：主要關鍵字「安全褲」（1k–10k／月）、「安全褲推薦」（100–1k），回答自動完成的「安全褲還要穿內褲嗎」「安全褲要穿內褲嗎」「安全褲可以當內褲穿嗎」「安全褲可以單穿嗎」（2026-11-22 重新查詢）。草稿與 Shopify 欄位在 `docs/shopify/articles/2026-11-22-safety-shorts-underwear.html`，handle `safety-shorts-underwear`，標籤「選購指南、生活美學、公開」（會出現在舒適內搭入口）。
- 重點：能不能單穿先看褲底有沒有貼身底襠；貼身那層照內褲原則（純棉、每天換），大腿外層防摩擦選貼身、吸濕排汗的布料，兩者分工。
- 依據：Cleveland Clinic〈5 Underwear Tips To Avoid Problems Down There〉（2025-03-19）、〈8 Tips To Prevent Chafing〉（2025-07-24）；2026-11-22 以網頁原文核對。兩篇對棉的看法看似相反（貼身建議純棉；流汗多時防摩擦建議避開厚重棉布），文中照實寫出並說明是不同部位。兩篇都沒有談「內褲外再加一層短褲」，文中的疊穿建議標示為依原則推論。
- 商品敘述只用 Storefront 上的商品資料。「冰絲無痕平口安全褲」現行商品頁沒有纖維成分與底襠材質（2026-10-19 快照的「雙層純棉底襠」重點已不在現行 metafield），文中照實寫「商品頁沒有標示」，建議在意材質者內搭純棉內褲；商品標籤「涼感防磨」未在說明出現，文中不寫防磨。
- 檢查：`verify-public-content.mjs` 通過，沒有治療、改善、止癢、抗菌等用語。圖片：Codex CLI 0.163.0 內建生圖各 1 張，裁成 `public/images/talk/*-safety-shorts.*`，提示詞與 sha256 在 `creative/talk-v1/manifest.json`；`editorialImages.ts` 預先登記 handle，Shopify 文章建立前不會被用到。typecheck、Vitest 833 項通過。
- 上架（正式設定）：店主 2026-11-22 回覆「照草稿上架」。PR #165 合併（`7d14cbe`，圖片上線）；在 Shopify「SAENGAK Talk」建立文章 635297660995，公開時間 2026-11-22 21:09（UTC+8），做法與前兩篇相同（雜湊比對過的 JSON 檔、HTML 模式寫入內文與摘要、挑選器加標籤）。
- 回讀（Storefront API）：標題、SEO 標題與說明、摘要完全一致；內文正規化空白後一致；標籤：公開、生活美學、選購指南。
- 正式站驗證：Googlebot 取得 `<title>`「安全褲還要穿內褲嗎？可以單穿嗎、平口冰絲安全褲怎麼選｜LUCISSI CARE」、robots `index,follow`、canonical、og:image `share-safety-shorts.jpg` 與描述性 alt、BlogPosting；facebookexternalhit 取得相同 og:title／og:image；五張圖檔都回 200。Chrome 打開文章頁：主圖、對照表與內部連結正常，標籤 #生活美學、#選購指南，作者 LUCISSI CARE 編輯團隊，沒有 console 錯誤。
- sitemap 與索引：sitemap 在建置時產生，文章建立時正式站仍是 50 個網址；PR #166 合併（`8714db8`）重新部署後，`sitemap.xml` 列出本文、共 51 個網址。`npm run submit:indexnow` 送出 51 個網址，Bing 回 200。Search Console：文章為「Google 無法辨識這個網址」，按「要求建立索引」後出現「已要求建立索引」；平口安全褲商品頁 `/product/7811245015107` 已收錄（產品摘要與商家資訊各 1 個有效項目），內容未變，未重送。
- 未驗證：Google 與 Bing 實際收錄時間。

## 新文章：生理褲是什麼（2026-11-22 上架）

- 依[關鍵字研究](seo/2026-11-keyword-research.md)第 7 節第 3 題撰寫：主要關鍵字「生理褲」（1k–10k／月）、「生理褲推薦」「月經內褲」（各 100–1k），回答「其他人也問了」的「生理褲還要用衛生棉嗎」「生理褲可以平常穿嗎」與自動完成的「跟一般內褲差別」「可以當內褲穿嗎」（2026-11-22 重新查詢）。草稿與 Shopify 欄位在 `docs/shopify/articles/2026-11-22-period-underwear-guide.html`，handle `period-underwear-guide`，標籤「選購指南、健康知識、公開」（會出現在舒適內搭與生理期照護入口）。
- 重點：「生理褲」常指兩種商品，搭配衛生棉的防漏生理褲，以及可單穿的吸收型月經褲；文章先分清楚再談怎麼穿、多久換、怎麼洗。避用註冊商標「月亮褲」。
- 依據：Cleveland Clinic〈What Is Period Underwear and Does It Work?〉（2022-02-07）、〈Menstrual Pads 101〉（2025-10-17）；2026-11-22 以網頁原文核對。沒有找到國健署或食藥署對衛生棉更換時數、吸收型月經褲分類的正式說明，文中不寫台灣法規分類。
- 商品敘述只用 Storefront 上的商品資料。CARE 的「純棉高腰防漏生理褲」商品頁寫「請搭配適合的生理用品使用」，屬於防漏生理褲，文中照此說明。
- 生理褲 SEO 標題修正（正式設定）：11/20 依關鍵字研究改成「純棉高腰防漏生理褲（月經內褲）前後加長防漏層」，但「月經內褲」多指可單穿的吸收型月經褲，可能讓人誤以為不用衛生棉。店主 2026-11-22 回覆「都照做」，同日在 Shopify 後台改為「純棉高腰防漏生理褲 前後加長防漏層 搭配衛生棉使用」（雜湊比對後寫入）；Storefront 回讀一致，正式站 `/product/7811057942595` 的 `<title>` 已是新標題。`docs/seo/2026-11-keyword-research.md` 第 6 節對這件商品的建議以此為準。
- 檢查：`verify-public-content.mjs` 97 條封鎖詞無命中，沒有治療、改善、止癢、抗菌等用語。圖片：Codex CLI 0.163.0 內建生圖各 1 張，裁成 `public/images/talk/*-period-underwear.*`，提示詞與 sha256 在 `creative/talk-v1/manifest.json`；`editorialImages.ts` 預先登記 handle。typecheck、Vitest 833 項、verify:content 通過。
- 上架（正式設定）：店主 2026-11-22 回覆「都照做」。PR #161 與 main 衝突（狀態文件），rebase 後合併（`60a9f6c`，圖片上線）；在 Shopify「SAENGAK Talk」建立文章 635292352579，公開時間 2026-11-22 18:23（UTC+8），做法與無痕內褲文章相同（雜湊比對過的 JSON 檔、HTML 模式寫入內文與摘要、挑選器加標籤）。
- 回讀（Storefront API）：標題、SEO 標題與說明、摘要完全一致；內文正規化空白後一致；標籤：健康知識、公開、選購指南。
- 正式站驗證：Googlebot 取得 `<title>`「生理褲是什麼？要搭配衛生棉嗎、跟一般內褲差在哪、可以平常穿嗎｜LUCISSI CARE」、robots `index,follow`、canonical、og:image `share-period-underwear.jpg` 與描述性 alt；facebookexternalhit 取得相同 og:title／og:image；五張圖檔都回 200。Chrome 打開文章頁：主圖、對照表與內部連結正常，標籤 #健康知識、#選購指南，作者 LUCISSI CARE 編輯團隊，沒有 console 錯誤。
- sitemap 與索引：PR #163 合併（`9280d5f`）後，正式站 `sitemap.xml` 列出本文、共 50 個網址；`npm run submit:indexnow` 送出 50 個網址，Bing 回 200。Search Console：文章原為「Google 無法辨識這個網址」，生理褲商品頁已收錄（產品摘要與商家資訊各 1 個有效項目）；兩者都按「要求建立索引」並出現「已要求建立索引」。
- 未驗證：Google 與 Bing 實際收錄時間、Google 何時改用生理褲商品的新標題。
## SEO 現況與 sitemap 重新提交（2026-11-22 晚）

- Search Console（`sc-domain:lucissicare.com`，Chrome 已登入）：網頁索引 7 頁已收錄、3 頁未收錄（都是「頁面會重新導向」），與早上相同。成效報表 28 天只有 11/17–11/20 的資料：曝光 18、點擊 0、平均排名 11；查詢「lucissi」14 次曝光，「私密部位異味」1 次（第一個非品牌查詢，對應 `/blog/intimate-odor-without-shame`）。曝光頁面以首頁 17 次最多；`/brand-story`（轉址到 `/about`）也有 3 次。
- Sitemap：重新提交前最後讀取 11/22、探索 45 個網址；正式站已是 49 個（三個分類頁與無痕內褲文章）。店主同意後在 Sitemaps 頁重新提交 `https://lucissicare.com/sitemap.xml`，出現「Sitemap submitted successfully」，回讀為提交與讀取日期 22 Nov 2026、成功、探索 49 個網址。
- Bing Webmaster Tools：成效 0 曝光、0 點擊。首頁建議列出描述過短或重複、標題過短或重複、內容不足。「標題重複」的 4 頁（`/`、`/terms`、`/order-status`、`/promotion`）列出的是 11/17 以前的全站預設標題「LUCISSI CARE｜LUCISSI 的日常照護系列」；以 bingbot UA 取得的現行標題與描述各不相同（`/order-status` 為 noindex），所以這項是舊掃描。其他四項建議未逐頁查看。
- 正式站：`robots.txt` 正確；首頁與兩篇新文章各有標題、robots `index,follow`。
- 未驗證：Google 何時收錄 11/22 要求建立索引的 15 個網址；Bing 何時重新掃描。約 2026-12-16 累積 28 天資料後再看成效。

## 新文章：無痕內褲缺點有哪些（2026-11-22 上架）

- 依[關鍵字研究](seo/2026-11-keyword-research.md)第 7 節第 2 題撰寫：主要關鍵字「無痕內褲」（1k–10k／月）、「無痕內褲推薦」（100–1k），回答自動完成的「無痕內褲缺點」「透氣嗎」「卡臀／卡屁」「裂開」（2026-11-22 重新查詢）。草稿與 Shopify 欄位在 `docs/shopify/articles/2026-11-22-seamless-underwear-pros-cons.html`，handle `seamless-underwear-pros-cons`，標籤「選購指南、生活美學、公開」（會出現在舒適內搭入口）。
- 依據：英國皮膚科醫學會〈Vulval skincare〉（2023-05 版）、Cleveland Clinic〈The Best Material for Underwear〉（2025-03-19）；2026-11-22 以網頁原文核對。文章照實寫出醫療衛教建議日常以純棉為主，把無痕內褲定位為合身褲裝、洋裝等穿搭用。
- 商品敘述只用 Storefront 上的商品資料（褲型、切邊、底襠、尺寸與體重範圍、照護說明）。7 件無痕／冰絲款的商品頁都沒有纖維成分，文中不寫自家商品的材質；「冰絲無痕中腰三角褲」有「純棉檔」標籤但說明沒寫，文中未採用。
- 檢查：`verify-public-content.mjs` 97 條封鎖詞無命中，沒有治療、改善、止癢、抗菌等用語。
- 圖片：Codex CLI 0.163.0 內建生圖各 1 張（預覽、主圖），裁成 `public/images/talk/*-seamless-fit.*`，提示詞與 sha256 在 `creative/talk-v1/manifest.json`；`editorialImages.ts` 預先登記 handle，Shopify 文章建立前不會被用到。typecheck、Vitest 833 項、verify:content 通過。
- 上架（正式設定）：店主 2026-11-22 回覆「照草稿上架」。先合併 PR #158（`ec61529`，圖片上線）；Chrome 的 Shopify 登入過期，店主重新登入後，在「SAENGAK Talk」（handle `care-talk`）建立文章 635292188739，公開時間 2026-11-22 18:05（UTC+8）。標題、內文、摘要、SEO 標題與說明、handle 由雜湊比對過的 JSON 檔載入（內文與摘要用編輯器的 HTML 模式寫入），標籤用挑選器加入；作者欄位為預設的「My Store 7 Admin」。
- 回讀（Storefront API）：標題、SEO 標題與說明、摘要完全一致；內文只差空白換行，正規化後一致；標籤：公開、生活美學、選購指南。
- 正式站驗證：Googlebot 取得 `<title>`「無痕內褲缺點：透氣嗎、會卡臀嗎？材質、尺寸與清洗挑選重點｜LUCISSI CARE」、robots `index,follow`、canonical、og:image `share-seamless-fit.jpg` 與描述性 alt、BlogPosting；facebookexternalhit 取得相同 og:title／og:image；五張圖檔都回 200。Chrome 打開文章頁：主圖載入、比較表與內部連結正常，標籤顯示 #生活美學、#選購指南，作者顯示 LUCISSI CARE 編輯團隊，沒有 console 錯誤。
- sitemap 與索引：PR #159 合併（`28ce4dc`）後，正式站 `sitemap.xml` 列出本文、共 49 個網址；`npm run submit:indexnow` 送出 49 個網址，Bing 回 200；Search Console 網址審查為「Google 無法辨識這個網址」，按「要求建立索引」後出現「已要求建立索引」。
- 未驗證：Google 與 Bing 實際收錄時間。

## sitemap 加入三個分類頁（2026-11-22，已上線）

- 程式碼：`src/domain/sitemap.ts` 新增 `CATEGORY_PATHS`，由 `CARE_PILLARS` 產生 `/products?category=私密保養`、`舒適內搭`、`生理期照護` 三個網址，寫法與頁面 canonical 相同（`URLSearchParams` 編碼，例如 `/products?category=%E7%A7%81%E5%AF%86%E4%BF%9D%E9%A4%8A`）。新增或改名照護入口時 sitemap 會跟著變。
- 本機驗證：typecheck、Vitest 833 項（`tests/sitemap.test.ts` 新增一項：三個網址等於 `seoForLocation` 算出的 canonical、robots 可收錄、都在 sitemap 內）、build、verify:content 通過；build 產出的 `dist/sitemap.xml` 有 48 個網址（原 45 加 3）。
- 上線：PR #155（`1e9ff74`）與 PR #156（`20b769f`）合併。部署後實測正式站 `sitemap.xml` 回 `application/xml`、48 個網址，含三個分類頁的編碼網址；以 Googlebot UA 取 `/products?category=生理期照護`，robots `index,follow`、canonical 與 sitemap 網址相同。
- Bing：執行 `npm run submit:indexnow`，送出 48 個網址，`https://www.bing.com/indexnow` 回 200。
- 未驗證：Search Console 何時重新讀取 sitemap、分類頁的「參照 Sitemap」何時出現；Google 與 Bing 實際收錄時間。

## Search Console 現況與第 2 批要求建立索引（2026-11-22）

- 11/21 20:30 的排程（`lucissicare-gsc-request-indexing`）有執行，但 Claude in Chrome 連續 5 次逾時，Search Console 沒打開，0 個網址送出，也沒開 PR。
- 11/22 店主回覆「Send now」後，以 Chrome 已登入的 Search Console（`sc-domain:lucissicare.com`）逐一網址審查並按「要求建立索引」，14 個都出現「已要求建立索引」，沒有遇到配額上限：
  - 尚未收錄（已找到但未建立索引，或 Google 無法辨識的網址）：`/blog/intimate-cleanser-how-to-choose`、`/product/7819899994179`、`/product/7828435107907`、`/product/7811057942595`、`/product/7811245015107`、`/product/7811204743235`、`/products?category=私密保養`、`/products?category=生理期照護`、`/products`。
  - 已收錄、為新標題要求重新檢索：`/community`、`/products?category=舒適內搭`、`/blog/intimate-care-trial-fatigue`、`/`、`/blog/recurrent-intimate-discomfort-follow-up`。
  - 第一次審查 `/products?category=%E7%A7%81%E5%AF%86%E4%BF%9D%E9%A4%8A`（編碼網址）時 Search Console 回「發生錯誤」，改輸入未編碼的中文網址即可。
- 審查前現況：Sitemap 11/22 讀取成功、探索到 45 個網址；網頁索引報表 7 頁已收錄、3 頁未收錄（原因都是「頁面會重新導向」，未逐一確認是哪 3 個）；`/blog/vaginal-discharge-normal-changes` 已由 11/20 的「已找到 - 目前尚未建立索引」變為已收錄。成效報表只有 11/17–11/19：曝光 10、點擊 0，查詢全是「lucissi」，平均排名 6.9。
- 發現：三個分類頁（`/products?category=…`）可收錄且 canonical 保留 category，但 `sitemap.xml` 沒有列出（`STATIC_PATHS` 只有 `/products`），Google 顯示「未偵測到任何參照 Sitemap」。已加入 sitemap，見上一節。
- 未驗證：Google 何時實際收錄；Bing 實際收錄數。

## 綠界超商貨到付款確認（2026-11-22）

店主告知：已和綠界確認，可以開貨到付款（超商取貨付款）。店主要求確認 SiteGiant 綠界代收設定。

- SiteGiant（Chrome 已登入，唯讀，未修改）：訂單 → 運輸標籤設定 → 官網及其它 → 快遞服務設定 → 台灣：綠界物流「活躍 · 1/1」，設定檔「綠界物流」啟用。設定檔欄位只有商店代號、HashKey、HashIV、預設包裹金額、寄件店鋪資料，沒有代收（貨到付款）開關；代收金額由出貨時的訂單決定。金鑰值未記錄。
- CARE 現況不變：結帳時超商取貨可選貨到付款；SiteGiant 訂單處理選綠界物流開 C2C 運單；顧客取件後由客服手動標記已付款（全自動方案見 `COD_AUTO_PAID_PLAN.md`，未實作）。
- 未驗證：SiteGiant 開綠界運單時是否帶入正確的代收金額與門市、追蹤號是否回寫 Shopify。要等第一張超商貨到付款訂單：在訂單處理選綠界物流後、按「安排發貨」前，先核對代收金額等於訂單總額。

## 新文章：私密處清潔產品怎麼挑（2026-11-21 上架）

- 依[關鍵字研究](seo/2026-11-keyword-research.md)第 7 節第 1 題撰寫：主要關鍵字「私密處清潔推薦」「私密處清潔」（各 1k–10k／月），也回答「私密處清潔可以每天用嗎」。草稿與 Shopify 欄位（標題、SEO、handle `intimate-cleanser-how-to-choose`、標籤）在 `docs/shopify/articles/2026-11-21-intimate-cleanser-how-to-choose.html`。
- 依據：美國 Office on Women's Health〈Douching〉、Devon Sexual Health（Royal Devon NHS）〈Genital hygiene〉、英國皮膚科醫學會〈Vulval skincare〉（2023-05 版，原訂 2026-05 複審，未見新版）；2026-11-21 以網頁原文核對引用內容。原本想引用的 NHS〈Keeping your vagina clean and healthy〉已下架，未使用。商品敘述只用 Storefront 上的商品資料（慕斯 pH 5.5、無香料、外部使用；濕巾 pH 5.5、單片包裝）。皮膚科衛教不建議用清潔濕巾當日常清潔，文中照實寫出，濕巾定位為臨時沒有水時使用。
- 檢查：`verify-public-content.mjs` 97 條封鎖詞無命中，也沒有治療、改善、止癢等療效用語。
- 圖片：依內容生成 2 張，裁成 `public/images/talk/*-cleanser-choice.*`，並在 `editorialImages.ts` 預先登記 handle；Shopify 文章建立前這筆登記不會被用到。
- 上架（正式設定）：店主 2026-11-21 回覆「Publish it」。先合併 PR #152（`621ea7b`，圖片上線），再以 Chrome 已登入的 Shopify 後台在「SAENGAK Talk」（handle `care-talk`）建立文章 635284291651，公開時間 2026-11-21 04:28（UTC+8）。值由雜湊比對過的 JSON 檔載入（標題、內文、摘要、SEO 標題與說明、handle），標籤用挑選器加入；作者欄位為預設的「My Store 7 Admin」，網站顯示 LUCISSI CARE 編輯團隊（PR #146）。
- 回讀（Storefront API）：標題、SEO 標題與說明、摘要完全一致；內文只差空白換行（後台編輯器重新排版），正規化後一致；標籤：健康知識、公開、私密護理、選購指南。
- 正式站驗證：Googlebot 取得 `<title>`「私密處清潔推薦怎麼看？無香料、弱酸性與慕斯、濕巾挑選重點｜LUCISSI CARE」、og:image `share-cleanser-choice.jpg` 與描述性 alt、BlogPosting 四張圖與組織作者；facebookexternalhit 取得相同 og:title／og:image；Chrome 打開文章頁：主圖載入、比較表與內部連結正常，標籤只顯示 #健康知識、#私密護理、#選購指南，沒有 My Store。
- sitemap 在建置時產生，文章建立當下的 sitemap 還沒有這篇；本次文件 PR 合併觸發重新部署後補驗，再送 `npm run submit:indexnow`。Search Console 的「要求建立索引」未送（11/21 晚上的排程只含既有 12 頁）。

## Bing IndexNow 一次送出全部網址（2026-11-20）

- 店主要求 Bing 一次送出全部網址（Google 的「要求建立索引」每日配額無法提高，見 Search Console 一節）。
- 程式：`public/1ef4c0132396ef415cb2a3f9269d845c.txt` 是 IndexNow 金鑰檔（內容即金鑰，依協定公開，不是秘密）；有副檔名的路徑不經 middleware，與 `robots.txt` 相同直接回靜態檔。`npm run submit:indexnow` 讀正式站 `sitemap.xml` 的頁面網址（不含 `image:loc`），先確認正式站金鑰檔內容相符，再 POST 到 `https://www.bing.com/indexnow`；`-- --dry-run` 只列網址。
- 執行結果：PR #150 合併（`e99962c`）部署後，正式站金鑰檔回 200 `text/plain`、內容相符；2026-11-20 執行 `npm run submit:indexnow`，送出 sitemap 全部 44 個網址，`https://www.bing.com/indexnow` 回 202（已收到、金鑰待驗證）。Bing 實際收錄時間未確認，可在 Bing Webmaster Tools 的 IndexNow 報表查看。
- 之後新增或大改頁面時可再執行一次；IndexNow 只影響 Bing 等支援的搜尋引擎，不影響 Google。

## 依關鍵字研究改標題、要求建立索引（2026-11-20）

店主回覆「核可」「建立索引」：套用 [關鍵字研究](seo/2026-11-keyword-research.md) 第 6 節的標題，並在 Search Console 要求建立索引。

- **Shopify（正式設定，已生效）**：Chrome 已登入的後台，逐件改 SEO 標題（SEO 說明、handle、商品名稱、文章標題沒動），寫入前比對雜湊。商品 6 件：潔淨慕斯、Saengak 凝膠、生理褲、隱形中腰無痕、除毛刀、護衣袋；文章 6 篇全部。前後值記在 `docs/shopify/seo-2026-11-20.json`。Saengak 凝膠的 SEO 標題保留原本就有的「益生菌」，沒有新增成分宣稱。
- 已驗證：Storefront API 回讀 12/12 與清單一致，其他商品 SEO 沒變；正式站以 Googlebot UA 抓慕斯、生理褲、兩篇文章，`<title>` 已是新內容。
- **程式（[PR #148](https://github.com/charlie6989/saengak_web/pull/148)，2026-11-20 店主同意合併，已部署）**：首頁、全部商品、三個照護入口（`CarePillar.seoTitle`，導覽名稱與 H1 不變）、`/community` 的標題。`/community` 的 seoTitle 把「LUCISSI Talk」放在開頭，因為 `formatPageTitle` 會去掉結尾的「｜LUCISSI Talk」。商品列表頁原本用分類名稱設定瀏覽器標題，改成和伺服器共用 `productListingTitle`。本機 typecheck、Vitest 826 項、verify:content、build 通過；dev server 確認五種列表與首頁的分頁標題。
- **Search Console 要求建立索引**：已送出 4 個 `/blog/vaginal-discharge-normal-changes`、`/blog/intimate-odor-without-shame`（這兩篇原為「已發現 - 目前尚未建立索引」）、`/blog/intimate-cleansing-less-irritation`、`/blog/intimate-products-purpose-guide`（這兩篇已在 Google，要求重新檢索新標題）。清潔文章多按了一次「再次要求」。第 5 個 `/blog/recurrent-intimate-discomfort-follow-up` 出現「Quota exceeded」（每日配額用完），沒有送出。
- 明天以後再送：`/blog/recurrent-intimate-discomfort-follow-up`、`/blog/intimate-care-trial-fatigue`、商品頁（慕斯 7819899994179、凝膠 7828435107907、生理褲 7811057942595、平口安全褲 7811245015107、隱形中腰 7811204743235）、`/community`；首頁與三個分類頁等 PR #148 部署後再送。
- 部署後驗證：以 Googlebot UA 抓正式站首頁、`/products`、三個分類頁與 `/community`，`<title>` 都是新標題（合併約 45 秒後生效）。
- 未驗證：Google 何時採用新標題。

## 關鍵字研究與頁面對應（2026-11-20，只有文件）

店主問網站的 SEO 關鍵字是否經過量化分析：沒有，之前的關鍵字是手寫標題。本輪完成量化研究：[docs/seo/2026-11-keyword-research.md](seo/2026-11-keyword-research.md)。

- 資料：Search Console（唯讀）、Keyword Planner 台灣搜尋量區間（46 個字）、Google 搜尋趨勢、自動完成、18 組查詢的前 10 名搜尋結果，都在 2026-11-20 讀取。沒有估算任何搜尋量。
- 主要發現：「私密處保養／私密處清潔」各 1k–10k，「私密保養」只有 100–1k；「內搭」在搜尋中指內搭褲；Google 只收錄 7 個網址，沒有商品頁和文章頁；Search Console 只有 2 天資料。
- 沒有修改程式、Shopify SEO 欄位或帳號設定。Keyword Planner 在已關閉的 Google Ads 帳戶 932-481-3328 自動存了一份計畫（plan ID 1445653641，地區改為台灣），沒有建立廣告活動或付款；要不要刪除由店主決定。
- 待辦：標題與建立索引已於同日處理（見上一節）；2026-12-16 前後用 28 天資料回測。

## MEDION 凝膠改名、凝膠與濕巾盒裝規格（2026-11-20）

店主要求凝膠與部分護理品加上盒裝規格；之後決定 MEDION 凝膠不賣盒裝，並指出品名不應是「乳酸菌」。

- 查核：原廠外盒（商品說明內 2 張原廠包裝圖）品名為「MEDION Lacto Remedy Lady's Inner Care Gel 2.0」，1.8 g × 20 ea；成分是乳酸桿菌**發酵溶胞產物**（Lactobacillus Ferment Lysate），不是活的乳酸菌。母站同一個 SKU `W-BAT-3176-WHI-U-NA-LO` 標為「私密淨化凝膠 10支/盒」NT$99、重量 0.1 kg；CARE 標「單支 1.8 g」NT$99、5 g。兩站對同一 SKU 的件數說法不一致，未處理（店主決定 CARE 維持單支、不賣盒裝）。
- Shopify（正式設定，Chrome 已登入後台）：品名改為「MEDION 女性私密護理凝膠」（照原廠名 Lady's Inner Care Gel，店主選定）；SEO 標題改為「MEDION 女性私密護理凝膠 單支 1.8 g」；3 張商品圖替代文字的品名同步改。網址 handle、規格、SKU、價格、庫存、說明、副標、成分卡、標籤（含「乳酸菌發酵」）都沒改。
- 已驗證：Storefront API 回讀品名、SEO 標題、3 張圖替代文字都是新值；正式站 `/product/7811130785859` 以 Googlebot UA 抓取，`<title>` 與 `og:title` 為「MEDION 女性私密護理凝膠 單支 1.8 g｜LUCISSI CARE」。新品名仍含「凝膠」，密封護理品退貨告知照常顯示（`src/domain/returnPolicy.ts`）。
- 盒裝規格（店主要求「直接用數量做價格」，正式設定，Chrome 已登入 Shopify 後台）：

  | 商品 | 新規格 | SKU | 售價 | 原價 | 重量 | Shopify 庫存 |
  | --- | --- | --- | --- | --- | --- | --- |
  | Saengak 益生菌私密舒緩凝膠 | 盒裝 (1.8g × 7支) | `ICC-ICG-6877-GRE-U-NA-LO` | NT$623（7 × 89） | NT$763（7 × 109） | 60 g（估算） | 由 SiteGiant 同步（280） |
  | Saengak 益生菌私密養膚濕巾 | 盒裝 (15片入) | `ICC-IWS-6878-GRE-U-NA-LO` | NT$300（15 × 20） | 無 | 150 g（估算） | 由 SiteGiant 同步（72） |

  - SKU 來源：SKU 管理表（Google 試算表 `SKUs_list`，第 6749–6750 列，2026-11-10 店主確認）。凝膠盒裝原為 `ICC-ICG-5136-GRE-U-NA-LO-BX7`，2026-11-10 改為標準命名，SiteGiant 舊 BX7 貨品已設不活躍；本輪一度誤填 BX7，同日已改正。兩者都是獨立實體庫存，首批入庫 PI HLBBC-20260921（#PO-1900）：凝膠 300 盒、濕巾 80 盒（表上備註，SiteGiant 未回讀）。
  - 盒數來源：NAS 原廠產品表 `/saengak_kr/saengak products_details_2025 (3).pdf`（凝膠 1.8g x 7ea、濕巾 6g x 15sheet）。
  - 已驗證：Storefront API 回讀兩個商品各兩個規格、上列 SKU／價格／重量；盒裝庫存 0、顯示缺貨。三個組合商品仍只有一個規格、可售數量不變（32／30／16）。正式站兩個商品頁都顯示「單支／單片」與「盒裝（缺貨）」兩個選項。
  - SiteGiant 實際庫存（2026-11-20 Chrome 回讀「庫存列表」）：凝膠盒裝 `ICC-ICG-6877-GRE-U-NA-LO` 可售 280、濕巾盒裝 `ICC-IWS-6878-GRE-U-NA-LO` 可售 72，原本都沒有連結任何通路；濕巾單品 `ICC-IWS-5137-GRE-14-NA-LO` 可售 106（手上 114、分配 8），原本只連 Cyberbiz、兩個蝦皮店、酷澎，沒有 CARE，CARE 單片當時顯示 557。凝膠單支、噴霧、慕斯與 CARE 數字一致。
  - 庫存連接（店主同意「連上三個」，正式設定）：
    1. Shopify 濕巾單片 SKU 由 `SG-DC-WIPES-1PC` 改為 SiteGiant 的 `ICC-IWS-5137-GRE-14-NA-LO`（比照凝膠單支用同一 SKU）。
    2. SiteGiant「Shopify 列表」對 CARE 的濕巾、凝膠兩件商品「同步已選」，兩件都變成 2 個選項並帶入新 SKU。
    3. 「批量庫存連接」選 Shopify - LUCISSI CARE：濕巾單片 → `ICC-IWS-5137-GRE-14-NA-LO`、濕巾盒裝 → `ICC-IWS-6878-GRE-U-NA-LO`、凝膠盒裝 → `ICC-ICG-6877-GRE-U-NA-LO`；在「審核草稿列表」確認並保存（草稿只有這 3 筆）。
  - 已驗證：約 1 分鐘後 Storefront API 回讀 CARE 可售量：濕巾單片 106、濕巾盒裝 72、凝膠單支 32、凝膠盒裝 280；SiteGiant 列表數變為 6877／6878 各 1、5137 為 5。正式站兩個商品頁的盒裝選項不再顯示缺貨。三個組合商品可售量不變（32／30／16）。
  - 單支與盒裝是不同 SKU、不同庫存，賣出一盒不扣單支；拆盒要在 SiteGiant 做庫存調整。
  - 未驗證：還沒有真實盒裝訂單確認 SiteGiant 扣的是盒裝庫存；CARE「沒有庫存連接」仍有其他商品（例如 XL／XXL 睡衣尺碼、組合商品、`SG-DC-CLEANSER-200ML` 草稿），本輪未處理。

## LUCISSI Talk 文章圖片依內容重做（2026-11-20）

- 問題：Shopify 6 篇 care-talk 文章都沒有設定文章圖，`editorialImages.ts` 只登記了 3 篇舊精選文章，因此列表、首頁、面向頁、文章主圖、og:image 與 BlogPosting 都退回同一張「編輯審查」圖。
- 圖片：依各篇內容生成 12 張（每篇一張置中預覽、一張主體在右的主圖），再裁成 `public/images/talk/` 的 thumb／article（1600×900 WebP）、card 4:3、square 1:1 與 share 1200×630 JPG。生成工具是 Codex CLI 內建生圖（ChatGPT 登入）：CARE `.env.local` 沒有 `GEMINI_API_KEY`，LUCISSI 的 OpenAI API 帳戶回 429 無額度。提示詞、裁切方式與 sha256 在 `creative/talk-v1/manifest.json`；原始 PNG 未納入 Git。圖片不含文字、商品包裝或醫療宣稱。
- SEO：每張圖有描述畫面與主題的中文 alt（頁面、og:image:alt、分享預覽共用）；BlogPosting `image` 由一張改為分享圖加 16:9、4:3、1:1；sitemap 加 `image:image`（文章主圖與預覽圖，未登記的通用圖不列）；列表與相關文章圖片改為 lazy loading。
- `verify:content` 的舊品牌 VAGI 檢查是不分大小寫的子字串比對，會誤判文章網址的英文字 vaginal；改為先移除 vaginal 再比對。
- 本機驗證：typecheck、Vitest 826 項（新增 `tests/editorial-images.test.ts`）、build、verify:content 通過；dev server 實測 `/community` 6 張卡片各不相同、圖檔 200 image/webp，文章頁主圖桌機與手機版構圖正確、無 console 錯誤。PR #144 合併（`5e5a5fe`，部署 `dpl_66VHfTtKTKa1LYS6sxb2XUotZgsV` READY）後實測正式站：facebookexternalhit 取得 `/blog/intimate-odor-without-shame` 的 og:image 為 `share-odor-without-shame.jpg`（1200×630）、og:image:alt 為描述文字；Googlebot 取得的 BlogPosting `image` 為四張；sitemap 6 篇文章各有 2 筆 `image:loc`；30 個新圖檔都回 image/webp 或 image/jpeg。注意：不存在的網址也回 200 text/html（SPA），檢查圖檔要看 content-type。Google 搜尋結果與 LINE／Facebook 既有分享快取何時更新未確認。
- 文章作者（同日後續）：Shopify 6 篇文章的作者是發文員工帳號名稱「My Store 7 Admin」，文章頁的作者列、「內容審核」卡片與 `/community` 的「作者：」都直接顯示。`src/domain/storefrontCopy.ts` 新增 `articleBylineAuthor`：空白或含 Admin／My Store／管理員的帳號名改顯示「LUCISSI CARE 編輯團隊」，其他署名保留；BlogPosting 的 author 改用同一個常數 `ARTICLE_EDITORIAL_AUTHOR`。本機 Vitest 829 項、typecheck、build、verify:content 通過，dev server 實測文章頁與 `/community` 不再出現 My Store。Shopify 員工帳號名稱本身沒有改。
- 內部標籤（同日後續）：文章「相關主題標籤」、`/community` 卡片與分類徽章曾顯示「#公開」。這是 `hasPublicArticleTag` 判斷文章能否公開的內部標籤。新增 `displayArticleTags`，在文章頁、`/community`、首頁、面向頁顯示前移除公開標記（公開／public／LUCISSI CARE／SAENGAK），判斷公開仍用原本的完整標籤。本機 Vitest 830 項、build、verify:content 通過，dev server 實測文章頁與 `/community` 只剩 #健康知識、#私密護理。

## ShipAny 訂閱是否保留（2026-11-19 晚間）

店主問 API Pro 是否還需要、改網站程式能否省掉。本節只有查核與建議，ShipAny 訂閱與設定都沒有變更。

- 訂閱現況（ShipAny 後台「訂閱」頁回讀，兩站共用同一帳號，CARE `gh2xgs-zf`、LUCISSI `j97kr5-7b`）：
  - API 系統對接服務 Pro：NT$398／月，11/30 自動續約；當月經 ShipAny 出貨滿 200 單才免月費；每期 10,000 次 API 呼叫。本期 11/06–11/30 為 NT$331.67。
  - 物流服務點列表（基本方案）：11/21 自動續約；當月有經 ShipAny 出貨就免月費。本期 11/07–11/20 免費。
- CARE 用 ShipAny API 的地方只有超商門市清單（`api/_lib/shipany-pickup-points.ts`，`GET /v3/courier-service-point-locations`），供選店與 `api/create-shopify-cart.ts` 驗證門市代碼。ShipAny Shopify App（草稿匯入、規則、送達回寫）與貨到付款標記已付款／開票都不經 API Pro（App 10/22 已驗收，早於 API Pro 10/23 開始）。
- 母站 LUCISSI（讀 `LUCISSI_website` origin/main `be14063`，唯讀）用 ShipAny API 做：結帳超商門市清單（11/18 正式站驗收列出 84 間 7-11）、出貨標籤頁（讀運單、下載標籤、確認運單，11/19 PR #148–#151）、SiteGiant「Ready To Ship」後自動確認運單並叫件（`SHIPANY_AUTO_SHIP_MODE`）、貨到付款送達通知（`SHIPANY_COD_INVOICE_MODE`，文件記載為試行）。
- 結論（建議）：兩個訂閱都保留。
  - API Pro 是帳號層級，母站的標籤頁與自動出貨需要它；CARE 改綠界地圖選店省不到。
  - 兩站都改綠界地圖選店，才可能停掉物流服務點列表；但兩站宅配都經 ShipAny 出貨，它幾乎每月都免費，改兩邊結帳不划算。
  - 只有母站停用標籤頁與自動出貨等 ShipAny API 功能，API Pro 才能取消。
- 未確認：母站正式環境上述開關的實際值（未讀 Vercel 環境變數）；不訂 API Pro 時門市清單 API 是否仍可用；兩站網站端有沒有綠界電子地圖所需的特店資料（目前綠界由 SiteGiant 串接）。

## 寄件網域驗證完成（2026-11-19 晚間）

店主要求代為聯絡 Shopify 支援。

- 經 Shopify 說明中心對話：AI 助理先建議再等 48 小時；說明記錄 2026-11-08 已加後轉真人客服。客服與同事查核後在 Shopify 端修正。應客服詢問，已說明 `lucissi.com` 只用於本店寄信（母品牌網站由另一間 Shopify 商店使用），並以文字提供 6 筆 CNAME 公開查詢結果，未提供 GoDaddy 截圖。
- 已驗證（正式設定）：Shopify「通知」頁電子郵件網域驗證狀態為「已驗證」。公開 DNS（8.8.8.8）`954a988cefa4.p638.email.myshopify.com` 現指向 `mailer3.email.myshopify.com`，`dkim3`／`dkim4` 指向 `mgsend.org`，不再是 NXDOMAIN。商家 DNS 沒有任何變更。
- DMARC 維持 `p=reject; adkim=r; aspf=r`，未改。
- 信件標頭已驗證（2026-11-19 20:52，台北時間）：從後台「訂單確認」範本按「傳送測試」寄到店主信箱，Gmail 回讀原始標頭：寄件者 `LUCISSI CARE <service@lucissi.com>`、Return-Path 在 `mailerm5s.lucissi.com`；`dkim=pass`（`d=lucissi.com`、`s=m5s`）、`spf=pass`、`dmarc=pass`（`p=REJECT`）。
- 未驗證：真實顧客訂單觸發的通知信（測試信與真實信走同一寄件設定，預期相同）。

## SAENGAK Order Sync 權限、寄件網域、Sentry（2026-11-19 晚間）

店主回覆：寄件網域請協助；SAENGAK Order Sync 請協助修復（選「只拿掉運送權限」）；Sentry 帳號「應該是」在公司信箱底下。

- **SAENGAK Order Sync（正式設定）**：Shopify 應用程式頁與 Dev Dashboard 顯示「需要市場導向運送更新」。v3 申請 181 個權限範圍（含 `read_shipping`、`write_shipping`）；網站程式（`api/`、`supabase/functions/`、`scripts/`）沒有任何 `deliveryProfile*` 或運送設定呼叫，Shopify 移轉指南也只要求檢查這些操作。Dev Dashboard 發布新版本 `saengak-order-sync-v4`（有效），只移除 `read_shipping`、`write_shipping`，另移除表單判為無效、無法發布的 `read_discounts_allocator_functions`、`write_discounts_allocator_functions`（共 177 個）；Webhook API 版本 2026-07、其他設定沿用 v3。商店 App 頁未要求重新接受權限。發布後正式站 `GET /api/shopify/discounts` 回 200 且有折扣資料（Admin token 仍正常）。
  - 未完成：發布後 Shopify 應用程式頁與 Dev Dashboard 仍顯示不相容警告。指南說 Shopify 會自動偵測，但只有提交相容聲明表單（Google 表單，7 頁，同時聲明市場導向運送、分批出貨、同單宅配＋取貨相容；提交「Yes, fully rolled out」後 48 小時內解除）才保證解除。表單以店主 Google 帳號填寫並代表商家聲明，未代填；待店主決定是否提交，或等自動偵測。2027-07-01 前處理即可。
- **寄件網域（未完成，原因已找到）**：店主同意後再按 GoDaddy「自動驗證」，店主在跳出視窗登入並同意；重新整理後仍「需要設定」，6 筆 CNAME 仍顯示「DNS 記錄相符」。公開 DNS（8.8.8.8）回讀 `lucissi.com` 6 筆 CNAME 都與 Shopify 要求一致；第一組目標（`13a313500fce.p142.email.myshopify.com`、`dkim1`、`dkim2`）可解析到 SendGrid，第二組目標 `954a988cefa4.p638.email.myshopify.com`、`dkim3.954a988cefa4.p638…`、`dkim4.954a988cefa4.p638…` 查詢 A／TXT／CNAME／MX 都是 NXDOMAIN。問題在 Shopify 端未建立第二組記錄，商家 DNS 無法修正；需店主聯絡 Shopify 支援。DMARC `p=reject`、SPF 只含 `secureserver.net`，未改。信件仍由 `shopifyemail.com` 備用地址寄出。
- **Sentry**：店主表示帳號應該在公司信箱底下（未登入 Sentry 回讀確認）；維持保留。

## Facebook 登入上線、GA4、Vercel 預覽變數（2026-11-19 晚間）

店主回覆：抗菌標籤先不拿掉；同意發布 Facebook App 並開啟網站 Facebook 登入、部署；授權移除預覽環境的 `VITE_STORE_PICKUP_PREVIEW_ENABLED` 與 `SHIPANY_CLIENT_KEY`；先加 GA4；協助寄件網域；接著查尚未查的項目。

- **Facebook 登入（正式設定，已上線）**：Meta App「LUCISSI」（1415921654939372）審查已核准，已發布（Publish 頁顯示 Published、「Your app was successfully published」）。Vercel Production 新增 `VITE_FACEBOOK_LOGIN_ENABLED=true`，以 `vercel redeploy` 重建正式部署（Ready）。正式站 `/login` 出現「使用 Facebook 繼續操作」，點擊後經 Supabase 轉到 Facebook 授權頁，`app_id=1415921654939372`、`redirect_uri` 為正式 Supabase callback；未以任何帳號完成登入。LUCISSI 母站的 `VITE_SUPABASE_FACEBOOK_ENABLED` 屬母站 repo，未變更。
- **Vercel 預覽變數（正式設定）**：`VITE_STORE_PICKUP_PREVIEW_ENABLED`（Preview，分支 `claude/store-pickup-preview-switch`）已刪除；`SHIPANY_CLIENT_KEY` 的套用環境由 Production 與 Preview 改為只有 Production（值未變，正式站超商選店不受影響）。`vercel env ls` 回讀確認。工作樹另以 `vercel link` 連結 `saengak-web-d2ux`（`.vercel/` 已在 .gitignore）。
- **Bing（外部，已完成）**：PR #134 部署後，Bing Webmaster 以 meta 標籤驗證 `https://lucissicare.com/` 成功，已提交 `https://lucissicare.com/sitemap.xml`（顯示 Processing）。
- **寄件網域（未完成）**：在 Shopify 電子郵件網域驗證頁按 GoDaddy「自動驗證」，按鈕轉為處理中，但沒有在自動化瀏覽器分頁內開出授權視窗；重新整理後總狀態仍「需要設定」，6 筆 CNAME 仍相符。需店主在 Chrome 跳出的 GoDaddy 視窗登入並同意，或聯絡 Shopify 支援查詢 DNS 已相符卻未完成的原因。
- **write_orders（唯讀）**：Shopify 應用程式「SAENGAK Order Sync」詳情頁：訂單「檢視」「編輯」皆已授予（最近活動 1 週前），停權帳號新訂單自動取消所需權限具備。同頁另有：存取憑證未設到期日、未設 IP 限制（Shopify 建議）；應用程式頁提示此 App 與 2027-07-01 起「市場」運送設定不相容，尚未處理。
- **GA4（程式碼，分支 `claude/ga4`，未部署）**：Google Analytics 帳號「LUCISSI」下新增資源「LUCISSI CARE 網站」（565124221，台灣時區、新台幣），網站資料串流 `https://lucissicare.com`，評估 ID `G-8HKZRE72SY`（加強型評估預設開啟）。`src/lib/analytics.ts` 只在 `lucissicare.com` 載入 gtag.js，關閉自動 page_view，換頁 800 ms 後送 page_view（含當時標題）；`/admin`、`/auth/`、`/reset-password` 不送；可用 `VITE_PUBLIC_GA4_MEASUREMENT_ID` 覆寫或設 `off` 關閉。`vercel.json` CSP 加 `script-src https://www.googletagmanager.com`、`connect-src https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com`。隱私權頁新增「瀏覽統計資料」與服務供應商 Google Analytics（含 Cookie 與停用外掛說明），更新日改 2026年11月19日。已驗證（本機）：Vitest 79 檔／820 項（新增 `tests/analytics.test.ts`）、typecheck、build、verify:content。PR #135 合併 main `c252b93` 並正式部署後（2026-11-19 06:48）：內建瀏覽器開 `https://lucissicare.com/products`，頁面載入 `gtag/js?id=G-8HKZRE72SY`，dataLayer 依序為 js、config、page_view，送出 3 次 `google-analytics.com/g/collect?…tid=G-8HKZRE72SY`，主控台無 CSP 或其他錯誤；GA「LUCISSI CARE 網站」即時報表顯示過去 30 分鐘 2 位使用者，頁面標題為「LUCISSI CARE｜私密保養…」「全部商品｜LUCISSI CARE」。
- **抗菌標籤**：店主決定先不拿掉，維持現狀。
- **LINE Pay 手續費**：店主決定先不處理（維持 2.8%）。

## 上線前待辦逐項處理（2026-11-19 下午）

店主逐項回覆待辦清單後處理。本節「程式碼」在分支 `claude/turnstile-fallback`，已由 PR #134 合併進 main（`2fc032d`）並隨 main 正式部署；Safari 無痕的說明與重新驗證未在正式站真實 Safari 無痕驗證。

- **Safari 無痕驗證（程式碼）**：Cloudflare 判定 Safari 無痕為機器人，網站無法改變判定。`AuthCaptcha` 改為驗證錯誤、逾時、不支援或 15 秒沒拿到 token 時，顯示說明（建議改用一般瀏覽模式）與「重新驗證」按鈕；訪客結帳另提示可改用「登入結帳」。Turnstile 語言設為 `zh-tw`。已驗證（本機）：Vitest 815 項、typecheck、build、verify:content；以 Cloudflare 測試金鑰在本機頁面確認必定失敗金鑰會出現說明與按鈕、按下後重新驗證，必定通過金鑰會取得 token 且不出現說明。未在真實 Safari 無痕驗證。
- **條款頁（程式碼）**：4 句改成不提服務商名稱（結帳由合作的電子商務平台處理，服務商列於隱私權政策），條款頁改用自己的更新日 `termsUpdatedAt`（2026年11月19日）；商品頁信任標章「結帳由 Shopify 安全處理」改「安全加密結帳」；`verify:content` 封鎖這三種 Shopify 說法。隱私權頁仍列 Shopify 等服務商。
- **Bing（程式碼＋外部）**：Bing Webmaster Tools 已新增 `https://lucissicare.com/`（選「稍後驗證」）；`index.html` 加 `msvalidate.01` meta。部署後還要回 Bing 按驗證並提交 sitemap（已完成，見最上方「Facebook 登入上線、GA4、Vercel 預覽變數」）。
- **waaship（正式設定）**：店主同意「不需要就移除」；過去 30 天無活動、發票只用光貿，已於 Shopify 解除安裝（原因：現在沒有使用），應用程式頁顯示成功解除安裝。應用程式頁另提示 SAENGAK Order Sync 與 2027-07-01 起的「市場」運送設定不相容，尚未處理。
- **寄件網域（唯讀＋重新檢查）**：Shopify 電子郵件網域驗證頁 6 筆 CNAME 都顯示「DNS 記錄相符」，按「我已更新 DNS 記錄」後總狀態仍「需要設定」。`_dmarc.lucissi.com` 為 `p=reject`。顧客信件目前由 `shopifyemail.com` 備用地址寄出，可正常寄送。可試 GoDaddy「自動驗證」（需店主登入 GoDaddy 授權）或聯絡 Shopify 支援。
- **Facebook 登入（唯讀）**：Meta App「LUCISSI」11/09 送審已核准（`email`、`public_profile`），App 仍 Unpublished。發布 App 的點擊被自動權限檢查擋下，待店主確認；發布後再設定 CARE `VITE_FACEBOOK_LOGIN_ENABLED=true` 並重新部署。（同日晚間店主同意後已發布並上線，見最上方。）
- **庫存（唯讀，Storefront）**：6 件 SAENGAK 保養品目前都可購買。整件售完只剩「舒適純棉透氣內褲」（4 個規格皆 0）；另有 13 件內著共 20 個規格為 0。庫存由 SiteGiant ERP Sync 寫入 Shopify。
- **抗菌標籤（唯讀，本機採購資料）**：6 件帶「抗菌內褲」標籤的商品中，4 件（5387、4178、4238、5975）的 1688 供應商品名沒有任何抗菌字樣；5835（第二家供應商）、4901 只有供應商品名寫「抑菌」，都沒有檢驗報告。未帶標籤的 4889 供應商品名寫「抗菌裆」。來源：`stock-forecast` 採購表的 1688 訂單匯出；多數 Offer ID 因科學記號損壞，無法回查原商品頁。
- **ShipAny 服務點列表（判斷）**：正式 `store_pickup_enabled`=true，網站選超商門市的清單來自 ShipAny 服務點 API，取消會讓選店失效，所以需要保留。有經 ShipAny 出貨的月份免收 NT$398，宅配仍走 ShipAny。
- **PR #117（判斷）**：已於 11/09 合併。正式開關已開，預覽專用開關 `VITE_STORE_PICKUP_PREVIEW_ENABLED` 已無作用，建議從 Vercel Preview 移除；Preview 的 `SHIPANY_CLIENT_KEY` 會讓每個預覽部署用正式金鑰呼叫 ShipAny、輪替正式資料庫中的 token，建議一併移除，需要測試時再暫時加回。Vercel 環境變數清單本輪無權限讀取（MCP 403、CLI 未連結），未變更。（同日晚間店主授權後已處理，見最上方。）

## 內著材質與產地維持現狀（2026-11-19）

店主要求「補 16 件內著材質產地」。查無可用來源，店主決定「依照現在顯示即可」，不補資料。（2026-12-04 已改為從 NAS 補上 11 件材質，見最上方「內著材質與產地補上 11 件」。）

- 查過的來源：16 件（`productType` 舒適穿著）的商品說明與 `custom.care_specs` 都沒有成分或產地；247 張商品圖與說明圖以 macOS Vision 文字辨識掃過，只有「24小时不离身」「COLOR」「LUCISSI」等字，沒有成分表、吊牌或產地；LUCISSI 母站 repo 也沒有材質或產地欄位（其內容提案註明不沿用來源材質宣稱）；Shopify 後台抽查雲朵純棉中腰三角褲一個規格，「原產地國家/地區」與「HS 代碼」未填，其餘未逐件看。
- 目前正式站顯示（以內建瀏覽器開 `/product/7810527723587` 確認）：規格卡沒有材質欄（空值不顯示），「製造國別 (Origin)」顯示「請見商品包裝標示」。沒有依品名推測成分或產地。
- 未變更：Shopify 與程式都沒改。
- 風險（未處理）：台灣商品標示法要求紡織品標示材質與產地；實體吊牌或包裝要有標示，網站才能用「請見商品包裝標示」。日後拿到吊牌或供應商資料，可再填 `care_specs` 的 `texture`、`origin`。

## 文章標題重複品牌後綴（2026-11-19）

店主要求「修重複後綴」。

- 現況（正式站實測）：Shopify 6 篇 care-talk 文章的 SEO 標題都自帶後綴，2 篇是「｜LUCISSI Talk」、4 篇是「｜LUCISSI CARE」。網站又會加「｜LUCISSI CARE」，頁面 `<title>` 與分享預覽的 og:title 變成「…｜LUCISSI Talk｜LUCISSI CARE」或「…｜LUCISSI CARE｜LUCISSI CARE」。同日早上「商品 SEO 標題補上」一節寫「重複後綴已不存在」是錯的：該次只看了 sitemap 上的商品頁，沒有確認文章頁。
- 程式碼：`src/lib/seo.ts` 的 `formatPageTitle` 先去掉結尾的「｜LUCISSI CARE」「｜LUCISSI Talk」（全形或半形直線、可連續多個），再加站名；標題開頭或中間的品牌名稱保留。`api/share/product.ts` 的商品與文章分享標題改用同一個函式。頁面標題、結構化資料與分享預覽都經過這個函式，所以不必改 Shopify 文章資料。
- 已驗證（本機）：typecheck、Vitest 78 檔／814 項（新增 `pageTitle.test.ts`、`share-product-api.test.ts` 的後綴案例）、build、verify:content 通過。
- 部署後驗證：PR #131 預覽（提交 `7d6c164`）與合併後正式站（`dad3141`，lucissicare.com）實測 6 篇文章：Googlebot 取得的 `<title>` 與 facebookexternalhit 取得的 og:title 都只有一個「｜LUCISSI CARE」（例：「白帶正常嗎？分泌物顏色、氣味與就醫時機｜LUCISSI CARE」）；商品頁、`/community`（「LUCISSI Talk 私密對話｜LUCISSI CARE」）不受影響。CI 5 項通過（合併時 Validate 仍在跑，合併後回報通過）。Google 何時更新搜尋結果標題未確認。
- 同日分享圖（PR #130，`e14535c`）正式站驗證：`/images/brand/og-image.png` 200 image/png 196,523 bytes，與本機檔案逐位元組相同；現有 6 篇文章都沒有編輯圖或 Shopify 文章圖，分享預覽使用這張網站預設圖。11/08 驗證過的 `/blog/how-we-review-products-and-content` 已不存在（404）。

## 網站預設分享圖改版（2026-11-19）

店主要求「做 og-image」。原本 `public/images/brand/og-image.png` 只有米白底加暫用字標。

- 程式碼：新增 `scripts/build-og-image.mjs`，用首頁品牌照片 `home-brand.webp`（左側本來就是米白留白，右側是噴霧、濕紙巾、內著與 plum 色布樣平拍）裁成 1200×630，左側放 Primary 字標（330px 寬）、「私密保養・舒適內搭・生理期照護」與 `lucissicare.com`（Noto Sans TC，plum #5B3D48）。輸出路徑、尺寸與檔名不變，所以 `index.html`、`src/lib/seo.ts`、`api/share/product.ts` 不用改；檔案約 197 KB。
- 已驗證（本機）：目視檢查成品；build 後 `dist/images/brand/og-image.png` 為 1200×630 PNG；verify:content、相關 Vitest 通過。
- 未驗證：正式部署後 Facebook／LINE 預覽。圖片網址沒變，平台可能沿用舊快取，需要時可用 Facebook 分享偵錯工具重新抓取。部分平台會把預覽裁成接近正方形，左側字標可能被裁掉。
- 字標：2026-11-19 店主決定現行字標直接作為正式版，不再等設計師重繪（分享圖不需重產）。中文字用本機安裝的 Noto Sans TC 繪製，換電腦產圖要先確認字型。

## 舊網址結尾斜線一次轉址（2026-11-19）

店主要求「修 /blog/ 雙重轉址」。

- 原因：`middleware.ts` 先處理結尾斜線（`/blog/` 308 到 `/blog`），下一個請求才由舊網址規則 308 到 `/community`，共兩跳。`/brand-story/`、`/search/`、`/product/`、`/terms-of-service/` 也一樣。
- 程式碼：`handleRequest` 改成先判斷只會轉址的舊網址（`seoForLocation` 本身會去掉多餘斜線並轉小寫），再整理斜線，所以這些網址帶結尾或重複斜線時都一次 308 到最終網址，查詢字串保留。`tests/middleware.test.ts` 加上 `/blog/`、`/brand-story/?a=1`、`//search//?q=x` 的案例。
- 已驗證（本機）：typecheck、Vitest 78 檔／812 項、build、verify:content 通過。本機預覽不會執行 middleware，部署後的結果見下一行。
- 部署後驗證：PR #128 預覽（`saengak-web-d2ux`，提交 `46831bd`）與合併後正式站（`205a1e1`，lucissicare.com）實測：`/blog/`、`/blog` 一跳 308 到 `/community`（`curl -L` 共 1 次轉址，最後 200）；`/brand-story/?a=1`→`/about?a=1`、`/search/`、`/product/`→`/products`、`/terms-of-service/`→`/terms` 皆一跳；`/faq/` 仍 308 到 `/faq`。CI 5 項通過，Codex 審查無意見。

## 商品 SEO 標題補上（2026-11-19）

店主要求「修商品 SEO 標題」，看過草稿後回覆「照草稿寫入」。

- 讀取（Storefront API）：27 件上架商品中有 9 件沒有 SEO 標題，其中 7 件也沒有 SEO 說明（Storefront 會把商品說明開頭當成 SEO 說明回傳），絨面收納包沒有 SEO 說明與副標。原列「部分 SEO 標題含『｜LUCISSI Talk』導致重複後綴」：以 Googlebot UA 抓 sitemap 全部網址的 `<title>`，沒有重複後綴，已不存在。（更正：只看了商品頁；文章頁仍重複，見最上方「文章標題重複品牌後綴」。）
- 寫入（Chrome 已登入的 Shopify 後台，逐件在商品頁「搜尋引擎產品資訊」修改並儲存）：冰絲無痕中腰三角褲、親膚安全私密除毛刀、精緻內著專用清洗護衣袋、隱形中腰無痕女內著、冰絲無痕波浪邊三角褲、高腰蕾絲無痕內褲、冰絲無痕平口安全褲、絨面收納包寫入 SEO 標題與說明；Saengak 益生菌私密舒緩凝膠只寫標題（「…單支 1.8 g 無香料」），說明保留。絨面收納包的「商品副標題與認證簡述」寫入「絨面格紋車縫｜拉鍊開口｜約 18×10×8 cm」。網址代碼（handle）每件寫入前後比對未變。內容只用商品說明、副標與尺寸選項已有的事實。
- 已驗證：Storefront API 回讀 9/9 與草稿一致，其他 18 件 SEO 與 handle 未變，目前沒有缺 SEO 標題的商品；收納包副標回讀一致。正式站以 Googlebot UA 抓平口安全褲、收納包、凝膠三頁，`<title>` 與 meta description 已是新內容。
- 未驗證：Google 何時重新收錄新標題（未在 Search Console 要求重新索引）。

## 商品重量補上（2026-11-18）

店主要求「商品重量幫我自動補上即可」。原本 27 件上架商品的 225 個規格中，只有益生菌舒緩凝膠設定了 1.8 g，其餘都是 0 kg。

- 重量來源：LUCISSI 母站與廠商資料都查不到實際重量。因此依商品容量與類型估算單件含商品包裝的重量，不含出貨外箱。
- 寫入方式：用 Shopify 後台的大量編輯器寫入。店主自己登入 Chrome；我只改 `variants.weight` 一欄，存檔後顯示「已儲存變更」。
- 讀回：用 Storefront API 讀回 225 個規格，全部符合下表。

| 商品 | 每件 |
| --- | --- |
| 一般內褲（三角褲、比基尼、無痕、蕾絲等 16 件） | 40 g |
| 純棉高腰防漏生理褲、冰絲無痕平口安全褲 | 50 g |
| 乾爽透氣運動內衣 | 100 g |
| 平衡調理私密潔淨慕斯 | 160 ml：200 g；30 ml：50 g |
| 私密雙層修護精華噴霧 30 ml | 60 g |
| 絨面收納包 | 80 g |
| 精緻內著專用清洗護衣袋 | 60 g |
| 親膚安全私密除毛刀 | 30 g |
| 益生菌私密養膚濕巾（單片） | 8 g |
| MEDION 女性私密護理凝膠（單支；2026-11-20 前名為「乳酸菌私密保濕凝膠」） | 5 g |
| 益生菌私密舒緩凝膠（單支） | 維持原本的 1.8 g，未改；2026-11-20 新增盒裝 7 支 60 g、濕巾盒裝 15 片 150 g |

未處理或未驗證：
- 三個組合商品（益生菌舒緩養膚組、潔淨調理舒緩組、全效微生態修護組）是 Shopify 套裝。後台重量欄不能編輯，Storefront 讀回為 0。訂單與 SiteGiant 會不會改用組件重量，要等第一筆含組合的訂單才能確認。
- 數值是估算，不是實測，有實品時可以再秤重修正。
- 1.8 g 是凝膠內容量，沒有含包裝。
- 綠界／ShipAny 運單實際帶入的重量，還沒有用真實訂單確認。

## 超商改綠界、LINE Pay、Search Console（2026-11-18）

店主要求「超商取貨都要改成綠界、開啟 LINE Pay、Search Console 開啟」。

已完成並回讀（正式）：
- SiteGiant（店主登入）：運輸標籤設定 → 官網及其它 → 快遞服務設定 → 台灣 → 綠界物流已啟用（LUCISSI 11/11 設定，同一 SiteGiant 帳號含 LUCISSI CARE 與 LUCISSI Shopify 兩個頻道），店鋪名稱為真實姓名；只查看未修改。
- Shopify Flow：店主同意後停用「COD 7-11／全家／萊爾富取貨後自動標記已付款」3 條，回讀為非作用中；「COD 宅配送達後自動標記已付款」維持作用中。店主要求全自動：同日新增並啟用「COD 順豐宅配送達後自動標記已付款」（複製黑貓那條，運送方式改順豐宅配，回讀作用中；LUCISSI 順豐仍是手動）。超商貨到付款暫由客服確認取件後手動標記已付款，全自動方案（網站查綠界物流 API）待第一張綠界超商單確認資料後實作，見 [貨到付款自動標記已付款](COD_AUTO_PAID_PLAN.md)。
- Shopify 隱私權政策：店主同意後，服務供應商段落加入 SiteGiant（訂單出貨管理）、綠界科技與其合作超商，並改為可能處理「取貨門市」，最後更新改 2026-11-18；後台重新開啟讀回一致。公開頁稍後讀回已是 11/18 版本並含 SiteGiant。
- Search Console：見下方「上線前仍欠缺」第 3 項。

程式（本分支，未部署）：恢復超商文字的綠界服務名稱（購物車「由綠界 7-ELEVEN 交貨便配送」、FAQ），移除 `verify:content` 對三個服務名稱的封鎖。

刻意不改：ShipAny 超商規則保留。ShipAny 最後一條黑貓規則無條件，刪除超商規則會讓超商單套成黑貓草稿；超商單產生的順豐草稿不要確認。

待處理／未驗證：
- LINE Pay（已開通，2026-11-18）：TapPay 11/12 來信核准 CARE LINE Pay 收單。店主在 TapPay（`charlieliu0809`）正式環境自行輸入 Channel Secret／ID 新增商家 `charlieliu0809_00001`（TW_LINE_PAY）；MGID `charlieliu0809_00005_spfy_backup` 新增支付配置「LINE Pay／非 3D／一般」，備援收單帳號為該商家（回讀）；Shopify 已安裝的 Line Pay 供應商（alternative-providers/1058765）改為啟用中，測試模式關閉，請款自動。訂單同步與發票：`invoiceContext` 只把「Cash on Delivery (COD)」視為貨到付款，LINE Pay 走與信用卡相同的已付款流程，不需改程式。網站付款文字與退款說明已加 LINE Pay（見 PR）。未驗證：結帳頁實際出現 LINE Pay、真實付款與退款；Shopify 運送政策（付款段加 LINE Pay、超商取貨加「綠界店到店」）與退款政策（加「LINE Pay 付款退回原 LINE Pay 付款方式」）已於店主同意後發布，後台重新開啟讀回一致。LINE Pay 手續費預設 2.8%，首頁露出 LINE Pay 並預設付款方式後可向 TapPay 申請調降 2.2%（未稅），尚未申請。
- SiteGiant 是否能為 CARE 的 Shopify 超商單選綠界物流、門市代碼與代收金額、追蹤號回寫 Shopify，需第一張真實超商訂單驗證。

## 金流物流一致性核對（2026-11-18）

店主要求「確認金流物流都一致」。逐項回讀（唯讀）後的結果：

- 一致：Supabase `site_settings`（146／130／69／1,500）；Shopify 運費（同上，1 至 2 個工作日，另有國際區 NT$610）；Shipy 5 條啟用規則（取貨地址隱藏「黑貓宅配」「順豐宅配」，2 條舊規則停用）；Flow 4 條 COD 條件（黑貓宅配、7-11取貨、全家取貨、萊爾富取貨）；Shopify 付款（TapPay、Tappay ATM、貨到付款，無付款方式自訂）；Shopify 退款政策（已含 ATM）、服務條款、隱私權政策（列 TapPay、ShipAny）。ShipAny 規則沿用 11/17 回讀結果，本次未重新登入。
- 不一致，已處理：
  - TapPay 卡別：Shopify 開著 Visa、Mastercard、American Express、JCB、中國銀聯，網站只寫三種。店主選擇關掉 AmEx 與銀聯，已存檔並回讀為 Visa、Mastercard、JCB（LINE Pay 原本就關）。Shopify 提示實際可否刷卡仍由 TapPay 商店設定決定，TapPay 端未查。
  - 超商文字：網站寫「綠界 7-ELEVEN 交貨便／綠界全家店到店／綠界萊爾富店到店」，但 SiteGiant／綠界未設定，超商單仍由 ShipAny 出貨。店主選擇先拿掉綠界字樣：購物車與 FAQ 只寫 7-11取貨、全家取貨、萊爾富取貨，`verify:content` 封鎖這三個服務名稱。隱私權頁列出處理者（含綠界）不變。
- Shopify 運送政策：原為舊內容（超商 NT$60、3–5 個工作天、沒有順豐宅配）。店主看過全文後同意發布，已改為黑貓 146／順豐 130／超商各 69、滿 1,500 免運、1 個工作天內出貨（ATM 確認入帳後出貨）、1–2 個工作天送達、付款含信用卡（Visa、Mastercard、JCB）／ATM／貨到付款與 2 次拒收停權，存檔後重新載入讀回全文一致。
- 正式網站付款與超商文字：店主同意後 [PR #122](https://github.com/charlie6989/saengak_web/pull/122) 合併 main `4beb343`（CI 通過），Vercel 正式部署 `dpl_AsNkcAepMpEhDPvgzt6VvDgCUqMp` READY。下載 lucissicare.com 正式 JS（主檔與 36 個延遲載入檔）核對：付款文字為「可用信用卡（Visa、Mastercard、JCB）線上付款、ATM 轉帳，或選擇貨到付款。」；「綠界」只出現在隱私權頁的處理者說明，購物車與 FAQ 已無綠界服務名稱。未用瀏覽器實際點開頁面，結帳頁未重測。
- 已驗證（本機）：Vitest 78 檔／812 項、typecheck、build、verify:content（184 檔）。

## 物流與金流正式切換（2026-11-17，店主同意依清單順序執行）

已完成並回讀（正式）：
- Supabase：`20261117124456_order_refusal_blocks.sql`（先以強制回滾交易實測 10 項）、`20261117125105_align_shipping_fees_with_lucissi.sql`（超商 69、順豐宅配 130）。
- [PR #121](https://github.com/charlie6989/saengak_web/pull/121) 合併 main `6ea1d2b`，Vercel 正式部署 READY；lucissicare.com 主要頁面 200、`/blog` 轉址、未知路徑 404、sitemap 正常。
- Shopify 運費：黑貓宅配 146、順豐宅配 130（新增）、7-11／全家／萊爾富取貨 69，滿 1,500 免運，運送時間 1 至 2 個工作日。
- Shipy：取貨地址隱藏「黑貓宅配」「順豐宅配」。Storefront 購物車實測：住址只見兩種宅配，各超商門市只見自己的 69，滿額免運。
- Shopify Flow：COD 宅配 Flow 條件改「黑貓宅配」。三個超商 COD Flow 仍啟用（超商仍經 ShipAny 出貨，改綠界時再停用）。
- ShipAny CARE 設定檔：新增「宅配（順豐）」規則（包括「順豐宅配」→ 順豐台灣），運費試算確認順豐台灣可送貨上門。黑貓規則維持無條件備援。

TapPay ATM：店主同日決定保留（不比照 LUCISSI），網站付款文字已加回 ATM 轉帳。

尚未執行：SiteGiant／綠界 C2C、Shopify 隱私權政策（SiteGiant 上線時加入 SiteGiant、綠界；運送政策已於 11/18 改寫）、確認 SAENGAK Order Sync 的 `write_orders`（2026-11-19 已確認具備）。
尚未驗證：真實結帳的預選運費（需真人通過 Turnstile）、第一筆順豐宅配訂單的 ShipAny 草稿、停權流程的真實訂單。步驟與細節見 [物流與金流上線清單](LOGISTICS_PAYMENTS_PLAN.md)。

## 上線前全面盤點、SEO 與物流金流比照 LUCISSI（2026-11-17，分支 `claude/pre-launch-review-seo-0c8078`，[PR #121](https://github.com/charlie6989/saengak_web/pull/121) 已於 2026-11-17 合併部署，正式切換結果見上一節）

店主要求「徹底檢視上線前欠缺的部分、徹底處理 SEO、所有金流物流比照 LUCISSI website」。

**物流與金流（程式已完成；正式切換進度見上一節）**：店主選定超商完全比照（NT$69、SiteGiant 開綠界 C2C）、「標準」改名「黑貓宅配」並新增「順豐宅配」NT$130、加 2 次拒收停權（原定停用 ATM，11/17 改為保留）、出貨時效改 1 個工作天內出貨／1–2 個工作天送達。程式、migration 與正式切換的 9 個步驟見 [物流與金流上線清單](LOGISTICS_PAYMENTS_PLAN.md) 最新一節。已驗證（本機）：Vitest 78 檔／808 項、build、verify:content、verify:supabase；Vite 開發站手機寬度確認購物車可選順豐／黑貓、預估運費 130→146、選擇會記住、無橫向捲動（本機沒有 Supabase，超商面板與 FAQ 超商文字只有單元測試）。

**SEO**：見下一節。結構化資料運費已改為最便宜的宅配（NT$130，比照 LUCISSI）；robots.txt 不擋 `/api/`（Google 算繪頁面要呼叫），只擋 `/admin`、`/profile`、`/auth/`。

**上線前仍欠缺（依影響排序；狀態取自既有紀錄，本輪未登入各後台重新回讀）**

1. 物流金流切換剩餘步驟（11/17 已完成部署、Shopify 運費、Shipy、宅配 Flow、ShipAny 規則）：SiteGiant 綠界、Shopify 隱私權政策（隨 SiteGiant 上線）。`write_orders` 已於 2026-11-19 確認具備（訂單檢視／編輯）。運送政策 11/18 已改寫發布。（ATM 已決定保留，不停用。）
2. 真實訂單端到端都還沒有：訪客實付後的同步／確認信／發票／認領；首筆黑貓 COD 送達→已付款→開票；首筆超商（切換後為綠界）取件、代收與追蹤號回寫。#1011 已取消退款，目前沒有有效的真實訂單。
3. Search Console：2026-11-18 店主同意後，在 GoDaddy DNS（`ns19/ns20.domaincontrol.com`）新增 `@` TXT `google-site-verification=…`（A／CNAME 未動），Search Console 網域資源 `sc-domain:lucissicare.com` 驗證成功；提交 `https://lucissicare.com/sitemap.xml`（44 個網址，以 Googlebot UA 抓取回 200 XML），剛提交時顯示「Couldn't fetch」為新資源常見狀態，待 Google 重新讀取；網址檢查首頁「URL is on Google／Page is indexed」，已要求重新索引。GA4 於 2026-11-19 加入並正式上線（PR #135，正式站送出資料、即時報表有使用者，見最上方）；Bing 已於同日驗證並提交 sitemap。
4. Facebook 登入：2026-11-19 審查已核准、App 已發布、正式站已開啟並重新部署（見最上方「Facebook 登入上線、GA4、Vercel 預覽變數」）；尚未以真實顧客帳號完成整個登入流程。
5. 寄件網域（已完成）：2026-11-19 晚間經 Shopify 支援在 Shopify 端修正，後台顯示「已驗證」，公開 DNS 第二組目標已可解析（見最上方「寄件網域驗證完成」）。DMARC（`p=reject`）未改。同日測試通知信回讀標頭：寄件者 `service@lucissi.com`，DKIM／SPF／DMARC 都通過。
6. 庫存（2026-11-19 Storefront 回讀）：6 件 SAENGAK 保養品都可購買；整件售完只剩「舒適純棉透氣內褲」（4 個規格皆 0），另有 13 件內著共 20 個規格為 0。售完商品不能下單，不阻擋上線。
7. 商品內容：內著材質 2026-12-04 從 NAS 補上 11 件、產地只補 1 件，仍缺 5 件材質與 15 件產地；2026-12-08 平口安全褲補上部分材質，剩 4 件（見「冰絲無痕平口安全褲補上部分材質」）（見最上方「內著材質與產地補上 11 件」）、（SEO 標題、收納包副標已於 2026-11-19 處理，見「商品 SEO 標題補上」；文章標題重複後綴同日改由程式去除，見「文章標題重複品牌後綴」）；「抗菌內褲」標籤沒有檢驗報告，2026-11-19 店主決定先不拿掉。SAENGAK、MEDION 化粧品登錄／PIF 紀錄不在 repo。
8. 法律文字：店主 2026-11-19 決定不送律師審閱。條款頁 4 句與商品頁「結帳由 Shopify 安全處理」已改成不提服務商（PR #134，見最上方「上線前待辦逐項處理」）。仍待：網站隱私權已新增 SiteGiant、綠界，Shopify 隱私權政策需在 SiteGiant 上線時同步。
9. 服務帳務：ShipAny 餘額（11/08 為 NT$500）、物流服務點列表 11/21 續約（當月有 ShipAny 出貨即免費）、API Pro 11/30 續約（NT$398／月，母站標籤頁與自動出貨需要）；2026-11-19 建議兩個都保留（見最上方「ShipAny 訂閱是否保留」）；Shipy 11/16 起 US$7.99／月；光貿服務到期日未知、2027 年 1–2 月字軌尚未配發、後台店主無法登入。服務點列表因正式站超商選店依賴它，建議保留。LINE Pay 手續費（2.8%）店主決定先不申請調降。
10. 監控：Sentry 建議保留（免費錯誤監控，結帳出錯時才會知道），店主表示帳號應該在公司信箱底下（未回讀確認）；伺服器事件未實際驗證。Supabase 外洩密碼保護需付費方案。SAENGAK Order Sync 已於 2026-11-19 發布 v4 移除運送權限，Shopify 不相容警告仍在，待自動偵測或店主提交相容聲明表單（2027-07-01 前）。
11. 其他：分享預覽圖 `og-image.png` 已於 2026-11-19 改成品牌照片＋字標，字標同日定為正式版（見「網站預設分享圖改版」）；Safari 無痕驗證改為顯示說明與重新驗證（PR #134 已合併部署，未在真實 Safari 無痕驗證）；waaship 已於 2026-11-19 移除；PR #117 預覽開關已刪除、Preview 的 `SHIPANY_CLIENT_KEY` 已改為只套用 Production（2026-11-19，見最上方）；#1011 顯示重量 0.0 kg（當時商品重量未設；2026-11-18 已補上估算重量，組合商品除外，見最上方「商品重量補上」）。

## SEO：伺服器產生 head（2026-11-17，已併入上述分支，未推送、未部署）

- 程式碼：`middleware.js` 改成 `middleware.ts`，為每個網頁寫入路由 head、結構化資料（Organization／WebSite、Product＋BreadcrumbList、BlogPosting），以及給爬蟲的隱藏文字；未知路由、查無商品或文章回 404；canonical 308 轉址。`vercel.json` 新增 `/blog`、`/brand-story`、`/terms-of-service`、`/product`、`/search` 的永久轉址，站內連結改用 `/products`。商品／文章卡片改成連結；FAQ 收合時答案仍在 DOM；sitemap 加入文章；新增 `favicon.ico`、preconnect、`lang="zh-Hant-TW"`、首頁標題，robots.txt 擋 `/auth/`（原本也擋 `/api/`，合併後移除）。
- 已驗證（本機）：Vitest 77 檔／795 項、typecheck、build、verify:content（131 檔）通過。另把 `dist/index.html` 當殼層、以唯讀 Storefront 公開資料跑 middleware：商品、文章、分類頁 200，查無商品、文章、路由 404。Vite 開發站實測換頁時 canonical 只有一個、JSON-LD 會換掉、FAQ 答案收合時仍在 DOM、卡片連結與收藏按鈕都正常。
- 已驗證（Vercel 預覽 `saengak-web-d2ux`，提交 `3ca72fa`，2026-11-17，以 23 小時分享連結讀取）：middleware 正常載入。`/`、`/products`、`/faq`、`/about`、商品、文章 200（約 0.3–0.9 秒）；`/no-such-page`、`/product/999999999`、`/blog/no-such-article` 404；`/blog`→`/community`、`/search`、`/product`→`/products`、`/brand-story`→`/about`、`/terms-of-service`→`/terms`、結尾斜線皆 308。以 Googlebot UA 取 HTML：每頁 title、description、canonical（`https://lucissicare.com/...`）正確；首頁 Organization＋WebSite；商品頁 Product（價格、InStock、運費 130、退貨政策、5 張圖）＋BreadcrumbList；文章 BlogPosting＋BreadcrumbList；`/products` HTML 內有 27 個商品連結；sitemap 44 個網址；robots.txt 只擋 `/admin`、`/profile`、`/auth/`；`/admin` 回 `x-robots-tag: noindex`。Chrome 開商品頁無主控台錯誤，購物車顯示順豐宅配 NT$130（預設）／黑貓宅配 NT$146 及超商取貨。
- 預覽讀的是正式 Supabase：超商運費仍顯示 NT$60（當時運費 migration 尚未套用，11/17 已以版本 `20261117125105` 套用），屬預期；合併後若未同時改 Shopify 運費名稱，購物車會顯示「黑貓宅配／順豐宅配」而結帳頁仍是「標準」，所以要與正式切換一起上。
- 未驗證：結帳頁依名稱預選運費（預覽網址不在 Turnstile 白名單，且 Shopify 運費尚未改名）。（`/blog/` 兩跳轉址已於 2026-11-19 改成一跳，見最上方「舊網址結尾斜線一次轉址」。）

## 測試訂單清理與發票作廢（2026-11-09，店主要求「測試訂單都取消，有發票也作廢」）

- 逐筆檢查 Shopify 未取消訂單：#1003、#1004、#1005 有 Shopify「測試訂單」標示（金流測試模式）；#1002 由 SAENGAK Order Sync 匯入，`is_sandbox_test=true`、實收 0。四筆已取消（退款選「稍後」、不重新入庫、不通知顧客、員工備註註明測試）；網站資料庫沒有這四筆，Shopify 時間軸也沒有發票紀錄。ShipAny 中 CARE 的 #1003–#1005 草稿早已取消，#1002 從未匯入；列表中其他商店的同號訂單未動。
- #1011（11/07，店主帳號，TapPay 實刷 NT$277，發票 HV14744580）沒有測試標示，經店主確認為測試後：取消並退款至原卡（時間軸「已將 $277.00 TWD 退還至 TapPay」）、重新入庫、不通知；ShipAny 草稿同步取消；發票作廢完成（光貿回讀 99，作廢時間 11:00），流程見 [INVOICE_STANDARD.md](INVOICE_STANDARD.md)。
- 結果：Shopify 目前沒有未取消的訂單；網站資料庫唯一一張已開發票已作廢。#1006、#1007 的發票工作維持 `manual_review`（SHOPIFY_TEST_ORDER，從未開票）。
- 同日：Shopify 貨到付款說明改為宅配／超商通用文字（店主同意）；超商取貨網站流程暫開開關測到選店為止，結帳被 Turnstile 擋下，開關已關回（見 [STORE_PICKUP.md](STORE_PICKUP.md)）。

## 超商取貨正式開放（2026-11-09 12:54）

- 店主決定「改文字再開」：PR #118（FAQ、商品頁標籤、內容檢查）合併部署、Shopify 運送政策改寫並回讀，之後把 `store_pickup_enabled` 改為 true。正式站回讀：門市搜尋 API 200、購物車出現超商取貨、商品頁標籤「黑貓宅配・超商取貨」。細節與待盯事項見 [STORE_PICKUP.md](STORE_PICKUP.md)。
- 待盯：首筆真實超商單的 DELIVERED 時點；ShipAny 儲值。商品頁價格旁運費說明已加註超商 NT$60（PR #119）。

## 超商取貨第一版（2026-11-09，開放前紀錄）

- 店主決定開放全家、7-11、萊爾富，運費 NT$60、達免運門檻免運（目前門檻 NT$1,500），同時提供取貨付款。
- 程式已完成選店畫面、門市搜尋 API、建立結帳時寫入門市與 ShipAny token 輪替，全部在 `site_settings.store_pickup_enabled`（預設 false）後面，正式站顧客看不到。細節、未確認事項與開啟步驟見 [STORE_PICKUP.md](STORE_PICKUP.md)。
- 11/09 進度：店主建立 CARE 專用 ShipAny token 並設定 Vercel；migration 已套用正式資料庫（版本 20261108174448）；token 加密保存（PR #111）；以管理員診斷讀到真實門市資料並調整解析器（PR #112）。正式站可解析門市：全家 4,431（全家店到店）、7-11 7,052（順豐）、萊爾富 1,604（順豐）。開關仍為 false。
- 11/09 實測（Shopify #1012，未付款，測完已取消，ShipAny 草稿同步取消）：收件地址 `[002816] …` 被 ShipAny 辨識為全家板橋板農店（便利店／自提點取貨），門市寫入格式確認可用。但物流規則未命中：後台自訂運費的 code 為 `custom`，全家規則（平台運送方式包括「全家」）不成立。細節見 [STORE_PICKUP.md](STORE_PICKUP.md)。
- 11/09 Shopify 運費已上線：新增全家取貨、7-11取貨、萊爾富取貨（各 NT$60、滿 NT$1,500 免運），安裝 Shipy（Premium 試用，11/16 起 US$7.99／月）依收件地址是否為 `[門市代碼]` 與 `_pickup_carrier` 隱藏運費。Storefront API 實測：宅配購物車只看到「標準」，選某家超商只看到該家運費，滿額皆免運。Shipy 的屬性條件在屬性不存在時判定錯誤，第一次加入全家運費曾讓宅配購物車看到 NT$60，已立即刪除並改規則後重新加入。細節見 [STORE_PICKUP.md](STORE_PICKUP.md)。
- 11/09 ShipAny 物流規則（店主同意）：CARE 設定檔新增「7-11店取（順豐）」「萊爾富店取（順豐）」，順序為全家店到店 → 7-11 → 萊爾富 → 黑貓宅配，重新載入確認已保存。
- 11/09 實單測試（店主同意，Shopify #1013–#1018，皆已取消、未出貨）：結帳頁每家只出現自己的運費，COD 可選，ShipAny 依 `[門市代碼]` 辨識全家／順豐門市並讀到代收 NT$159。發現 ShipAny 規則「包括」是清單完全相符，只寫「全家」比對不到「全家取貨」；三條規則補上完整運費名稱後，#1016 全家店到店、#1017／#1018 順豐台灣皆命中。
- 11/09 取貨付款：店主決定「現在就加進 Flow」。新增並啟用「COD 全家取貨／7-11取貨／萊爾富取貨後自動標記已付款」三個 Flow（DELIVERED＋COD＋PENDING＋運費名稱完全相符），宅配 Flow 未改。風險：尚未確認 ShipAny 超商單的 DELIVERED 是到店還是取件付款。
- 11/09 網站完整流程驗證（PR #117 預覽專用開關，正式開關未開）：預覽網站選 7-11一勝門市 → 會員登入（店主本人）→ 網站建立結帳 → Shopify 只出現「7-11取貨 $60」→ 貨到付款下單 #1019 → 網站資料庫同步為會員訂單、ShipAny 草稿命中順豐台灣、代收 NT$80。測完已取消，三邊皆同步。
- 阻擋：首筆真實訂單需確認 DELIVERED 時點；正式站「訪客＋超商取貨」未以真人驗證（預覽無 Turnstile 金鑰）。PR #117 是否合併、預覽的 `SHIPANY_CLIENT_KEY`／預覽開關是否保留待店主決定（2026-11-19 已處理，見最上方）。COD 付款說明已改為通用文字。開關 `store_pickup_enabled` 仍為 false。
- 「物流服務點列表」11/21 起收費（NT$398／月，有經 ShipAny 出貨的月份豁免），店主決定繼續做，不取消。

## 訪客結帳營運決策（2026-11-09）

- 店主決定：訪客 Email 長期保存（不設自動刪除期限）；沒有載具的個人發票照常開立並寄到顧客 Email；客服以 Email 查詢訪客訂單。
- 程式查核：無載具個人發票本來就開到光貿會員載具（`amego.ts` 不會留空載具），未填通知 Email 時，資料庫以訂單 Email 補上（`20261022000000_cod_collection_invoicing.sql`）；資料庫沒有刪除 `private.guest_order_contacts` 的排程。客服查詢走 Shopify 後台訂單搜尋 Email，網站後台不顯示訪客 Email。
- 本次變更：隱私權政策新增「訪客結帳資料」用途、訪客 Email 長期保存（可請求刪除，法定紀錄除外）與無載具發票寄送說明，隱私頁「最後更新」改為 2026-11-09（其他政策頁日期不變）。typecheck、Vitest 729 項、verify:content 通過，本機預覽 `/privacy` 文字正確、無主控台錯誤。
- PR #108 已合併（892c98f）。
- **正式開啟（2026-11-09 00:04 台北時間）**：店主要求「合併並驗收」後，將正式 Supabase `site_settings.guest_checkout_enabled` 改為 true 並回讀。回復方式：改回 false（只停止新的訪客結帳，既有訂單與 webhook 照常處理）。
- 正式站驗收（自動化、未登入的乾淨瀏覽器）：API 不帶驗證回 400 `TURNSTILE_TOKEN_REQUIRED`、帶假 token 回 403 `TURNSTILE_VERIFICATION_FAILED`，代表開關已生效且伺服器驗證有作用；Vercel Production 有 `VITE_PUBLIC_GUEST_CHECKOUT_TURNSTILE_SITE_KEY` 與 `TURNSTILE_SECRET_KEY`。iPhone 13 模擬與 1366×900 桌機：購物車顯示「訪客結帳」與「登入結帳（使用會員優惠）」，展開後顯示會員優惠提示、Email 欄（自動聚焦）、Cloudflare「Verify you are human」；空 Email 送出顯示「請輸入有效的 Email…」，未完成驗證送出顯示「請先完成安全驗證，再進行訪客結帳。」，手機上送出按鈕在可視範圍內。
- 真人驗證排查（11/09 00:15–00:35）：店主先用 iPhone Safari 無痕視窗測試，Cloudflare 一直停在「Verifying…」，00:20 先將開關改回 false。Cloudflare Turnstile 後台（widget `LUCISSI CARE guest checkout`，site key 與正式站一致，Managed、3 個 hostname）顯示 24 小時內 lucissicare.com 發出 24 次挑戰、0 次通過：Electron 16（內建瀏覽器自動化）、HeadlessChrome 2（自動化測試）、Mobile Safari 6（店主無痕視窗），全判定為 bot。hostname 設定正常，原先懷疑 10/16 驗收後未加回 lucissicare.com 不成立。推測原因是 iOS 17 起 Safari 無痕模式預設開啟「進階追蹤與指紋保護」，會讓 Turnstile 卡住。00:25 開關改回 true。
- **正式站真人驗收通過**：店主用 iPhone 一般模式（非無痕）完成 Cloudflare 驗證，按「以訪客身分前往結帳」後看到 Shopify 結帳頁；資料庫回讀新增一筆 `shopify_checkout_links`（checkout_kind=guest、無 user_id、建立於 2026-11-08 16:35 UTC），證實正式站 Turnstile 伺服器驗證、購物車建立與訪客連結寫入皆正常。未付款，故尚未形成訂單。
- 未驗證：正式站訪客實際付款後的訂單同步、確認信、發票開立與以同 Email 註冊後認領（10/16 在隔離環境以測試卡通過，正式站未付款實測）。店主 11/09 另以 Facebook App 內建瀏覽器測試訪客結帳驗證可通過；LINE、Instagram 內建瀏覽器未測。Claude app 內建瀏覽器失敗是因受自動化控制，不代表顧客端問題。已知限制：Safari 無痕模式的顧客可能卡在驗證，可考慮在驗證旁加提示（改用一般模式或登入結帳）。

## 專欄文章分享預覽（2026-11-08，PR #106 已合併上線）

- 現況（11/08 以 facebookexternalhit、line-poker UA 實測正式站）：商品頁分享預覽早已正確（商品名稱、說明、主圖）；`/blog/:handle` 文章頁有 Facebook／LINE 分享按鈕，但爬蟲拿到的是網站預設標題與圖片。
- 程式：`middleware.js` 對連結預覽爬蟲的 `/blog/<handle>` 也改寫到 `api/share/product.ts?article=<handle>`（Vercel Hobby 函式數量已滿 12，文章與商品共用同一個函式）。函式以 Storefront 取前 50 篇文章比對 handle，只接受帶公開標籤的文章，標題／說明優先用 SEO 欄位，否則用文章標題與摘要，並套用與網站相同的舊店名改寫（抽成 `src/domain/storefrontCopy.ts` 共用）。圖片用網站文章卡片的編輯圖，另存 1200×630 JPG（`public/images/lucissi-v5/share-*.jpg`，部分平台不支援 WebP）；沒有編輯圖時用 Shopify 文章圖。
- 驗證：本機 typecheck、lint、Vitest 729 項、build 通過；PR #106 預覽部署的 `/api/share/product?article=how-we-review-products-and-content` 回傳正確文章標題（已改寫為 LUCISSI CARE 編輯團隊）、摘要與 share-standards.jpg。11/08 合併（6d32ff5）後以 facebookexternalhit UA 實測正式站 `/blog/how-we-review-products-and-content`：og:title、og:image（share-standards.jpg，200 image/jpeg）正確，帶 `x-robots-tag: noindex`；一般瀏覽器仍拿到 SPA。分享函式只處理 GET，HEAD 回 405（商品頁原本即如此，爬蟲使用 GET，不影響）。

## Meta 與 Shopify 寄件網域現況（2026-11-08 晚間更新）

- Meta 商家驗證：Business portfolio「Lucissi」顯示 BUYYUI CLOTHING LIMITED COMPANY 於 2026-11-08 驗證通過（Verified）。App「LUCISSI」Required actions 為空，Publish 頁顯示「All required app settings are complete」。
- App Review：送審頁五個步驟（Verification、App settings、Allowed usage、Data handling、Reviewer instructions）皆已完成；店主 11/08 同意送審並確認勾選 Meta Platform Terms 與 Developer Policies，已於 2026-11-08 送出。App Review 頁狀態為「Review in progress」（Meta 表示多數 20 天內審完），申請項目為 `email`、`public_profile`。審核通過後再發布 App（目前仍 Unpublished），並開啟 CARE `VITE_FACEBOOK_LOGIN_ENABLED=true` 與 LUCISSI `VITE_SUPABASE_FACEBOOK_ENABLED=true` 後重新部署。
- Shopify 寄件網域：店主 11/08 同意後，已在 GoDaddy 的 lucissi.com DNS 新增 6 筆 CNAME（`mailerm5s`、`m5s._domainkey`、`m5s2._domainkey`、`mailer6h3`、`pdk1._domainkey.mailer6h3`、`pdk2._domainkey.mailer6h3`，指向 Shopify 設定頁列出的 `*.email.myshopify.com`）。GoDaddy 權威伺服器與 1.1.1.1、8.8.8.8 皆查得到；Shopify 設定頁按「我已更新 DNS 記錄」後 6 筆皆顯示綠勾，但總狀態仍為「需要設定」，通知頁仍說明以 shopifyemail.com 備用地址寄出，待 Shopify 更新總狀態（最長可能 48 小時）後再確認。既有 DMARC `p=reject`、SPF `include:secureserver.net -all` 未變更。DNS 另有一筆既有 `mailer55r` CNAME 指向另一個 `*.email.myshopify.com`（推測為較早的 Shopify 設定），未動。

## 上線前第二輪全面檢查（2026-11-08 下午：會員、資料庫、商品頁、搜尋、價格）

- 價格：Storefront 27 件商品逐一比對，商品頁顯示的售價、劃線原價、「現省」金額都與 Shopify 預設規格一致；切換規格（冰絲無痕中腰 薄荷綠／M）價格正確改為 NT$75；購物車兩件商品小計 NT$274、預估運費 NT$146、「再消費 NT$1,226 免運」計算正確；售完商品按鈕為「此規格已售完」且不能加入購物車。
- 規格價格（店主同意「改成一致」後已在 Shopify 修改並回讀）：冰絲無痕中腰三角褲 薄荷綠／M、薄荷綠／XL、雪霧藍／M、雪霧藍／XL 由 NT$75 改 NT$54；純棉高腰舒適內褲 雪紗白／L、藍白花／XL 由 NT$86 改 NT$66；純棉高腰防漏生理褲 極雅黑／L 由 NT$73 改 NT$69。Storefront 回讀三件商品各規格同價，正式站商品頁顯示 54／66／69 與劃線原價 100／120／120。只有慕斯兩種容量（160 ml NT$645、30 ml NT$321）維持不同價。另外，雲朵純棉中腰三角褲、側邊細帶純棉三角褲的原價等於售價（NT$109），網站不顯示劃線價，但 Shopify 資料可清掉原價。（2026-12-04 已清掉，見「單品劃線價移除」。）
- 搜尋與分類：濕巾 4、內褲 14、凝膠 5、MEDION 1、saengak 7、亂碼 0（顯示空狀態）；私密保養 9、舒適內搭 17、生理期照護 5；排序程式為價格升降並把售完排最後；整輪無 JavaScript 錯誤。
- 優惠：`/api/shopify/discounts` 回 WELCOME100、FREESHIP（皆 active、滿 1,500、每人一次），與 `/promotion` 文字一致。Supabase `promotions` 的 SAVE15、SPECIAL30（Shopify 已停用且過期）原仍為 `is_active=true` 可被公開讀取，已以 migration `20261108073443_deactivate_retired_promotions` 改為 false 並回讀。
- 資料庫安全：public 15 張表全開 RLS；以公開金鑰讀 profiles、orders、order_items、order_invoices、order_fulfillments、user_coupons、user_favorites、shopify_checkout_links、partner_member_perks 皆 permission denied，user_social_accounts 0 筆；`get_admin_profiles`、`claim_guest_orders` 對 anon 皆 permission denied。
- 會員與訂單資料：11 位會員皆有 profile；#1011 已付款且有發票。#1006（NT$826）、#1007（NT$2,720）是 8 月 TapPay 測試模式訂單，資料庫顯示已付款未出貨、發票工作標為 SHOPIFY_TEST_ORDER，會出現在後台訂單與營收統計，店主 11/08 同意後已在 Shopify 取消（退款選「稍後」即不退款、不重新入庫、不通知顧客，員工備註註明測試訂單；兩筆原本就已封存）。Shopify 顯示已取消／無需出貨，網站 `orders` 經 webhook 同步為 `cancelled`。ShipAny 回讀（11/08）：這兩筆（Shopify ID 8330730242115、8339114950723）已自動同步為「訂單取消」，不需另外刪除；CARE 在 ShipAny 只剩 #1011 為「已草擬」待出貨。
- 會員頁保護：未登入開 `/admin`、`/admin/orders`、`/admin/members` 只顯示管理員登入；`/profile`、`/welcome` 轉到 `/login`。
- 修正（程式碼，本分支）：`/admin`、`/profile`、`/forgot-password`、`/reset-password` 改為 noindex；商品 JSON-LD 在規格價格不同時改用 AggregateOffer（lowPrice／highPrice），避免只標最低價而與頁面預設售價不一致（例：慕斯 321／645）。
- 未處理：商品頁的 og:title／og:image 由前端設定，LINE／Facebook 分享預覽仍只顯示網站名稱，需伺服器端產生 meta 才能修正。

## 上線前全站檢查（2026-11-08，店主要求「徹底檢查並修復到上線狀態」）

- 檢查範圍：typecheck、Vitest 73 檔／719 項、build、`verify:content`、`verify:production`（24 項全過）；以 headless Chrome 開正式站 sitemap 全部 38 個網址加 15 個額外路由（桌機 1366px、手機 375px，共 81 次），記錄 console 錯誤、失敗請求、破圖、橫向捲動、h1 與 meta；Storefront 395 張商品圖逐一 HEAD；手機慢速 4G 量 LCP／CLS；Supabase 安全與效能 advisors；OAuth 起始導向。
- 正式站原有結果：無 JavaScript 錯誤、無橫向捲動、每頁都有 meta description；兩張 Shopify CDN 圖片偶發 503，重抓 200。
- 修正（程式碼，PR #94）：
  - 首頁輪播只有第一張用 h1，其餘改 h2；登入、註冊、忘記密碼、重設密碼頁標題由 h2 改 h1。
  - `/product`（無商品編號）原本永遠停在「正在載入商品資料」，改導向 `/products`；找不到的商品頁改為 `noindex, nofollow`。
  - 版面跳動：商品主圖預留 1:1 空間並加 `srcset`（手機抓 600–900px）；商品列表、常見問題、LUCISSI Talk、文章頁的外層加 `flow-root`，避免 `mt-24` 穿透到 body 讓整頁下移；頁面切換時的 Suspense 佔位由英文「Loading...」改為同色滿版空白。本機量測商品頁 CLS 0.314→0、列表 0.395→0、常見問題與 Talk 0.118→0。
  - `vercel.json`：`/assets/*`（檔名含雜湊）加一年 immutable 快取，`/images/*` 快取一天。
- 修正（正式環境，已生效）：
  - Shopify「Saengak 益生菌私密舒緩凝膠」說明中失效的 `desc_04` 圖片（CDN 404）已從後台移除並儲存，後台回讀剩 `desc_05`、`desc_06`。Storefront 快取更新前仍可能讀到舊說明。
  - Supabase migration `20261107180107_revoke_anon_get_admin_profiles`：收回 anon 執行 `get_admin_profiles()` 的權限（函式內本來就檢查 admin），回讀 anon=false、authenticated=true。
- 已上線並驗證（PR #94 合併為 `b8b3e3c`，部署 `dpl_CUFXbf3Kcx8fzxTSuKbAFRYejXrq` READY）：`verify:production` 24 項全過；`/assets/*` 回 `max-age=31536000, immutable`、`/images/*` 回 `max-age=86400`。重新爬正式站 81 次頁面載入：0 個 console 錯誤、失敗請求、破圖、橫向捲動，每頁剛好 1 個 h1。Storefront 商品圖 394 張全部 200（凝膠說明的失效圖已不在）。手機 CLS：商品頁、列表、FAQ、Talk、首頁皆為 0。LCP：一般 4G（9 Mbps、60 ms）首頁 1.5 秒、列表 2.3 秒、商品頁 1.8 秒；極慢網路（1.6 Mbps、150 ms）仍約 8–10 秒，主因是 SPA 要先下載約 165 KB（gzip）JS 再呼叫商品 API，屬架構限制，未在這次處理。`/product` 導向 `/products`，`/product/999` 為 `noindex, nofollow`。
- 會員信件：正式 Supabase Auth 使用 Resend SMTP（`noreply@auth.saengak.com.tw`，顯示名稱 LUCISSI CARE），先前已實寄並送達；寄件網域仍是 saengak.com.tw，不影響寄送。
- 已確認不需修改：`claim_guest_orders` 需登入且只認領已驗證 Email；其餘 advisors 為 RLS 寫法與未用索引等規模優化，資料量小不影響上線。Google、Facebook OAuth 都能導向各自登入頁（實際登入未測）。
- 11/08 追加處理：
  - Facebook 登入：用非管理員的 Facebook 帳號打開 App 2493428007846346 的授權頁，顯示「App not active」，代表 Meta App 仍在開發模式，一般顧客無法用 Facebook 登入（此 Chrome 的 Meta 開發者帳號不是該 App 管理員，無法切換模式）。程式改為預設隱藏 Facebook 登入／註冊按鈕與會員中心的綁定按鈕（已綁定的會員仍顯示狀態），Google 與 Email 登入不受影響。App 切成 Live 後，在 Vercel 設定 `VITE_FACEBOOK_LOGIN_ENABLED=true` 並重新部署即可恢復。
  - Shopify「退貨與取消規則」：退貨期限只能選 14／30／90 天、無限制或不接受，沒有 7 天，設定任何一個都會與已核可的 7 日規則矛盾，因此維持關閉，以已發布的退貨與退款政策文字為準。取消規則也維持關閉。
  - Shopify「法律聲明」：已發布，內容只用聯絡資訊政策中已核可的公司名稱、統編、登記地址、Email 與 LINE，未新增其他條文；公開 `/policies/legal-notice` 回讀 200。
  - Shopify 寄件信箱：02:35 已重新寄出驗證信，`company@lucissi.com` 收件匣（Spark）已收到「請驗證您的電子郵件地址」，連結 24 小時內有效，需店主點信中的「驗證電子郵件」按鈕。
- #1011 發票（11/08 10:05 回讀）：每日排程 09:33 執行後，工作改為 `issued`、`provider_status=99`，`order_invoices` 新增 HV14744580（issued），會員頁可讀到發票。11/08 09:05 與 10:05 兩次查 TapPay 後台都已登出，#1011 請款結果仍未確認；Shopify 寄件信箱 10:05 仍為未驗證。
- 11/08 11:10 店主登入 TapPay 後回讀：#1011（`D20261107Fgp9KV`）狀態「已請款」，是否請款過「是」，交易歷史為 11/07 04:07 授權成功、11/07 18:24 請款成功。凌晨 01:20 看到的「未請款」是後台尚未更新。入帳與撥款日未查。
- 11/08 11:15 Shopify 寄件信箱已驗證：以店主核准的全螢幕控制在 Spark 對驗證信按鈕「複製連結」，確認網址為 `gh2xgs-zf.myshopify.com/admin/sender_emails/verify` 後在 Chrome 開啟；通知設定頁不再顯示「未驗證」。寄件網域驗證（DNS）與 DMARC 仍為「需要設定」，未設定前 Shopify 以 `shopifyemail.com` 備用地址寄出，不影響寄送。
- 11/08 售完商品行為（正式站唯讀檢查）：7 件售完商品（Saengak 慕斯、噴霧、凝膠、3 組套組、舒適純棉透氣內褲）在商品頁顯示「此規格已售完」且按鈕為 disabled，嘗試加入購物車不會改變購物車；商品卡有「已售完」圖層。售完商品不會被下單，網站可在補貨前上線；是否補貨或改為隱藏由店主決定。
- 11/08 信箱與 Facebook 登入（店主要求與 LUCISSI 確認）：
  - 信箱：LUCISSI 主站程式（`charlie6989/LUCISSI_website` main）客服信箱也是 `service@lucissi.com`；GoDaddy 中它是 `company@lucissi.com` 的別名，實際收信已由 Shopify 驗證信證實。兩站一致，不需修改。
  - 舊 Facebook App：CARE 用 `2493428007846346`、LUCISSI 用 `1439919964902052`，以非管理員帳號打開授權頁都顯示「App not active」，兩者都未上線；本機 Meta 開發者帳號不是這兩個 App 的管理員。
  - 新共用 App：店主同意後建立 Meta App「LUCISSI」（ID `1415921654939372`，Facebook Login 用途，權限 `email`、`public_profile`），已設定兩站 Supabase callback（`tmqzkagkrzhioftvwbqo`、`dhktmpcvtoxcicqkwgpn`）、App domains、隱私權／條款／資料刪除網址（lucissicare.com）、Shopping 類別與品牌圖示。Meta 規定這兩個權限需商家驗證與 App Review 才能發布。
  - 商家驗證：建立商家帳號 Lucissi（ID `1153770094183727`，商家 Email `service@lucissi.com`），以公開紀錄 BUYYUI CLOTHING LIMITED COMPANY（統編、汐止地址相符）送審，身分證件由負責人本人上傳；Meta 顯示約 2 個工作天。
  - 尚未完成：App Review（資料處理問卷待店主確認答案、允許用途說明與操作錄影、審核員說明）、兩站 Supabase 改用新 App（App Secret 需店主親自貼上）、App 發布後才打開 CARE `VITE_FACEBOOK_LOGIN_ENABLED` 與 LUCISSI `VITE_SUPABASE_FACEBOOK_ENABLED`。
  - 11/08 下午進度：資料處理問卷已依店主確認填寫（處理者 Supabase〔日本、南韓、美國〕、Vercel〔美國〕、Shopify〔加拿大、美國〕；負責單位 BUYYUI CLOTHING LIMITED COMPANY，台灣；過去 12 個月無國安調取；政策選「以上皆無」）。店主同意後已勾選 email、public_profile 的允許用途。App 加上 Website 平台 `https://lucissicare.com/`，審核員說明已填（測試網址 `/login?fblogin=1`）。尚未送審，商家驗證仍在審核中。
  - 兩站 Supabase Facebook 設定已改用新 App（App ID 由 Claude 填入，App Secret 由店主親自貼上並儲存）；`/auth/v1/authorize?provider=facebook` 回讀兩站都是 `client_id=1415921654939372`。
  - PR #100 已上線（`4dad5da`）：正式站 `/login` 無 Facebook 按鈕，`/login?fblogin=1` 顯示按鈕，點擊後轉到 Facebook 並帶新 App ID。尚未以真實帳號完成整個登入流程（新 App 仍在開發模式，只有管理員可登入）。
  - 11/08 13:30 實測（新 App 開發模式，管理員帳號）：兩站第一次貼的 App Secret 都不正確，Facebook 回「Error validating client secret」；店主重新貼上後，CARE `/login?fblogin=1` 與 LUCISSI Supabase `/authorize?provider=facebook` 都登入成功，資料庫新增新 App 的 facebook identity，連到原有會員（未建立新帳號），會員名稱有值。正式開放仍需商家驗證通過、送出 App Review、發布 App，之後才設定 CARE `VITE_FACEBOOK_LOGIN_ENABLED=true` 與 LUCISSI `VITE_SUPABASE_FACEBOOK_ENABLED=true`。
  - 程式：CARE 的 Facebook 登入改為一律走 Supabase 標準 OAuth 轉址（原本的 JS SDK 會被 CSP 擋下並退回同一路徑），與 LUCISSI 一致；按鈕仍預設隱藏。
- 需店主處理（程式無法代做）：6 件 Saengak 保養品與 1 件內褲售完需補貨；Supabase「外洩密碼保護」需付費方案才能開；Facebook 登入要由 Meta App 管理員切成 Live 後才能開放；政策文字未經律師審閱。

## 退換貨規則與資料保存期間（2026-11-07，店主已核可內容；PR #90 已上線）

- 店主決定：比照 LUCISSI：收到商品的次日起 7 日內可退貨，退回運費由公司負擔，瑕疵、寄錯或缺件的來回運費由公司負擔，不提供直接換貨，收到退貨或解除通知的次日起 15 日內退款。只有密封護理品（濕巾、凝膠、慕斯、噴霧與其組合）拆除衛生密封後不適用 7 日解除權，內著不列入。資料保存期間比照 LUCISSI，不列固定年限。這些文字未經律師審閱。
- 程式碼：改寫 `/return-policy`，更新 FAQ、條款與隱私權頁；`src/domain/returnPolicy.ts` 以品名判斷密封護理品，商品頁與購物車顯示事前告知。
- 店主已核可：ATM 與貨到付款由客服確認帳戶後匯款退款（LUCISSI 頁面只寫信用卡）；除毛刀不列入拆封排除。
- 已驗證（本機）：typecheck、Vitest 73 檔／719 項、build、verify:content 通過。瀏覽器連正式 Storefront：濕巾商品頁與購物車顯示告知，內著與除毛刀不顯示；`/return-policy`、`/privacy` 內容正確，375px 無橫向捲動。
- 已驗證（Shopify 正式，11/07）：退貨與退款、運送、服務條款、聯絡資訊四份政策已發布，內容與網站一致；後台與公開 `/policies/` 頁回讀到相同文字。運送政策的 NT$146、滿 NT$1,500 免運、3 至 5 個工作天已對照 Shopify 運費設定。結帳頁尾「條款及政策」已列出退款、運送、隱私、服務條款與聯絡（開到結帳頁檢查，未送出訂單）。
- 已驗證（正式站 `lucissicare.com`，部署 `dpl_FMFQVWkEvgqZfSygv3ir5tJAEttE`，`c73c793`，READY）：`/return-policy`、`/terms`、`/privacy`、`/faq` 為新內容；濕巾商品頁與購物車顯示拆封告知，內褲與除毛刀商品頁不顯示。未送出訂單。
- 已驗證（Shopify 正式，11/07，店主要求）：隱私權政策關閉「使用自動化政策」，改為網站 `/privacy` 的文字（資料控管者、可能處理的資料、服務供應商與資料安全、與 LUCISSI 的會員資格互認、資料保存期間、查詢更正與刪除）。後台與公開 `/policies/privacy-policy` 回讀到新文字，Shopify 範本文字已不在頁面上。之後改網站 `/privacy` 時，要同步改 Shopify 這份政策，Shopify 不會再自動更新它。
- 未驗證或未處理：Shopify「退貨與取消規則」（預設規則）與法律聲明未設定。

## 客服信箱統一為 service@lucissi.com（2026-11-07，店主要求）

- 依據：GoDaddy 後台 `service@lucissi.com` 是 `company@lucissi.com` 的別名，信進同一個信箱；LUCISSI 已用它寄信。未寄測試信實測收信。
- 程式碼（未提交、未部署）：`src/content/site.ts`、`/welcome`、後台設定預設值與測試改用 service@；`verify:content` 封鎖 `company@lucissi.com`、`service@saengak.com.tw`。退換貨與條款頁只換信箱，文字不變。
- 正式環境（已生效）：Shopify 商店電子郵件改為 service@；Supabase `site_settings.contact_email` 由 `service@saengak.com.tw` 改為 service@ 並回讀（目前只有管理後台讀取此欄位）。
- 已上線：PR #89 合併部署為 `88ad4b2`（Vercel READY、main CI 通過）。正式站 40 個 JS 檔查得到 service@，查無 `Company@lucissi.com` 與舊社群文案；`/sitemap.xml` 共 38 筆，不含測試商品。未以瀏覽器開啟正式站頁面。
- 歷史文件中的 `company@lucissi.com` 是當時紀錄，未修改；街口與 TapPay 申請資料的聯絡信箱也未變更。
- 11/08 再確認（GoDaddy Email 及 Office，唯讀）：lucissi.com 只有 `company@lucissi.com` 一個信箱，`service@` 是它的別名（1/50），沒有獨立密碼，也沒有轉寄設定。Mac 的 Spark 已有 `company@lucissi.com`，service@ 的信會進這個收件匣，不需另外加帳號。Shopify 通知設定仍顯示寄件信箱「未驗證」、網域驗證「需要設定」，驗證信要到 `company@` 收件匣點開。

## Shopify 與 ShipAny 設定變更（2026-11-07，店主核准，正式環境已生效）

- Shopify `gh2xgs-zf`：預設語言由英文改為繁體中文；商店電子郵件改為 `service@lucissi.com`（見下節）；結帳的運送電話改為必填；`金流驗收測試－請勿購買` 改為草稿；測試訂單 #1004–#1007（皆 test=true）已封存，未取消或退款。
- ShipAny：CARE 測試草稿 #1003–#1007 已取消，比對依據是參考編號中的 Shopify 訂單 ID；LUCISSI 的草稿未動。
- 已驗證：結帳頁為繁體中文、電話無「選填」；訂單確認信預覽主旨為「訂單 #9999 已確認」；Storefront 語言為 `ZH_TW`，查不到測試商品；訂單 JSON 回讀 #1004–#1007 都已封存；正式站首頁與 `/api/shopify/discounts` 正常。未建立真實訂單，尚未實收中文信件。
- 未完成：寄件信箱驗證需店主點驗證信（見下節）；寄件網域驗證與 DMARC 未設定，顧客信件仍由 `shopifyemail.com` 備份地址寄出。#1003（test=true）與 #1002（test=false，NT$46，來源為 SAENGAK Order Sync）在 Shopify 仍未封存，待店主判斷。
- 折扣：SAVE15、SPECIAL30 已在 Shopify 停用（使用次數皆 0，會員領取 0 筆）。Supabase `promotions` 兩筆仍是 `is_active=true`，由 `HIDDEN_PROMOTION_CODES` 擋下，網站不顯示也不能領取，所以清單保留。
- 商店預設語言改為繁中後，後台通知範本的預設文字也變成繁中；如新增語言或市場，要重新確認結帳語言。

## 內容與 sitemap 修正（2026-11-07，本機，未提交、未部署）

- 程式碼：`/sitemap.xml` 排除內部驗收商品（判斷規則移到 `src/domain/testProducts.ts`，與前台共用），固定頁改列 `/community`，移除只會轉址的 `/brand-story`、`/blog`。`/blog` 改導向 `/community`；手機選單與網站地圖頁改連 `/about`。
- 文案：`/community` 與文章頁改用「LUCISSI Talk」，移除「健康知識分享社群」「最嚴格的加密標準」與沒有對應功能的會員說明；文章日期固定以 zh-TW 顯示（原本在英文瀏覽器的手機版會顯示錯誤）。`verify:content` 新增這些封鎖句段。
- 已驗證（本機）：typecheck、Vitest 72 檔／706 項、build、verify:supabase、npm audit 通過；build 產出的 sitemap 共 38 筆、不含測試商品。瀏覽器確認 `/blog` 轉到 `/community`、`/brand-story` 轉到 `/about`、`/blog/:handle` 正常，375px 無橫向捲動。
- 未驗證：本機沒有 `.env.local`，`/community` 顯示的是備用文章，未連 Shopify。正式站 sitemap 要部署後才會更新。

## 服務現況補查（2026-11-07，唯讀）

- TapPay（信件）：11/06 收到正式開通核准；月提領額度 50 萬、撥款 5 天；LINE Pay 已回覆補件，等待審核。提高額度與 NT$36,750 對帳的詢問，信中未見回覆。Shopify 11/07 04:40 的通知確認 LINE Pay、街口已停用。後台撥款明細未查看。
- 光貿（信件）：#1011 開立通知為發票 HV14744580、2026/11/07、NT$277，代表 11–12 月字軌已可使用；11/01 收到光貿開給公司的發票。到期日與帳務後台未查看。
- ShipAny（信件）：API 系統對接服務已續訂至 11/30。物流服務點列表於 11/07 開始試用，11/21 起收費，取消期限 11/20。運費帳戶額度未查看。
- Shopify Flow：「COD 宅配送達後自動標記已付款」作用中、近期未執行，最後編輯 10/20。「Recover abandoned checkout」也是作用中。
- Vercel：Production 為 `257d212`、READY；Production 環境有 `SENTRY_DSN` 與 `VITE_PUBLIC_SENTRY_DSN`（只讀名稱，未讀值）。
- 光貿 API（11/07，店主提供 App Key，只查 `/json/invoice_query`、`/json/track_all`，金鑰未存檔）：#1011 為 HV14744580、C0401、`invoice_status=99`（光貿文件定義為上傳財政部的狀態「完成」）、NT$277，商品與運費三行相符，載具為 Email。11–12 月字軌 HV 使用中，自動配號，剩約 19,320 張；09–10 月 FT 還剩 7,701 張未用完。2027 年 1–2 月字軌目前查無資料。服務到期日與帳務 API 查不到，後台店主目前無法登入。
- Sentry：正式站前端程式含 Sentry DSN，CSP 也允許送出，所以回報是開著的；店主不確定有在使用，帳號歸屬未確認。
- ShipAny 後台（11/07，唯讀）：可用額度 NT$0，11/07 11:08 有一筆 NT$500 增值等待批准。#1011 為已草擬、未交運，黑貓常溫、上門取件、預估運費 NT$98；寄件地址是公司登記的汐止地址；包裹資料帶入 2×2×2 公分、0.05 公斤，非 COD。CARE 舊測試單 #1003–#1007 在 ShipAny 仍是已草擬。貨到付款紀錄為空。物流服務點列表 NT$398／月，11/21 自動續期，當月有收費運單可豁免；API Pro 11/30 自動續期。
- TapPay 後台（11/07，唯讀）：帳號已開通；正式 MGID 1 組（`charlieliu0809_00005_spfy_backup`，含 Direct Pay 3D、ATM、Apple Pay），與 Shopify 商家設定相符，正式收單商家 3 筆。#1011 交易狀態為「已授權」、尚未請款，NT$277，3D 驗證通過，預計 11/07 18:00 請款；查核時（約 12:40）尚未到請款時間。實際請款結果與入帳未驗證，後台未操作請款、退款或寄送報表。
- TapPay 後台（11/08 約 01:20，唯讀）：#1011（`D20261107Fgp9KV`）仍為「已授權」，「是否請款過：否」，交易歷史只有 11/07 04:07 授權成功一筆；預計請款日仍顯示 11/07 18:00。頁面說明首次請款失敗會於 T+1、T+2 自動再請款。未按「當日請款」。
- 請款時程（TapPay 文件「Each bank capture time」）：TapPay 在固定時間把當日授權的交易送銀行請款，部分銀行要到隔天清晨才回覆結果。例如中國信託批次是 18:00 送出、06:30 回覆、建議 08:30 後查詢；玉山是 23:30 送出、04:30 回覆、建議 06:30 後查詢。CARE 的收單帳號在 MGID 顯示為 `TW_TAPPAY`（TapPay 代收，`tppf_charlieliu0809_5808001`），文件表格沒有列出這類帳號的時程，實際收單銀行未確認。11/08 01:20 顯示未請款，可能只是銀行還沒回覆；應在 11/08 08:30 後再查，若仍是「已授權」且無請款紀錄，再寄信問 TapPay（support@cherri.tech）。
- ShipAny 後台（11/08，唯讀）：11/07 的 NT$500 增值已確認，可用額度 NT$500，應付與暫扣為 0。#1011 尚未交運。
- #1011 發票（11/08 01:03）：工作仍為 `provider_pending`、`provider_status=1`，`order_invoices` 無資料，等 09:00 排程回查。
- Search Console：目前的 Google 帳號對 `https://lucissicare.com/` 沒有權限，收錄狀況未知。Sentry 未登入，事件未查看；30 天內信箱沒有 Sentry 通知信，這不能證明回報正常。

## 上線前盤點（2026-11-07，唯讀，未變更任何正式設定）

本輪讀取 Shopify 後台、Storefront API、正式 Supabase、正式站頁面與結帳頁。為查看結帳頁建立過一個購物車，未輸入資料、未下單。ShipAny、光貿、TapPay 後台需要登入，Gmail 連接器權限不足，這些服務的現況本輪未確認。

**新發現，先前文件未記錄**

- 結帳頁與訂單信都是英文：Shopify 預設語言為英文，沒有發布繁體中文；訂單確認信預覽主旨為 `Order #9999 confirmed`。
- Shopify 的退貨、運送、服務條款、聯絡資訊政策當時都未設定（聯絡資訊標示為必要），結帳頁尾只有隱私權政策。11/07 已填寫，見本文件開頭。
- 商店聯絡信箱是個人 Gmail、沒有電話；顧客通知由 `shopifyemail.com` 寄出。Shopify 商店地址與公司登記地址不同；ShipAny 的寄件地址是登記的汐止地址（見上節）。
- SAVE15、SPECIAL30 在網站隱藏，但 Shopify 仍為使用中，折扣對所有顧客開放。
- 測試訂單 #1004–#1007 在後台仍是已付款、未出貨；#1006、#1007 已確認為 test=true，#1004、#1005 只依顧客名稱判斷。
- waaship 仍安裝（過去 30 天無活動），與「僅用光貿」的決定不一致。
- `金流驗收測試－請勿購買` 仍上架。前台顯示找不到該商品，但 `/sitemap.xml` 有列出。
- 16 件內著的商品內容欄位查無材質與產地文字（`care_specs` 都是空的）；圖片未逐張檢查。
- 6 件內著標籤含「抗菌內褲」，其中 3 件另含「性感內褲」。8 件商品的 SEO 標題自 10/19 快照後被清空，來源未查。
- 新商品「絨面收納包」沒有副標、重點與 SEO；`products-snapshot.json` 停在 10/19（27 件，目前 28 件）。
- 運送電話在 Shopify 結帳為選填（網站購物車另有電話欄位）；#1011 顯示重量 0.0 kg。
- repository 沒有 SAENGAK、MEDION 的化粧品產品登錄與 PIF 完成紀錄，這不代表尚未辦理。

**正式狀態回讀**

- Supabase：`guest_checkout_enabled=false`、運費 146、免運 1500、`cod_invoice_policy.enabled=false`；`order_fulfillments` 0 筆、`order_invoices` 0 筆。
- #1011：已付款、未出貨。發票工作為 `provider_pending`、`provider_status=1`，已有發票號碼，等下一次每日排程回查。
- 售完 7 件：舒緩凝膠、潔淨慕斯、修護精華噴霧、三個 SAENGAK 組合、舒適純棉透氣內褲。另有 10 件部分規格售完。
- 結帳頁付款方式：TapPay 信用卡、Tappay ATM、COD。`npm run verify:production` 本輪有執行，輸出只查看結尾部分，那部分都通過。

## 優惠頁 FAQ 顧客用語（2026-11-07，#85 店主已核准，已合併並部署，`812ebba`）

- 程式碼：`/promotion` 前三題 FAQ 與「結帳自動套用折抵」步驟卡移除 Shopify 後台用語；規則內容未變更。`verify:content` 新增封鎖詞，`Shopify Checkout` 只封鎖 `src/pages/promotion/`，並略過 `*.test.ts(x)`。
- 已驗證（本機）：typecheck、Vitest 72 檔／702 項、build、verify:content（172 檔）、verify:supabase、npm audit 通過；新規則在舊文案上確實失敗。瀏覽器開啟本機 `/promotion` 讀取新文案，畫面無 Shopify、後台字樣。本機沒有 `.env.local`，優惠卡資料未載入，未檢查有資料時的卡片。
- 已驗證（正式站）：`main` CI 通過，Vercel Production 部署 `158abea` 完成。從 `lucissicare.com/promotion` 的入口抓取 51 個 JS 檔，新 FAQ 文案在優惠頁 chunk 內，`Shopify 官方後台`、`One use per customer`、`組合（Combinations）`、`Supabase 後台`、`Shopify 結帳頁計算結果` 都查無結果。未以瀏覽器開啟正式站頁面。
- 其他頁面的相同用語由 #86 處理，見下方。

## 上線前程式修正（2026-11-07，#80 已合併並部署，`5e910a9`）

**已上線的程式變更**

- 404 改為繁中頁面，含導覽與 noindex。
- `/promotion`：不再使用 Shopify 英文 summary；`SAVE15`、`SPECIAL30` 由 `src/domain/promotionPresentation.ts` 隱藏，領券 API 與前端都會拒絕；`FREESHIP` 的標題與副標由網站依實際門檻覆寫；移除「限時」與「長期有效」的矛盾文字。規則同時套用於 API、Supabase 備援與預設清單。
- 購物車顯示預估運費（NT$146／免運）與預估總計，免運資格以折扣後小計判斷。`formatTwd` 全站改為 `NT$` 標示。
- `/`、`/best-rated` 精選版位優先放有貨商品（`src/domain/featuredProducts.ts`）。
- `lucissi.com` 連結由 `LUCISSI_PUBLIC_URL` 單一常數控制，目前為 `null`；母站公開後改成網址即可恢復。
- `/privacy`、`/terms`、FAQ 移除草稿語氣；店主於 2026-11-07 核准法律文字與退換貨信箱 `Company@lucissi.com`，共用的最後更新日期改為 2026年11月7日（隱私權、條款、客服、退換貨、AdChoices 五頁）。隱私權頁仍未載明資料保存期間。未新增保存期間、退款天數或電話。
- 伺服器端失敗回報：`api/_lib/server-monitoring.ts` 把 webhook、發票與 COD 失敗送到既有 Sentry 專案，只送穩定代碼與白名單標籤。移除 Header 的 Email log；本機來源不再進正式與預覽環境的 CORS。
- SEO：商品頁 canonical 與 JSON-LD（不含評分）；`/sitemap.xml` 改由 `vite build` 產生並包含商品，商品清單在每次部署時更新，刪除 `public/sitemap.xml`；Noto Sans TC 改用可變字重，CSS 約由 242 KB 降到 35 KB。
- 分析代碼未加入，只新增 [CSP 準備筆記](ANALYTICS_CSP_NOTES.md)。

**已驗證（本機）**：Vitest、build、verify:content、verify:supabase、typecheck、npm audit（0 vulnerabilities）通過；1440px 與 375px 瀏覽器檢查 404、`/promotion`、`/`、`/best-rated`、`/privacy`、`/faq`、`/terms`、商品頁與購物車，無水平捲動。瀏覽器測試使用正式站公開的 Storefront 與 Supabase 讀取設定；`/api/shopify/discounts` 本機無 Admin 憑證，該頁實際走 Supabase 備援路徑，API 路徑由單元測試涵蓋。JSON-LD 在相同 script-src 規則下未被阻擋。

**已驗證（Vercel 預覽部署 `c3aa677`）**：部署成功；`/sitemap.xml` 回傳 XML，含 12 個固定頁與 28 個商品；`/api/shopify/discounts` 回 200，只有 WELCOME100 與 FREESHIP；404 為繁中且 noindex；商品頁只有一個 canonical，JSON-LD 正確；375px 購物車顯示預估運費 NT$146、預估總計 NT$166，無水平捲動。

**已驗證（正式站 `5e910a9`）**：main CI 通過；`/sitemap.xml` 回 XML，含 28 個商品；`/api/shopify/discounts` 來源為 `shopify_admin_api`，只有 WELCOME100 與 FREESHIP；`/promotion` 無隱藏代碼與英文 summary；`/privacy`、`/terms` 顯示 2026年11月7日；404 為繁中且 noindex；首頁本季精選沒有售完商品，footer 有 LINE QR code，無水平捲動；發票排程端點未授權回 401。

**尚未驗證**：Sentry 實際收到伺服器事件（需部署且正式環境有 DSN，本輪未送出測試事件）；已登入會員領取隱藏代碼的完整流程（單元測試涵蓋）；Search Console 收錄。Supabase Edge Functions 不在本次回報範圍內。

**首頁「超值組合」（#84，`e6e576d`，正式站已確認）**：區塊只放有貨商品。三個組合都售完，所以目前標題是「日常私密護理」、沒有分頁，顯示濕巾與 MEDION 凝膠；補貨後自動恢復「超值組合」與分頁（這個狀態只有單元測試）。商品本身未下架，仍可從商品頁與搜尋找到。

**待店主**：Shopify 折扣資料、SAVE15／SPECIAL30 的去留、資料保存期間；三個 SAENGAK 組合與另外三個單品的補貨；`/promotion` FAQ 仍有「Shopify 官方後台」等內部用語。本次沒有變更 Shopify、Supabase 正式資料、Vercel 設定或 TapPay。

## 顧客文字移除內部服務用語（2026-11-07，#86 店主已核准，已合併並部署，`158abea`）

- 程式碼：`/welcome`、購物車、Google／Facebook 登入錯誤、結帳錯誤訊息、FAQ、會員資料、訂單查詢、發票載具驗證與評價／提問錯誤訊息不再提 Shopify、TapPay、Supabase、光貿與後台設定；規則內容未變更。購物車顯示 API 英文訊息時，提到 Shopify／Storefront 的改為「建立結帳失敗 (狀態碼)，請稍後再試。」，其他訊息照舊顯示。
- 登入按鈕修正：原本只要錯誤是 `Error` 就回傳原始訊息，對應好的中文永遠不會顯示；改為一律回傳對應後的訊息。
- `/welcome` 仍可到達：登入、註冊、Email 驗證後導向，也列在 `/sitemap` 頁，所以一併修改。
- `verify:content` 新增全站封鎖句段，舊文案會失敗；`Shopify 結帳頁` 由 #88 改為全站封鎖。`Shopify Checkout` 仍只封鎖優惠頁：條款與管理後台還在使用。
- 已驗證（本機）：typecheck、Vitest 72 檔／704 項、build、verify:content。瀏覽器開本機站，確認 `/welcome` 提示、FAQ 兩題、Google／Facebook 登入錯誤、會員資料標籤、購物車免運提示、兩種結帳失敗訊息、訪客訂單查詢提示。登入狀態、優惠券、後端錯誤與訪客開關都是瀏覽器內模擬，未對正式服務寫入，也未建立訂單。
- 已驗證（Vercel 預覽 `saengak-web-d2ux`，提交 `9454b93`）：`/faq` 顯示新文案、畫面沒有 Shopify；40 個 JS 檔中找得到抽查的 12 句新文案，16 句舊文案都不存在。
- 已驗證（正式站 `158abea`，瀏覽器）：`/faq` 兩題顯示新文案，畫面沒有 Shopify、TapPay、Supabase；40 個 JS 檔中找得到抽查的 12 句新文案，18 句舊文案都不存在。預覽與正式站都未操作登入或結帳。
- 只有單元測試：結帳商店不符與不安全網址。未實際觸發：其餘結帳錯誤、評價／提問「會員服務尚未設定」、`facebookAuth` 的兩則訊息、載具 Email 驗證（選單已無此選項）。
- 仍待店主（核准 #85、#86 不含這兩項）：條款頁四句提到 Shopify 是否保留（`src/pages/terms/page.tsx`）；商品頁「結帳由 Shopify 安全處理」是否保留。這兩處未修改。（2026-11-19 已改成不提服務商，PR #134。）

## 正式發票開關（2026-11-07）

- `api/invoice/guangmao.ts` 只有在 `AmegoInvoiceReleaseEnabled=true` 時才派送發票；此時若 `AmegoIssuerNote` 為空，視同憑證不完整並拒絕派送。#1011 已成功送出，代表這兩項在當時都有設定。
- 店主同意後，Vercel Production 的 `AmegoInvoiceReleaseEnabled` 由 false 改為 true；`AmegoMode` 原本就是 `production`。TapPay 測試模式已關閉，#1011 是第一筆真實刷卡。

## 付款方式與貨到付款標準（2026-11-07，分支 `claude/cod-standard`）

- 正式設定（Shopify 後台，已回讀結帳頁）：PayPal、LINE Pay（含 TapPay 內的開關）、街口已停用；保留 TapPay 信用卡、Tappay ATM、貨到付款。LINE Pay 與街口依 11/06、10/22 的紀錄判斷，TapPay 後台未登入查看。
- 文件：貨到付款標準寫入 `docs/INVOICE_STANDARD.md`（依 ShipAny 10/16、10/22、10/28 書面回覆，使用者採用），操作步驟寫入 `docs/SHOPIFY_ADMIN_RUNBOOK.md`。FAQ 改列實際付款方式。
- 已查看：Flow「COD 宅配送達後自動標記已付款」作用中，條件為 DELIVERED、Cash on Delivery (COD)、PENDING、運送方式「標準」，尚未執行過；免運訂單 #1007 的運送方式也叫「標準」。
- 未驗證：沒有真實貨到付款訂單；ShipAny 後台未登入查看（最後讀取 10/22）；實際付款方式名稱；開票時點待會計確認。LUCISSI 改為此標準的 PR #105 尚未合併，也還沒安裝 Flow。

## 電子發票與 LUCISSI 統一（2026-11-07，分支 `claude/unify-amego-invoice`）

- 程式碼：`buildAmegoInvoicePayload` 改為 LUCISSI 標準（個人發票一律光貿會員載具、`PrintMark`、`RandomNumber`、`DetailVat`、`BuyerName`、`MainRemark`）；金額對不上不再補猜測行；統編改用可被 5 整除規則；結帳選單移除重複的 Email 載具選項。標準見 `docs/INVOICE_STANDARD.md`。
- 正式狀態：第一筆真實訂單 #1011（NT$277）的發票工作先暫緩，新程式部署後改回 `pending`。2026-11-07 09:33 排程送出，光貿受理並配號，09:39 寄出開立通知，發票日期 2026/11/07、金額 277 與訂單相符。
- 系統狀態（2026-11-07 10:54 讀取）：工作仍是 `provider_pending`、`provider_status=1`，`order_invoices` 沒有資料，會員頁看不到發票，要等下一次每日排程回查。
- 已驗證：單元測試涵蓋 #1011 的組態；光貿開立通知信。未驗證：回查到 `invoice_status=99`、財政部平台上傳、發票明細（品項、稅額、載具）；公司發票類別兩站不一致，需沙盒實測；Edge Function `amego-invoice-dispatch` 尚未重新部署。

## Footer LINE QR code（2026-11-07，分支 `claude/footer-line-qr`）

- 程式碼：Footer 改版並加入 `@lucissi` QR code 與加好友連結；商品頁、優惠頁、後台預設值改用 `siteContent.lineAddFriendUrl`。修正手機版底部導覽列蓋住法律連結的既有問題。
- 已驗證：QR 解碼回 `https://line.me/R/ti/p/@lucissi`（含縮到 96px）；該網址回 200；瀏覽器檢查 1440、1024、375px 版面（無橫向捲動，法律連結在手機都點得到）；Vitest、typecheck、build、內容檢查。
- 依賴稽核：main 自 2026-10-24 起 CI 因 `npm audit` 失敗；本分支以 `npm audit fix` 升級 zod 至 4.6.7、`@sentry/vite-plugin` 升至 11、`typescript-eslint` 升至 8.72，並以 `overrides` 將 `typescript-estree` 的 `minimatch` 指定為 ^11.0.5。全部依賴 audit 為 0。
- 正式 Supabase `site_settings.line_oa_url` 已於 2026-11-07 更新為 `https://line.me/R/ti/p/@lucissi`，並由公開 REST 端點讀回確認；另一個工作階段回報正式站 Footer 與 `/promotion` 也已使用 `@lucissi`。
- 尚未完成：未用實體手機掃描 QR。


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

## 本次部署前紀錄：main 修復、PR #73 審查與實單待辦（2026-10-23）

- **已完成**：PR #74 合併 main `b3ed008`，Vite 7.3.7；main push CI `39857072277` 成功。正式 CARE 部署 `dpl_5MLpnV8bzCcDLiYPc75CeRVhGtPg` READY、alias 與 SHA 一致，公開站 24 項檢查通過。
- **PR #73**：合併 main 並解決三份交接文件衝突；修正一般 webhook 同步預設提前加入 COD 物流訂閱，改為明確選用。分支 63 檔／622 項 Vitest、286 項 pgTAP、10 項競態及靜態／建置／audit 通過。保留 Draft，沒有合併／部署新 COD 功能；遠端結果見 PR checks。
- **直接回查**：正式 guest=false、光貿 release=false、新 COD flags 未設定及 policy／evidence 表不存在；CARE 訂單最新 #1010、沒有新的正式驗收樣本；ShipAny API 金額技術追問後尚無新答覆。
- **尚未完成**：正式金流與黑貓實單的收款、訂單同步、發票號碼、通知／存證及退款例外。需要指定實單／測試範圍，補齊金流、逐單代收額、唯一開票來源與切換條件；之後才推進訪客及全家。詳見 [本輪驗收紀錄與證據表](RELEASE_ACCEPTANCE_2026-10-23.md)。
- **遠端確認**：修正提交 `5c731e7` 的 PR／branch CI `39857982260`、`39857976912` 皆成功，PR #73 回讀 MERGEABLE 且 Draft=true；已提交審查紀錄，未合併。隔離本機驗證 DB 已清理。

## main CI 的 Vite 修補（2026-10-23）

- main `b6dffb6` 的 CI run `39585929256` 在完整 moderate audit 因 Vite 7.3.6 的 launch-editor 高風險漏洞失敗；其餘步驟成功。將 PR #73 的 Vite 7.3.7 與對應 lock 修補獨立移入，不連帶啟用 COD 或變更付款／發票流程。
- 本機 npm 11 乾淨 `npm ci`、typecheck、57 檔／528 項 Vitest、build、content（179 檔）、Supabase 靜態檢查通過，audit 為 0 vulnerabilities；保留既有大 chunk 警告。遠端 PR／main CI 仍以 GitHub 實際結果為準。
- 正式 Supabase 本輪唯讀回查：`guest_checkout_enabled=false`；COD policy／evidence 表不存在，最新 migration 為 `20261019215834`。沒有套用新 migration、切換 Flow 或開啟訪客／COD 新功能。正式交易、發票及物流實單尚未驗收。

## 2026-10-22 ShipAny 逐單代收額來源調查（API 規格待確認）

- 已確認一般 API 文件被「API 系統對接服務」訂閱門檻阻擋；Pro 頁列 NT$398／月、14 天試用、期後後付、10,000 次 API／週期、達 200 成功出單可豁免月費。未訂閱或接受條款，方案頁未保證 COD 金額可查。
- 後台可見五種訂單 Webhook：updated／fulfilled／delivered／merged／splitted；全部無端點。只展開空白欄位查看後重新載入，確認未新增端點；payload、簽章及金額／版本尚未取得。
- 已從 CARE #1007 官方匯出 1 筆 22 欄 CSV，沒有 COD 開關／金額／幣別，不能作逐單金額來源。原始含個資檔僅在本機 Downloads，未進 Git。
- 優先查一般物流 API 是否可讀 Shopify App 原運單的生效代收額及修改版本，結合 DELIVERED 契約；「最新可編輯值」仍不足證明送達時金額。沒有猜 endpoint 或修改程式放寬驗證。技術確認信已於 10/22 18:44 經使用者同意寄至 cs@shipany.io、副本 info@shipany.io，回讀確認 SENT、原討論串、收件人及核准本文；待供應商回覆。未訂閱服務。見 [來源調查與驗收](SHIPANY_COD_AMOUNT_SOURCE.md) 及 [已寄送信件](SHIPANY_COD_AMOUNT_INQUIRY.md)。

## 2026-10-22 ShipAny 正式啟用前後台查核（實單驗收仍阻擋）

- 已登入後台核對 CARE 黑貓常溫規則、Sales Order Created → 草稿、出貨／送達回寫、自動拆單關閉及變更異常通知設定。CARE 全部 10 筆訂單無已出貨履約；ShipAny 7/22–10/22 全部 14 筆為草稿／取消，1/1–10/22 五種 COD 狀態全選仍無紀錄。使用者確認目前沒有真實黑貓 COD 訂單。
- #1007 兩側 Shopify 訂單 ID 與 ShipAny Order ID 可相互對應，商品 680 × 4 與包裹總值 2,720 相符；但它是舊測試、非 COD、全家草稿，不是新黑貓規則的驗收樣本。未儲存表單展開可見獨立可編輯 COD 額，預帶 2,720；已取消並讀回原狀，未改額／儲存／出單。
- service GID、tracking company、shipping code、實際託運單 COD 額、含運／折扣／改額同步仍未驗證。不能用包裹總值或配送 title 代替。現有 adapter 的金額推導門檻仍不成立，所有新功能保持未部署；正式 env 本輪未取得回讀，不能宣稱正式開關值已確認。
- 舊「COD 宅配送達後自動標記已付款」Flow 本輪讀回仍作用中且無執行紀錄；首單交運前須安排新舊付款／開票來源切換。未變更正式設定、Flow、資料庫或建立任何交易。
- 完整來源、欄位對應、限制與第一筆實單驗收順序：[ShipAny 後台驗證紀錄](SHIPANY_COD_LIVE_VERIFICATION.md)。本輪只有文件更新，不把先前程式測試當成真實物流／收款驗收。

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

## 2026-10-22 TapPay 正式開通查核（唯讀，尚未開通）

- 已完成使用者授權登入及 Email 驗證；查核公司為拜悠衣品有限公司，Shopify 商家設定對應 CARE `gh2xgs-zf.myshopify.com`。不記錄密碼或驗證碼。
- 金流服務申請頁：信用卡、ATM 轉帳、超商取貨均為「審核通過」；iPhone 卡緊收、AFTEE、OPPAY、分期趣顯示「前往申請」。此為帳號服務資格，不代表 Shopify 各付款方式已可正式交易。
- Shopify 商家設定：已安裝 TapPay(ATM)、JKO Pay、LINE Pay、TapPay；3D 驗證；綁定 MGID 名稱尾碼 `_00005_spfy_backup`。
- 正式收單商家清單共 3 筆：信用卡（3D／代收付）、超商取貨付款、ATM；未見 LINE Pay 或街口的正式收單條目。正式 MGID 頁顯示 Total: 0；測試環境有 2 組，CARE 對應群組只有 Direct Pay／3D 配置。
- 帳號開通頁：Shopify 商家設定、正式收單帳號、測試交易為綠色；基本資訊與 MGID 測試及正式設定為灰色未完成。頁面要求同意審查通過後開始收費（依合約），本次未勾選或送出。
- 使用者已選定 LINE Pay、街口支付；新增表單分別必填 Channel ID／Secret、Store ID。已完成蝦皮簡訊驗證，錢包確認綁定本公司的街口企業帳戶且有已完成交易；頁面未顯示 Store ID。街口商家後台已登入，電商平台綁定僅列蝦皮。官方 FAQ 要求新增平台另行申請 Store ID；已依使用者授權以 LUCISSI 名稱提交新增官網 Shopify／TapPay 串接需求，完成頁確認回覆至 company@lucissi.com；等待街口提供新 Store ID 或補件要求。詳見 [開通查核與客服草稿](TAPPAY_WALLET_ACTIVATION.md)。
- 本次已送出街口既有商家的追加官網串接需求；未修改正式參數、切換 Shopify 測試模式、接受收費條款或建立交易。仍需補齊基本資訊與正式 MGID、各支付商家資格及正式付款驗收；TapPay 客服草稿未寄送，LINE Pay 申請未送出。
- 來源：TapPay `/payment-facility/service`、`/activate`、`/shopify/merchant`、`/merchant/prod/pages/1`、`/merchant-group/sandbox`、`/merchant-group/prod` 的登入後頁面。未查驗完整合約與費率。

## 2026-10-21 全自動代收開票查核與 PR #73 新方案（未實作）

- 最新方向為客人收貨付款後由光貿全自動開票、ShipAny 匯款獨立對帳；不採逐單人工確認，waaship 不列入流程。詳見 [全自動代收開票方案](COD_COLLECTION_INVOICE_PROPOSAL.md)，下文出貨前核准屬 PR #73 仍在的舊實作。
- 已讀：ShipAny COD 紀錄的五種狀態、金額／費用／追蹤欄位、收款分頁及 COD 協議；2026-07-21 至 2026-10-21 的 COD 查詢移除狀態限制後仍無資料。已回讀 CARE 送達標記付款 Flow 作用中。未證實 DELIVERED＝全額代收、收款狀態的主體及延遲、可用 API／webhook 或實單時間線。
- 新證據：10/16 ShipAny 人工客服表示收款／對帳沒有 API 或 webhook，不自動回寫 paid；原詢問是母站全家，CARE 黑貓有無專屬例外仍待確認。公開物流 webhook 說明不等於收款 webhook；DELIVERED 未取得全額保證。光貿開立／查詢 API 已確認有官方文件。
- 阻擋：取得黑貓可信機器收款來源、會計適用性、獨立驗收與唯一開票來源盤點。目前無可直接啟用的端到端路徑。方案規劃自動驗證、去重、開票／paid 分別重試；未知狀態自動等待補查與告警，不退回日常人工核准。每日一次的既有 cron 也須另案設計足夠的補查頻率。
- 本次僅文件與 PR 描述更新，沒有程式變更或新功能測試，沒有正式設定變更、訂單／標籤／發票、合併／部署。既有程式測試不代表此方案已驗證，物流 worktree 保留。
- 本輪文件驗證：`git diff --check`、`npm run verify:content`（180 files）及 7 份文件的相對檔案連結檢查通過。遠端 CI 結果以 PR 最新 commit checks 為準；不把 CI 通過視為代收介面或正式開票驗收。
- 遠端 `20de2cf` 的兩個 CI（39493975789／39493985706）通過 typecheck、單元測試、build、content 與 Supabase 靜態驗證，但均在 npm audit 失敗：既有 Vite 7.3.6 涉及 [GHSA-698v-4r3x-3vcv](https://github.com/advisories/GHSA-698v-4r3x-3vcv)，moderate，官方修補版 7.3.7。另列相依套件修補待辦，本輪未改套件或降低 audit 門檻；舊版「audit 零弱點」僅是當時歷史結果。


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

## 2026-10-21 設計階段紀錄（後續實作見上節）

- 已完成 [具體修改方案](COD_INVOICE_CHANGE_PLAN.md)：程式／migration、出貨核准、Flow 代收確認、光貿／waaship 唯一開票來源、獨立對帳、文件與分階段驗收。目標為發貨時開票，尚待會計確認適用細節。
- 設計階段唯讀核對開票的 paid 條件、同單唯一工作、webhook 支援 topic、取消／退款及派送入口；未執行功能測試、未修改程式、未套用 migration、未部署、未改 Flow／供應商設定、未開票或建立訂單。文件與本地連結已檢查；正式狀態仍以前次日期證據為準。
- 以下為 2026-10-20 及更早紀錄；不能把分支程式當成現行服務已變更或已驗收。

更新日期：2026-10-20（Asia/Taipei）。最新工作為物流與金流文件分階段整理（黑貓 COD 現行設定與待驗收、全家後續計畫）、舊 worktree 內容歸檔與測試移植、COD 發票偏好、MEDION 凝膠內容改寫、商品 SEO 標題與說明（網站改讀 SEO 欄位）、Shopify 商品類別補齊、組合商品主圖改為單支凝膠與 #19 尺寸更正、商品尺寸表改用原廠尺寸圖數值、零庫存停止下單與商品標籤／類別修正；以下各節依時間由新到舊排列。其下保留各分支當時的驗證紀錄。歷史段落中的「未部署／未套用」只描述當時範圍，現況以各節日期及上線查核文件為準。
## ShipAny 客服回覆核對（2026-10-21）

- 後台客服視窗 17:22 署名 ShipAny、未標示 AI 的訊息表示：COD 每月月結後另寄 Email 確認金額，可用月結交易明細核對訂單；未確認固定撥款日、運費月結資格或 NT$0 可出單。
- 17:10 長回答明確標示 ShipAnyGO AI；其「Created 草擬單改單不自動同步」與 10/16 人工 Email 衝突，尚待人工釐清及實單驗證。出單前必須比對實際金額，不一致先停止出單。
- 黑貓 `DELIVERED` 是否保證收足 COD、狀態映射與更正仍無人工答覆，不能把這次回覆當成自動付款／發票鏈路驗收。本輪只讀客服及 Email、更新文件並檢查差異；未改物流／Flow 或發訊息。詳見物流清單 A6。

## 光貿 API 與 Vercel 設定查核（2026-10-21）

- 使用者提供的 App Key 搭配統編 90014835，對官方字軌查詢 API 兩次均 HTTP 200／code=0；當期可用、下期僅財政部配號而未授權的結果與後台一致。僅本機來源連線通過，未開票／作廢／取號。
- 修改前 Vercel 七個光貿變數均為不可讀值的 Sensitive，且每筆共用 Production／Preview／Development；當時舊部署的既有設定值無法確認。
- 使用者核准後，已建立六筆 Production 專用設定：統編與 allowed seller 均 90014835、使用者提供的 App Key、mode=production、issuer note=LUCISSI CARE 商店開立、release=false。五個非機密值逐項解密讀回一致；App Key 以 Sensitive 寫入並回讀 scope／類型，值不可讀回，部署後執行仍待驗證。
- 六個原項目保留原值與 ID，僅將 targets 縮為 Preview／Development；DispatchToken 及其他合計 54 筆設定比對未變。未改 Supabase secrets、未開票／作廢／派送。
- **已正式重部署**：使用者指示繼續後，讀回五個非機密設定一致（release=false），重建原正式部署的同一 SHA `3ed8861`。新部署 `dpl_EysSSrLdh4J4HnBJNTsXLLBq8vVn` READY；Production target 與 lucissicare.com alias 均回讀一致。未上傳本機未提交文件、未修改應用程式碼。
- **部署後驗證**：首頁與優惠 API HTTP 200，CARE 運費 1500／146；發票端點無授權請求回 401。沒有可用的派送授權 token，未做帶授權的 gate 503 驗證；Vercel 至光貿出站、正式開票與寄信也尚未驗證。部署證據保存在 gitignored `.tmp/amego-production-config/deployment-2026-10-21.json`。Vercel 建置成功、`git diff --check` 通過；未另跑應用程式測試。完整範圍見 [上線清單 C2](LOGISTICS_PAYMENTS_PLAN.md#c2-光貿-api-憑證與-vercel-設定查核2026-10-21)。

## 僅用光貿的開票決策（2026-10-21）

- 使用者確認不使用 waaship，CARE 開票由自有 API／outbox 串接光貿。已移除 waaship 整合／客服確認的上線前置待辦。
- 本機搜尋未發現 waaship 開票實作，只有物流驗收工具拒絕 waaship 的測試，無須修改程式。未操作外部 app 停用／卸載；光貿續用、字軌、正式憑證／release 與實單驗收仍待完成。

## 光貿正式後台唯讀查核（2026-10-21）

- **已執行**：使用者登入後，查看拜悠衣品有限公司（90014835）的公司資訊、當期／下期字軌、帳務、環境設定及帳號列表。公司已開通且提供 App Key；09–10 月 FT 字軌使用中，當時剩餘 10,003 張。
- **新增待辦**：後台提示服務到期、2026-11-01 將鎖定開立功能，帳務有待繳費項目；11–12 月可用字軌查無資料，HV 的 21,850 張仍列在「未授權給光貿」。須完成續用、確認入帳及下一期字軌可用性。
- **此階段尚未驗證**：CARE 正式 seller／App Key 與光貿帳戶是否相符、實際 release 狀態、正式開票與通知寄達；同日後續憑證與部署結果見上節。環境設定中的通知信說明不是寄達證據；開票方案已由同日使用者決定僅用光貿。
- **此後台唯讀查核階段的變更範圍**：僅更新三份專案文件；未儲存後台設定、未購買或繳費、未更新金鑰、未開票／作廢、未部署。未執行應用程式測試，本輪是後台唯讀查核，非正式端到端驗收。來源與後續步驟見 [物流與金流上線清單 C1](LOGISTICS_PAYMENTS_PLAN.md#c1-光貿後台唯讀查核2026-10-21)。

## 物流與金流上線清單（2026-10-20，分支 `claude/logistics-payments-plan`）

- **本輪範圍**：整理 `docs/LOGISTICS_PAYMENTS_PLAN.md`、索引與 PR #69 描述，分開黑貓宅配 COD 現行流程、全家後續階段及共同收款／發票待辦；未重新查核後台、未改正式設定、未建立交易。以下服務狀態是同日先前操作的既有回讀紀錄，不是本輪服務驗收。
- **黑貓 COD 已有設定紀錄、尚待實單**：ShipAny COD 核准（黑貓、順豐、全家可代收）；CARE 已新增 COD 手動付款、進階物流匹配、Sales Order Created 自動匯入草擬、送達回寫及「COD 宅配送達後自動標記已付款」Flow。Flow 限 DELIVERED＋COD＋PENDING＋配送名稱「標準」，不能推定所有非全家配送都適用。母站及第三間商店未套用 CARE 的變更。
- **現行操作與待驗證**：自動匯入不代表已付款或可出貨，非 COD 未付款單（含 ATM）須出貨前攔下。黑貓送達標記付款不代表 ShipAny 已撥款，仍需獨立對帳；原結帳說明「結算確認後開票」與 Flow 時點不一致，保留待使用者確認後另行處理。首筆實單的物流、代收額、Flow、CARE 訂單、發票／通知、重複事件與退款例外仍未驗收。
- **全家後續階段**：選店方案／API、運費與收費決策、門市資料驗證、Shopify 運費、全家實際取貨付款確認方式及實單驗收均未完成；到服務點不得當成已取貨付款。約 10/30 自助申請是客服當時預估。網站仍只宣告黑貓宅配，驗收前不放寬超商文案。先不裝 Payfy，舊「只限全家 COD」方案已移至歷史備案。
- **共同待辦**：TapPay 測試模式、PayPal 設定未完成但結帳可見、光貿正式配置／release（waaship 待辦已由 10/21 僅用光貿決策取代）、ShipAny 運費儲值或月結。發票偏好 120 天保存已有 PR #70／#71 完成紀錄；#1010 已有 ShipAny 訂單取消紀錄，不再列為未完成取消。
- **文件檢查範圍**：本輪核對新舊流程與本地 Markdown 連結；PR CI 僅驗證 repository，不代表上述正式收款、物流、撥款或發票已通過驗收。本次複核另修正舊段落的 #1010 取消待確認文字，並移除上一輪暫不合併的指示；合併與 CI 狀態以 GitHub PR #69 為準。

## 舊 worktree 歸檔與測試保存（2026-10-20，分支 `codex/preserve-worktree-tests`）

- 商品文案草稿原樣歸檔至本機專案外的 `~/Documents/Project Archives/saengak_web/2026-10-20-worktree-cleanup/`，附來源與狀態說明、逐檔 SHA-256。四款 SAENGAK 保養品的主要文案已存在 2026-10-19 商品快照；草稿保留作為歷史來源說明，不是待上架清單。本次未查核或修改正式 Shopify。
- 舊整合 worktree 的完整 tracked diff（含刪除內容）與修改／未追蹤檔案也已存入同一歸檔。未採用其 npm 11 固定版本、Supabase 共用模組及發票流程簡化方案；這些不是目前主分支的替代版本。
- 新增 `tests/checkout-architecture.test.ts`（3 項）：禁止恢復舊自建結帳路徑／對帳排程，保留 Shopify Cart、Webhook 與發票入口。新增 `tests/shopify-webhook-auth.test.ts`（5 項）：原始本文與簽章驗證、缺少／錯誤簽章、非授權商店、缺少密鑰；API 拒絕情況均確認未取得資料庫客戶端、未呼叫網路。已有現行測試涵蓋的發票授權案例不重複移植。
- 已驗證：依 lock 執行 `npm ci` 後，Vitest 4.1.12 共 57 檔／528 項通過；typecheck、build、`verify:content`（179 檔）、`verify:supabase` 通過；依賴掃描 0 漏洞。build 仍有既有的大於 500 kB chunk 提示。額外 ESLint 檢查因 repository 未提供設定而無法執行，不列為通過。本次未執行資料庫整合測試或正式服務驗收。
- 歸檔逐檔比對、測試提交保存並確認沒有程序占用後，已移除 `website-design-ux-review-4438d6` 與 `saengak_web_integration_20260823`，兩者原占用合計約 0.75 GiB。保留分支及提交；物流目錄 `product-details-review-645cd2` 的 HEAD、Git 狀態及未提交啟動設定回查未變。清理後僅剩主工作目錄與物流 worktree。
- 以上記錄本機歸檔與驗證結果；分支另經 PR 檢查後整合。合併與 CI 狀態以 GitHub PR 為準，本節不代表正式服務已驗收；本機原稿與差異歸檔不隨 PR 上傳。

## COD 訂單保留發票偏好（2026-10-20，PR #70 已合併並套用正式資料庫）

- 原因（當時採人工結算流程；後續黑貓送達 Flow 見上節）：貨到付款訂單延後標記已付款才觸發開票；結帳時的發票偏好（載具、捐贈碼、統編）原本只保存 30 天，超過就退回一般個人發票。這是開啟 COD 前的阻擋條件之一（PR #69 審查意見）。
- 新增 migration `20261019215834_keep_invoice_preference_until_paid.sql`，只重新定義 `sync_shopify_order_webhook`（參數與其他邏輯不變）：訂單成立但未付款、未取消時，偏好保存到下單後 120 天；付款並建立發票工作後刪除偏好（內容已寫入工作）；訂單取消時刪除偏好，包含只以 `orders/updated` 帶 `cancelled_at` 送來的取消（webhook 會轉成 status = cancelled，PR #70 審查意見）。
- 新增 `supabase/tests/database/cod_invoice_preference.test.sql`（11 項）並加入 `npm run test:db`；本機 Supabase 套用後全部 236 項資料庫測試、`verify:supabase`、Vitest 520 項、typecheck 通過。
- 正式資料庫：使用者同意後，2026-10-20 以 MCP `apply_migration` 套用到正式 Supabase `tmqzkagkrzhioftvwbqo`（正式版本 `20261019215834`，檔名由原本的 `20261020120000` 改為同步）。套用前確認正式函式與 `20261016024415` 版本相同（只差本次三處新增），偏好表 0 筆。套用後回讀：函式內容 md5 與本機測試版本一致（`4ca5a5c3e6db5c74011bc2032887b213`），僅 service_role 可執行，anon／authenticated 不可，函式只有一個版本。

## MEDION 凝膠內容改寫（2026-10-19，分支 `claude/medion-content`）

- 問題：MEDION 私密淨化凝膠的說明、標籤、成分與內容欄位原本沿用 SAENGAK 凝膠資料（SAENGAK 標籤、蛇床子萃取、盒裝 7 支）。
- 來源：商品圖中的韓國原廠盒（MEDION Lacto Remedy Lady's Inner Care Gel 2.0，1.8 g × 20，全成分與使用注意），以及 DailyMed 上同產品的美國標示（Lacto Remedy／Lactomedi，標示業者 2359 US INC，與韓國盒的責任販售業者 ㈜이삼오구 相同）。使用者確認 Lactomedi 是同一產品。原廠盒為化粧品標示，限外陰部使用、不可用於陰道內，文案不採美國販售頁的陰道內使用與殺菌說法。
- Shopify（經使用者核可草稿，Chrome 已登入後台）：品名改為「MEDION 乳酸菌私密保濕凝膠」、規格名「單支 1.8 g」（variant ID、SKU、價格、庫存不變）、副標、說明（保留 5 張原廠包裝圖）、重點、規格與 26 項全成分、7 條使用方式與注意、5 張圖文卡文字、標籤（移除 SAENGAK、益生菌凝膠、舒緩保濕，新增 MEDION、乳酸菌發酵、保濕）、SEO。每欄寫入前比對雜湊，後台回讀全部一致。內容記錄在 `docs/shopify/medion-2026-10-19.json`，商品快照已更新。
- 程式：正式站回讀發現 MEDION 頁面仍出現寫死的 SAENGAK 品牌故事。`ShopifyDescriptionViewer` 改為只在品牌是 SAENGAK（或未填 vendor）的保養品顯示；沒有改全域品牌判斷，因為那會把 MEDION 改成配件版面、拿掉成分卡。新增兩個回歸測試。

## 工作成果整理進 repo（2026-10-19，分支 `claude/consolidate-product-work`）

- 把只存在本機暫存區的內容整理進 Git：`docs/shopify/`（商品快照、改名／副標／失效圖替換、尺寸表來源、類別、SEO 紀錄與索引）、`docs/SHOPIFY_ADMIN_RUNBOOK.md`（後台操作做法與 NAS 原廠資料位置）、`docs/audits/2026-10-18-product-detail-audit.html`（商品頁檢視報告）。
- 新增 `scripts/shopify-product-snapshot.mjs`（Storefront 唯讀匯出，已執行產生 27 件快照）與 `scripts/nas-readonly.mjs`（NAS 唯讀 ls／find／stat／get，連線設定從本機 env 與 Keychain 讀取，不含任何帳密或主機位址）。兩者都已實際執行確認可用。
- README 與 `PROJECT_MEMORY.md` 加上索引。

## 商品 SEO 標題與說明（2026-10-19，分支 `claude/product-seo-fields`）

- 程式：網站原本完全沒讀 Shopify 的 SEO 欄位，商品頁標題用品名，也沒有逐商品的 meta 說明。現在 `src/lib/shopify.ts` 會讀 `seo { title description }`；新增的 `src/lib/productMeta.ts` 讓商品頁的分頁標題、`meta[name=description]` 與 `og:description` 優先使用 SEO 欄位，沒填時退回品名與說明摘要（120 字），離開商品頁時還原成網站預設。`api/share/product.ts` 的社群分享預覽也改成優先使用 SEO 欄位。
- 已驗證：Vitest 518 項（新增 `tests/product-meta.test.ts`、分享預覽 SEO 案例）、typecheck、verify:content、build 通過。本機 dev server 開冰絲無痕中腰三角褲，分頁標題與兩個 description 都是新的 SEO 內容，回首頁後恢復預設。本機 `/api/shopify/discounts` 回 500，是因為 dev server 沒有執行 serverless API，與本次修改無關。
- Shopify 資料（經 Chrome 已登入後台，使用者核可清單後套用）：17 件原本沒有 SEO 的公開商品都已寫入 SEO 標題與說明。內容只用副標、說明與規格裡已有的事實，尺碼照實際規格。每筆寫入前在頁面比對雜湊，Storefront API 回讀 17/17 一致；公開商品已沒有缺 SEO 的（隱藏的金流驗收測試除外）。清單與雜湊在本機工作檔，不在 Git。

## Shopify 商品類別補齊（2026-10-19）

- 經 Chrome 已登入後台（使用者指示「補上」），依 Shopify 標準商品分類，把 25 件未分類的上架商品都設好類別（#01 先前已設）；隱藏的「金流驗收測試」維持未分類。
  - 三角褲 Briefs：#01–03、#05–08、#13、#15–17、#20。
  - 比基尼 Bikinis：#04 螺紋低腰比基尼褲。生理褲 Period Underwear：#09。女性四角褲 Boyshorts：#18 平口安全褲。
  - 運動內衣 Sports Bras（運動服）：#19，與品名一致。
  - 女性保濕及油品 Feminine Moisturizers & Oils：MEDION 淨化凝膠、修護精華噴霧、益生菌舒緩凝膠。
  - 女性私密處洗潔劑 Feminine Intimate Wash：潔淨慕斯。女性私密擦巾 Feminine Wipes：濕巾。
  - 手動刮鬍刀和刀片 Razors & Razor Blades：除毛刀。洗衣袋 Laundry Wash Bags：清洗護衣袋。
  - 女性衛生用品 Feminine Sanitary Supplies：#25–27 組合，內容物跨多個子類，所以用上層分類。
- 已驗證：Storefront API（2025-01）回讀 26/26 與對照表一致。
- 順帶發現、未修改：MEDION 私密淨化凝膠的商品說明開頭仍寫「Saengak 私密保養凝膠」，與品名、品牌不符。

## 組合商品主圖改為單支凝膠、#19 XL 更正（2026-10-19）

- 問題：#24 單支凝膠與 #25–27 組合的主圖、第二張放的是整盒 7 支裝外盒（1.8 g × 7 ea），但商品只含單支。依原價拆算，副標的內容物才正確：#25 129 = 89 + 20×2；#26 734 = 645 + 89；#27 883 = 645 + 89×2 + 20×3。濕巾件數在圖上也不符。
- 新圖：依使用者指示，凝膠用 NAS `/saengak_kr/innersaengak image (2).zip` 的原廠商品照（이너케어젤2：單支包裝袋）；濕巾（티슈）、慕斯（포밍워시）也改用同一包原廠照去背，商品像素未經生成模型。主圖用 `studio.py`，第二張把同一組商品放進 2026-10-18 的 AI 空景（Canva 暫存設計 DAHYTPORdmA 匯出）。檔案、來源與參數在 `creative/product-v1/bundle-fix/`（`provenance.json`、`before-after.jpg`）。
- Shopify（Chrome 已登入後台，使用者核可）：4 件都上傳 `unit-<n>.jpg`、`unit-second-<n>.jpg` 並排第 1、2 張，舊的 `<n>.jpg`、`second-<n>.jpg` 外盒圖從商品移除。後台 JSON 與 Storefront API 回讀：4/4 第 1、2 張為新圖、舊外盒圖已不在；正式站 #27 商品頁顯示新主圖。四件目前庫存皆為 0、顯示售完；它們本來就有追蹤庫存，與開啟庫存追蹤無關。
- #19 運動內衣：供應商（1688）原始「尺码建议表」XL 也寫 80D／85B／80C，LUCISSI 尺寸圖照抄。其他尺碼 B、C 的下圍都相同，因此經使用者核可，更正為 80D／85B／85C。寫入前後比對雜湊，後台與 Storefront 回讀一致。

## 商品尺寸表、零庫存停售與標籤類別修正（2026-10-19，PR #62）

- 尺寸表程式（PR #62，分支 `claude/flexible-size-chart`，合併為 `8ba2607`）：各款原廠尺寸圖量法不同（身體範圍、衣物平量、腿圍、中長、側腰寬、罩杯對照、台尺），`custom.size_chart` 改為 `{ columns: [{label, unit?}], rows: [{size, values}], note? }`，欄位由資料決定。`src/domain/sizeChart.ts` 的 `normalizeSizeChart` 同時讀新格式與舊陣列格式（舊內衣列依「下胸圍／罩杯」辨識）；`SizeChartTable` 只在有 cm 欄位時顯示公分／英吋切換，只換算 cm 欄，欄位以位置為 key（#07 有兩個「腰圍」欄）。已驗證：Vitest 508 項、typecheck、build 通過，PR CI 全綠。
- 尺寸表資料（經 Chrome 已登入 Shopify 後台）：16 件內著與內衣全部寫入新格式，數值逐張轉寫自 NAS（唯讀）的 LUCISSI 原廠尺寸圖：12 款在 `/新品設計圖-eva/<SKU>/02-產品尺寸圖&細節圖&體驗圖/`，#13、#15、#16、#19 取自蝦皮／MOMO 設計資料夾；LUCISSI 試算表快取沒有尺寸數值。#04、#06、#08、#13、#18 原圖只有建議體重。原圖 2XL 對應商店 XXL；#02、#07 腰圍保留台尺；#17 原圖「28×2」記為未拉伸圍度 56／60／64 cm；#19 XL 列原圖即為「80D 85B 80C」，先照原圖轉寫；之後經使用者核可更正為 85C（見下一節）。每筆寫入前比對雜湊，存檔後以後台 metafields JSON 回讀 16/16 一致。
- 零庫存可下單：原因是 9 個上架規格的 `inventory_management` 為空（未追蹤庫存），不是庫存政策。已開啟追蹤，除隱藏的「金流驗收測試」外，所有上架規格皆追蹤庫存且售完停止販售；「舒適純棉透氣內褲」因此全規格售完。
- 標籤與搜尋：#16 標籤「丁字褲」改「三角褲」，SEO 標題改「冰絲無痕波浪邊三角褲 單一尺寸 貼身透氣」並重寫說明；#17 品名改「高腰蕾絲無痕內褲」並移除「輕塑收腹」標籤，SEO 標題「高腰蕾絲無痕內褲 立體包臀款」；#13 移除「莫代爾內褲」標籤，SEO 標題「字母寬腰頭女內褲 純棉雙層底襠」；#01 Shopify 類別由丁字褲改為 Briefs（Women's Underpants）；其餘商品的類別已於同日補齊（見「Shopify 商品類別補齊」）。
- PR #62 審查追補（PR #63）：略過無效欄位時，數值依原始欄位位置對應，不再錯位到後面的欄名下；換算英吋時移除數值內的「cm／公分」；沒有說明文字的表，只有含建議體重欄時才提示「以建議體重為準」，否則改為「建議選大一號」。Vitest 511 項、typecheck、verify:content、build 通過。
- 使用者決定可接受、未修改：描述圖中已過期的純素認證（證書效期至 2026-03-19）與非本站顧客的五星評價截圖。
- 組合商品主圖件數已於同日修正（見上一節）。
- 正式部署：Vercel `dpl_G3hsExqaKYKgW2SeGYokNAFtdPkn`（`8ba2607`）READY 並綁定 lucissicare.com。正式站回讀：#09 生理褲顯示 5 欄平量數值與平量說明；#07 兩個「腰圍」欄（cm、台尺）都顯示，切換英吋只換算 cm 欄；#19 運動內衣只有罩杯與體重欄、不顯示單位切換；尺寸指南彈窗正常。

## 登入流程文案與商品分享預覽（2026-10-18，分支 `claude/auth-copy-product-share`）

- 商品分享預覽：社群爬蟲不執行 JavaScript，各商品頁原本分享出去都是首頁標題與分享圖。`middleware.js` 對 `/product/<數字 ID>` 檢查 User-Agent，只有連結預覽爬蟲（facebookexternalhit／LINE 的 line-poker、Twitterbot、Slackbot、Discordbot、TelegramBot、WhatsApp、LinkedInBot、Pinterest 等）改寫到新的 `api/share/product.ts`；一般訪客、LINE／Facebook 內建瀏覽器與搜尋引擎爬蟲照常拿到網站本體。函式以 Storefront API 讀商品名稱、說明（壓成 120 字）與主圖，回傳只含 og／twitter 標籤、canonical 與連結的精簡 HTML（`og:type=product`、`og:url` 為該商品網址、`X-Robots-Tag: noindex`、CDN 快取 1 小時）；查不到商品或 Shopify 失敗時回站台預設預覽。
- 登入驗證頁 `/auth/confirm`：標題改為「登入驗證／正在確認您的會員登入」（同頁也處理 Google 與 Email 驗證信）；成功文案「登入成功／您已成功登入會員」，倒數文字與「立即前往」按鈕改用同一個目的地（一般到「會員歡迎頁」、結帳流程回「首頁」），不再寫錯誤的「3 秒後到首頁」。Supabase 交換失敗或例外時改顯示中性訊息，技術細節只留 console。
- 歡迎頁 `/welcome`：新增 `src/lib/memberWelcome.ts` 判斷是否第一次登入（最後登入時間與帳號建立或 Email 驗證時間相差 10 分鐘內），新會員維持「歡迎加入 LUCISSI CARE！」，老會員顯示「歡迎回來」與可略過介紹的說明；分頁標題由「歡迎加入」改為中性的「歡迎」。
- 已驗證：Vitest 496 項、`npm run typecheck`（0 錯誤，與 main 相同）、`verify:content`、build 通過；以正式 Storefront 實際呼叫分享函式，濕巾（7819900551235）回傳商品名稱、說明與 1600px 主圖。Vercel preview `dpl_HKUfR9AqTwGkvKjBjXrHjsepGUiJ` 以 curl 實測同一商品頁：`facebookexternalhit/1.1;line-poker/1.0` 與一般 facebookexternalhit 取得商品名稱與主圖（`og:type=product`）；LINE 內建瀏覽器 UA 與 Googlebot 取得網站本體；不存在的商品 ID 回站台預設預覽。正式站待合併後再以 LINE 實際分享確認（LINE 會快取舊預覽，舊連結可能要過一段時間才更新）。

## Shopify 商品資料修正：失效圖、同名商品與副標（2026-10-18）

- 經 Chrome 已登入的 Shopify 後台（使用者授權）逐件修改 25 件商品並儲存：
  - 內容區圖片：22 件的 `custom.lifestyle_showcase`／`custom.craft_details` 共 96 張失效圖改指向同商品相簿或描述中仍存在的圖。依圖片內容挑選，不用檔名比對；略過私處／臀部特寫、文字字卡、「7A 抗菌」貼紙與 CHANEL 道具。#15 隱形中腰、#20 網紗冰絲只有主圖與第二張可用，依使用者決定重複使用；其餘原本可載入的 19 張未改。
  - 改名 9 件（原同名）：#01 雲朵純棉中腰三角褲、#05 法式蕾絲滾邊純棉三角褲、#02 側邊細帶純棉三角褲、#03 雙細帶高衩純棉三角褲、#04 螺紋低腰純棉比基尼褲、#07 冰絲無痕中腰三角褲、#16 冰絲無痕波浪邊三角褲、#18 冰絲無痕平口安全褲、#20 網紗冰絲中腰三角褲。網址 handle 未改。
  - 副標 20 件改寫為「腰高｜版型／構造｜尺寸或重點」，移除「性感」「暖腹」與純棉款誤植的「無痕冰絲」；組合 #25–27 副標改為內容物清單。「純棉雙層底襠」與腰高依供應商資料與圖片，內著仍無吊牌或檢測可佐證材質。
- 過程：#11 除毛刀情境圖文第三段曾因手動轉寫誤存為「瀕水孔」，回讀比對發現後改回「瀝水孔」；之後每筆寫入前在頁面比對雜湊。
- 已驗證：Storefront API 回讀 25/25 件的品名、副標與兩個 JSON 欄位與預期完全一致；全部 115 個內容區圖片網址皆回 200；公開商品已無同名，副標不含「性感／暖腹」；正式站全部商品列表顯示新品名。
- 當時未處理：標籤／SEO／類別、尺碼表數值、零庫存可下單已於 2026-10-19 修正（見上一節）；過期純素認證與外來評價描述圖經使用者決定保留；組合主圖件數仍待處理。

## 商品頁與商品卡修正（2026-10-18，分支 `claude/product-details-review-645cd2`）

- 依 26 件商品頁檢視（報告 https://claude.ai/artifact/XkydPRfGaS1sukLYFsU6mG）先修程式部分：
  - `ProductCard`：移除依品名套用的固定標語（「專利植萃」「淨化異味」「深層導入」等）與 12 字截名（MEDION 凝膠曾只顯示「MEDION」）；描述改取 Shopify 描述第一句，沒有就不顯示；圖片失效改為留底色，不再換成 Unsplash 圖庫照。三句標語已加入 `verify-public-content`。
  - 內容區圖片：`custom.lifestyle_showcase`／`craft_details` 有 96 張圖指向已刪除的 Shopify 檔案（404）。`ShopifyDescriptionViewer` 改為載入失敗時依序改用相簿圖（不重複），都沒有時隱藏圖片欄；描述圖失效時隱藏。
  - 新增 `src/lib/shopifyImage.ts`，Shopify 圖片加 `width` 參數（縮圖 200、卡片 600、內容 900／1200、主圖 1200、放大 2000）。
  - 評價：0 則時不顯示「0.0」評分卡，改為邀請分享的空狀態。
  - 價格下方顯示運費與「加入後還差 NT$X 免運」（`computeFreeShippingGap`，門檻讀 `site_settings`）。
  - 尺寸選項旁加「尺寸指南」彈窗；尺碼表抽成 `SizeChartTable`，內衣改用下胸圍／罩杯／支撐感欄位，移除不實的「平放手工量測」並修正「襠深」。
  - `formatShopifyProduct` 無圖時不再補圖庫照。
- 已驗證：Vitest 50 檔 488 項、`verify:content`、typecheck、build 通過；本機 dev server 檢查桌機與 375px 手機商品頁（失效圖改顯示相簿圖、尺寸指南彈窗、內衣欄位、免運差額、評價空狀態）與全部商品列表。worktree 的 `node_modules` 原本缺 Tailwind 4，已重新 `npm ci`。
- PR #59 CI 全數通過；Vercel preview（saengak-web-d2ux）回讀：商品頁 17 張圖全部載入、無破圖，整頁圖片約 1.1 MB；`/api/shopify/discounts` 200，免運差額與尺寸指南正常；全部商品列表顯示「MEDION 私密淨化凝膠」完整品名，頁面無「專利植萃」「淨化異味」「深層導入」。主控台只有 Vercel 預覽工具列被 CSP 擋下（僅 preview）。
- 已合併並上線：PR #59 合併為 `5c393c9`，Vercel 正式部署 `dpl_Ht6ZzD1iu6ViUHusc9L8PTR1tCVW` READY 並綁定 lucissicare.com；正式站商品頁回讀 17 張圖全部載入、免運差額與尺寸指南正常。
- 未處理（Shopify 後台資料）：尺碼表內容、過期認證與外來評價描述圖、組合主圖件數、售完商品、超賣規格（失效圖、同名商品與副標已於下一節處理）。

## 商品第二張圖 Daylight Linen 上線（2026-10-18，分支 `claude/reverent-franklin-38f2d5`）

- 依 `docs/PRODUCT_IMAGE_STYLE.md` 的情境圖方向，為 26 件公開商品（第 14 件為草稿，略過）製作第二張圖（商品卡滑過、商品頁第二張）：象牙棉麻、淺霧粉 `#E7D6D4`、左上柔光，無文字、貼紙與他牌道具。成果在 `creative/product-v1/second/{index}.jpg`（1600×1600），對照圖 `before-after-{1,2,3}.jpg`、整體預覽 `grid-second.jpg`、字樣核對 `qc-sheet.jpg`，來源與參數在 `provenance.json`，提示詞與流程在 `PROMPT_TEMPLATE.md`。
- 做法（先以 06、13、21、23 試做，使用者核可「瓶罐用合成、內著用 AI」後全量）：
  - 內著 16 件（01–09、13、15–20）：Canva generate-image，已上架主圖為參考 1，原廠照只在與主圖同色時加為參考 2（01、08、09、16、17、18、20 只給主圖）。去背後比較商品中位 Lab，與主圖 ΔE 0–6，差異主要為情境光亮度。04 第一版把低腰比基尼畫成較高腰的方形，改平放重繪並在商品遮罩內校正偏黃。18 刻意把後腰內側印字尺寸標折到看不見。
  - 13 腰頭字母修正：AI 把 CHESSOLYMPIAD 寫成小寫 i，已在第二張圖以同字 H 的豎筆重建大寫 I，只替換該字母。已上架的主圖 13 也是小寫 i，供應商原圖（低解析）看來是大寫 I，尚未對照實品處理。
  - 保養品、除毛刀、護衣袋與組合 10 件（10–12、21–27）：實品去背（試做 21、23 用原廠照，其餘用已上架主圖）合成到 5 張 AI 空景，商品像素不經生成模型；新增 `scripts/product-images/scene.py`（直立依輪廓投影與接觸陰影、平拍柔和投影）。11、22 的主圖本身是 AI 重繪，25、27 的濕巾單片來自 22，包裝字樣沿用主圖。
  - 21、23 另有 AI 整張重繪備選（`21-ai.jpg`、`23-ai.jpg`），字樣核對正確，但依決定未上架。
- Shopify（經 Chrome 已登入後台，使用者授權，2026-10-18 完成）：26 件各上傳一張 `second-XX.jpg` 並排到第二張，原有圖片全部保留在後。每件儲存前確認多媒體恰好新增一張且位於第二格。第 22 件上傳時主圖已是單片版 `22-single`，原三盒主圖 `22.jpg` 因此移到第三張。
- 已驗證：店面 `products/<handle>.json` 逐件回讀 26/26 通過（第二張為 `second-XX`、每件只有一張）；`npm run verify:content`、`npm run typecheck` 通過。本 PR 不含網站程式變更。
- 未處理：主圖 13 的腰頭字母；Canva 暫存匯出設計 `DAHYTPORdmA` 存在使用者 Canva 帳號。

## Google 登入驗證與登入流程整理（2026-10-18，分支 `claude/funny-gauss-04be10`）

- 正式站 Google 登入：2026-10-18 05:05（台灣時間）由使用者實測成功，走 Supabase 轉址流程（`signInWithOAuth` → `/auth/confirm` → `/welcome`）。原因為 client secret 不一致，已在 OAuth client 新增 secret 並存入 Supabase（該設定由另一個工作階段完成，本分支未變更 Supabase、Google Cloud 或 Vercel）。使用中的 OAuth client：`293650056136-joulemc5ltdtfqlb9pb65c7n0rg7v1bg`，Google Cloud 專案 `lucissi-care-auth`。
- 尚待處理：Google 同意畫面仍顯示 `tmqzkagkrzhioftvwbqo.supabase.co`，未顯示品牌名稱或網域（需品牌驗證或 Supabase 自訂網域，屬後台設定）。
- 程式修正：`/welcome`、`/auth/confirm` 原本分頁標題為「找不到頁面」，改為「歡迎加入」「登入驗證」，並由 `robotsForPath` 將兩頁的 robots meta 設為 `noindex, nofollow`（僅前端設定，未加 `X-Robots-Tag` 標頭）。
- OAuth 回呼失敗時改顯示中性文案「登入暫時無法完成，請稍後再試或改用電子郵件登入。」並提供「返回登入頁」；技術細節只寫入 console。歡迎頁「您的電子郵件會員已完成登入」改為「您已完成登入」。
- `src/lib/googleAuth.ts` 的 `GOOGLE_CLIENT_ID` 預設值改為現行 client；該模組（GIS 按鈕）目前沒有被引用，登入不經過它。
- 已驗證：`npm run typecheck`、`npm test`（49 檔／483 項）、`npm run verify:content`（120 檔）通過；未在瀏覽器實測修改後畫面、未部署。
- `/auth/confirm` 標題與跳轉文案：已於分支 `claude/auth-copy-product-share` 處理（見上節）。

## 商品主圖視覺規範與第一批重製（2026-10-18，分支 `claude/website-product-visual-style-07e360`）

- 新增 `docs/PRODUCT_IMAGE_STYLE.md`：商品主圖統一為「Ivory Studio」——1:1、象牙 `#F8F5F1` 無縫背景、左上柔光、梅紫調淡陰影、商品約佔 70%、不放文字／貼紙／浮水印／他牌道具／身體；第二張為質感或情境圖（Daylight Linen），沒有合適素材時保留原圖。製作優先順序：原圖去背合成 → AI 以原圖為參考重繪 → 補拍。
- 盤點：Storefront 回傳 28 件公開商品（含 1 件金流驗收測試商品，未處理）。內著類主圖多為供應商照片，含報紙／木桌／黑桌背景、促銷字、浮水印、7A 貼紙、他牌（CHANEL）道具與身體特寫；三個 SAENGAK 組合為框格拼貼。
- 已產出 27 張 1600×1600 主圖，存於 `creative/product-v1/main/{index}.jpg`，對照圖 `creative/product-v1/before-after-{1,2}.jpg`，來源、方法與逐張檢查事項在 `creative/product-v1/provenance.json`。12 張先以 Canva generate-image（原圖為參考）重繪，再與 13 張原圖去背圖一起用 `scripts/product-images/` 合成到同一張標準背景；3 個組合由單品去背圖並排合成。Canva 匯出用暫存設計 `DAHYSkz6bps` 已存檔在使用者 Canva 帳號。
- 已驗證：逐張目視對照原圖；`npm run verify:content` 通過。
- 使用者決定（2026-10-18）：第 10 件改名為 MEDION 並刪除缺貨的 SAENGAK 規格；第 14 件下架（保留選項結構較好的第 20 件，兩件 SKU 完全相同）；預設規格沒有實拍照的 7 件，改把有照片的顏色排到第一個規格（網站預設選第一個有庫存的規格，`pickInitialVariant`）。
- 主圖顏色第二版：11 張改成預設規格顏色並重新合成（01 霧光藍、02 魅惑紫、05 櫻花粉、08 極雅黑、09 灰藍、11 粉色、12 藍邊、13 午夜藍、16 飄雪白、17 極雅黑、18 雪紗白），每件顯示的顏色記在 `provenance.json` 的 `color_shown`。
- Shopify（經 Chrome 已登入後台，使用者授權，2026-10-18 完成）：26 件新主圖上傳並排第一張、原圖保留在後；第 10 件標題改「MEDION 私密淨化凝膠」、廠商改 MEDION、刪除「益生菌私密舒緩凝膠（單支，盒裝7隻）」規格；第 14 件設為草稿；第 3、4、9、15、18、19 件把有實拍照的顏色排到第一個規格。Storefront API 逐件回讀：新圖皆為第一張、每件只多一張、無重複；第 14 件不再公開；網站預設規格顏色與主圖一致。正式站 `/products` 目視確認新主圖已顯示。
- 使用者確認（2026-10-18）：看過待確認對照表 `creative/product-v1/review-needed.jpg`（#13 腰頭字樣、#18 印標小字、#8 與 #16 改色、#15 色名推定、#10 文字內容）後回覆「確認可以」，全部維持現狀。
- 原列未處理（已由上一行確認維持）：第 10 件的說明、標籤（SAENGAK、益生菌凝膠）與商品中繼欄位仍是 SAENGAK 凝膠內容，需 MEDION 原廠資料才能改寫；AI 圖細節（#8、#16 改色、#13 腰頭字樣、#18 印標小字、#15 色名推定）仍待對照實品；第二張情境圖尚未製作。第 22 件濕巾只賣單片（1片入），已上架主圖卻是三盒堆疊，經使用者同意已把單片版 `creative/product-v1/main/22-single.jpg` 設為第一張（三盒版與原圖保留在後），Storefront 回讀確認。主圖背景用 `#F8F5F1`，與同日合併的 Calm Care 色票 porcelain `#F7F6F3` 略有差異（肉眼幾乎無差），未重製。製圖腳本依 PR 審查修正：組合間距納入寬度計算、平拍陰影先加邊再模糊、Vision 去背套用 EXIF 方向、貼紙填補只取不透明布面並限縮運算範圍；已上架圖用舊版產生，重算後只差陰影邊緣幾個色階，未重新上傳。上傳方式：後台多媒體欄位在 shadow DOM，經頁面內代理 file input 轉交後再以指標事件拖曳排序。

## 品牌照片重新調色（2026-10-18，分支 `claude/photo-neutral-grade`）

使用者選擇「重新調色」取代重拍。`scripts/regrade-brand-photos.mjs`（sharp）逐像素把粉色調拉向暖灰米：只處理色相約 340°–36°、飽和度 ≤0.45、明度 ≥0.3 的區域（實測粉牆與道具在色相 6–12°、飽和 0.21–0.27），色相往 34°（`stone`）拉、飽和度最多降 55%；皮膚與唇色（飽和 0.4 以上）、深色道具（plum 收納包）與 Saengak 綠色包裝不受影響。`public/images/lucissi-v5/` 41 張全部重新輸出（webp 品質 82，總量 4.1 MB → 2.6 MB）；檔名不變，元件不需修改。

- 已驗證：抽樣前後對照（粉牆、人物、商品平拍、粉色最重的 thumb-wear／social-gentle／promotion-discount）確認牆面轉為暖灰米、膚色與唇色保留、商品顏色不變。
- 未處理：設計系統 Photography 素材組仍是舊圖；Shopify 商品圖不在此範圍。

## Calm Care 色票上線、商店改名與母站權益開啟（2026-10-18，分支 `claude/calm-care-palette`）

使用者同意設計系統「色彩重新定位（提案）」與下列營運動作：

- **色票**：`src/index.css` 的 `@theme` 改為 Calm Care 值，`ivory`／`blush` 保留名稱但改為 `porcelain` #F7F6F3／`stone` #ECE8E2，新增 `stone`、`porcelain`、`line-strong`、`ink-muted`、`eucalyptus`、`eucalyptus-tint`、`rose-tint`；文字 `charcoal` #2A2725、`gray-500` #5C5552、`gray-400` #6E6662（修正原 3.72:1 不合格）；`surface` 改純白。元件內寫死的舊色碼（23 檔、138 處）一併換成新值。商品卡「查看商品」改白底＋1px `line-strong` 框＋`plum` 字，hover `plum` 實心；商品頁信任列改 `eucalyptus-tint` 底與 `eucalyptus` 圖示；首頁「生理期照護」入口改 `rose-tint` 底；`theme-color` 與分享圖背景改 `stone`／`porcelain`。Logo 不變。
- **Shopify 商店名稱**：`gh2xgs-zf` 由「My Store 7」改為「LUCISSI CARE」（結帳頁抬頭同步）。
- **Migration 紀錄**：正式站 `supabase_migrations.schema_migrations` 補記 `20261016111000_grant_coupon_service_access`（權限本已存在，同時再執行一次 grant，結果不變）。
- **母站權益**：`lucissi-website` production 設 `CARE_MEMBER_PERK_ENABLED=true` 並重新部署；兩站 `member-status` 簽章呼叫仍正常。母站實際領取需在母站登入測試（母站仍有 Private Access 門禁）。
- 已驗證：Vitest 482 項、build、`verify:content`、typecheck、lint 通過；本機首頁頁首已為 `stone`。商品卡與商品頁需資料，於 Vercel preview 驗證（見 PR）。

## 會員首單免運：CARE 端實單驗證與開放領取（2026-10-18，分支 `claude/perk-rollout-results`）

**CARE 端整段流程已在正式站驗證通過**（取代下方各節的「待解決」）：

- 測試會員 `charlie.liu6989+lucissitest@gmail.com`（兩站皆為已驗證會員、CARE 無訂單）領取代碼 `LCKQ4A74N7WC`，Shopify 建立綁定該顧客的免運折扣。
- 第一次測試結帳停在 TapPay 付款頁，Shopify 只留下未完成結帳（待顧客付款 NT$20），所以沒有訂單，不是 webhook 故障。
- 第二次在 TapPay 沙盒付款頁完成付款並回到 Shopify 感謝頁（確認碼 M6NL0EZXQ）：訂單 **#1009** 已付款 NT$20，運費 NT$146 由代碼折抵為免運。
- 訂單 webhook 寫入 CARE `orders`（`paid`、`discount_codes` 含代碼、已綁會員），6 秒後 `partner_member_perks` 由 `issued` 變為 **`used`**。
- 收尾：使用者同意後於 Shopify 取消 #1009，退款 NT$20 至 TapPay（沙盒）、補回庫存、封存，未寄顧客通知。CARE `orders` 同步為 `cancelled`／`refunded`；該單的電子發票工作（`private.amego_invoice_jobs`，operation `issue`）在 0 次嘗試時轉為 `cancelled`，未開立發票。代碼維持 `used`（依設計，取消訂單不退回首單權益）。
- ShipAny：為 #1009 建立的出貨單（ShipAny Order ID `456668fc…`）於 2026-10-18 在 ShipAny 後台「全部訂單」確認為「訂單取消」，不會出貨。
- 觀察：CARE `orders.shipping_amount` 記錄折扣前運費 146（實付總額 20 正確），之後做運費報表需扣除折扣。
- 「首單未使用代碼 → 停用折扣並標記 `expired`」的分支：已於 2026-10-18 另行驗證，見下節。

## 會員首單免運：首單未用代碼 → 代碼作廢（2026-10-18，分支 `claude/perk-expiry-test-results`）

**「首單沒用代碼就作廢」分支已在正式站驗證通過**：

- 使用者同意以主帳號 `charlie.liu6989@gmail.com` 測試（接受其首單免運權益因此作廢）。主帳號以 Google 登入 CARE（Google 登入於同日修復，見 PR #55），在 `/promotion` 領取代碼 `LCVED46LF4DJ`，Shopify 建立綁定該顧客的免運折扣 `gid://shopify/DiscountCodeNode/1494065315907`。
- 結帳不輸入代碼，於 TapPay 沙盒付款，回到 Shopify 感謝頁（確認碼 59LM0DEFJ）：訂單 **#1010** 已付款 NT$166（商品 NT$20＋運費 NT$146，未折抵）。
- 訂單 webhook 寫入 CARE `orders`（`paid`、`discount_codes` 空），5 秒後 `partner_member_perks` 由 `issued` 變為 **`expired`**。
- Shopify 後台該折扣狀態為「已到期」、已使用 0 次；時間軸顯示 SAENGAK Order Sync 停用此折扣兩次（推測訂單建立與付款兩個 webhook 各觸發一次，第二次無實質影響）。
- 收尾：使用者同意後於 Shopify 取消 #1010，退款 NT$166 至 TapPay（沙盒）、補回庫存，未寄顧客通知。CARE `orders` 同步為 `cancelled`／`refunded`；電子發票工作（operation `issue`）在 0 次嘗試時轉為 `cancelled`，未開立發票。代碼維持 `expired`（取消訂單不退回首單權益）。
- 當時尚未確認：#1010 的 ShipAny 出貨單（ShipAny Order ID `974c3fef…`）是否為「訂單取消」。後續 2026-10-20 已有全部訂單列表顯示「訂單取消」的回讀紀錄，詳見 [物流與金流上線清單](LOGISTICS_PAYMENTS_PLAN.md)；不再列為待取消項目。
- 觀察：Shopify 結帳頁的瀏覽器分頁標題仍顯示「Checkout - My Store 7」（頁首已是 LUCISSI CARE、感謝頁標題亦為 LUCISSI CARE），可能為快取，待觀察。

**Migration 版本對齊（2026-10-18）**：`partner_member_perks` 檔名由 `20261017120000` 改為正式站實際記錄的 `20261016205350`（母站 repo 另改為 `20261016205402`），避免日後 `supabase db push` 以為尚未套用。另發現 `20261016111000_grant_coupon_service_access.sql` 不在正式站 migration 紀錄，但正式站 `service_role` 已具 `promotions`／`user_coupons` 的 select／insert／update／delete 權限，內容等同已生效；是否補記錄需使用者同意，未變更正式站。ShipAny 端 #1009 已確認為「訂單取消」。

**母站權限**：`j97kr5-7b` 的 LUCISSI Product Sync 第 12 版核准後已授予 `read_customers`／`write_customers`，但同時移除了未寫在 `shopify.app.toml` 的 `write_inventory`／`read_locations`。母站 PR #36 補回 `read_inventory`／`write_inventory`／`read_locations` 並加測試，發布第 13 版且已核准；以新 token 實測顧客、地點、庫存查詢皆成功。母站權益 `CARE_MEMBER_PERK_ENABLED` 仍關閉。

**開放領取**：本次將 CARE production 的 `VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED` 設為 `true` 並重新部署，優惠活動頁與會員中心「我的優惠券」顯示領取卡片（驗證結果見 PR 說明）。

## 分享圖與主畫面圖示（2026-10-17，分支 `claude/share-icons`）

補齊 Logo 規範網站導入步驟 3–4（暫用字標版本）：

- 以 sharp 從暫用字標 SVG 產生 `public/apple-touch-icon.png`（180px）、`public/favicon-32x32.png`，以及 `public/images/brand/og-image.png`（1200×630，`ivory` #F8F5F1 底、Primary 字標 560px 寬、`plum`，依規範置中）。
- `index.html` 加入 32px PNG icon、`apple-touch-icon`、Open Graph（type、site_name、locale、title、description、image 與尺寸、alt；不設固定 `og:url`，因所有路由共用 `index.html`，固定值會讓各頁分享被併成首頁）及 `twitter:card=summary_large_image`。各頁仍共用首頁的分享資訊；商品頁的分享標題與圖片已於 2026-10-18 由 `api/share/product.ts` 處理（見最新一節）。
- 已驗證：本機 dev server 四個圖檔皆 200 且型別正確、12 個分享標籤存在；目視檢查分享圖與圖示。
- 未處理：`.ico`（現代瀏覽器用 SVG／PNG 即可）；設計師正式檔到位後需重產這三張圖。

## 配送文案比照 LUCISSI（2026-10-17，分支 `claude/shipping-copy-home-delivery`）

使用者要求比照 LUCISSI 物流設定。唯讀檢視兩店 Shopify 後台：CARE `gh2xgs-zf` 與母站 `j97kr5-7b` 都只有台灣「標準」宅配 NT$146、滿 NT$1,500 免運，沒有超商取貨；母站網站設定列出的三種超商取貨皆為關閉。CARE 網站卻有多處寫超商取貨，已改為只寫黑貓宅急便常溫宅配：

- 商品頁與商品預覽頁標籤「超商 / 宅配」改為「黑貓宅急便宅配」；FAQ 配送時間改為黑貓常溫宅配、付款後約 3 至 5 個工作天（與 Shopify 運費標示一致）、目前不提供超商取貨；FAQ 運費改用 `DEFAULT_SHIPPING_FEE`／`DEFAULT_FREE_SHIPPING_THRESHOLD` 顯示 NT$146／滿 NT$1,500 免運。
- 優惠頁免運副標、購物車手機號碼說明與「下一步」提示、後台站點設定說明、評價未送達訊息、隱私權政策的 ShipAny 資料項目，一併移除超商取貨字樣。
- `scripts/verify-public-content.mjs` 新增五個超商取貨宣稱片語，防止回歸（舊 build 產物即被擋下，重新 build 後通過）。
- 已驗證：本機 FAQ 兩題與商品頁顯示新文案、無主控台錯誤；typecheck、lint、Vitest 482 項、build、`verify:content` 通過。

**更正上節測試訂單判讀**：以使用者 Chrome 唯讀檢視 CARE Shopify 後台，訂單最新仍為 #1008（10/16 的隔離驗收單、已退款），未完成結帳也沒有 lucissitest 的紀錄，表示首次測試結帳在 Shopify 端未成立訂單，並非 webhook 故障；CARE `orders` 自 8/26 後無新單是因為商店沒有新訂單。代碼 `LCKQ4A74N7WC` 仍為 `issued`，待使用者重新結帳並回報訂單號。

## 暫用字標與會員首單免運上線進度（2026-10-17，分支 `claude/interim-wordmark`）

**字標**：使用者同意先以程式排出方向 A 家族字標，取代頁首 PNG（「care」在頁首不到 1px）。依設計系統 Logo 規範，以 Cormorant Garamond 400（LUCISSI，字距 0.32em）與 Noto Sans TC 500（CARE）轉成外框路徑（OFL 字型），不依賴裝置字型；單色 `currentColor`／`text-brand`（plum #5B3D48）。

- `BrandLogo` 改輸出 inline SVG，`lockup` 為 `small`（預設，header 150px／手機 138px）、`primary`（≥200px，重設密碼頁 220px）、`horizontal`。路徑資料在 `src/components/base/brandLogoPaths.ts`；同規格的 SVG 檔在 `public/images/brand/lucissi-care-{small,primary,horizontal,icon}.svg`。
- `index.html` 加入 `favicon.svg`（plum 方形＋Cormorant「L」，規格中的暫定圖示）與 `theme-color`。舊 `lucissi-care-logo.png` 移除。
- 已驗證：本機 dev server 手機與 1440px 桌機頁首皆顯示新字標（桌機 150×37px、plum、無主控台錯誤）；`tsc`、lint、Vitest 482 項、build、`verify:content` 通過。
- 未處理：設計師正式 SVG、`.ico`／`apple-touch-icon`、Open Graph 分享圖；Email 範本未使用此元件。

**會員首單免運正式上線進度**（依 `docs/LUCISSI_MEMBER_PARTNER_API.md` 步驟）：

- 已完成：兩站正式 Supabase 套用 `partner_member_perks`（MCP 記錄版本 CARE `20261016205350`、母站 `20261016205402`；2026-10-18 已將兩個 repo 的檔名改為這兩個版本）；兩站 Vercel production 設定 `PARTNER_MEMBER_SECRET`、`PARTNER_MEMBER_STATUS_URL`；母站 PR #33、修正 PR #34 已合併；兩站互相簽章呼叫 `member-status` 回 200、未簽章與錯誤簽章回 401。
- CARE 已開 `LUCISSI_MEMBER_PERK_ENABLED=true`（前台卡片仍隱藏）。首次領取時 Shopify 拒絕 `appliesOnOneTimePurchase`／`appliesOnSubscription`（商店未使用訂閱），PR #46 移除後，測試會員 `charlie.liu6989+lucissitest@gmail.com` 成功領取 `issued` 代碼並建立綁定顧客的 Shopify 折扣（亦證實 CARE app 具顧客權限）；代碼不在公開優惠列表。
- （已由 2026-10-18 一節取代）當時待解決：使用者以此代碼與 TapPay 測試卡完成結帳、結帳頁運費為免運，但訂單未寫入 CARE 資料庫（正式 `orders` 最新為 2026-08-26 的 #1007），代碼仍為 `issued`；需查 Shopify `gh2xgs-zf` 的 webhook 投遞結果。母站 app 第 12 版已要求 `read_customers`／`write_customers`，但 `j97kr5-7b` 安裝仍未授予，母站權益維持關閉。尚未做「不用代碼的首單」停用測試、未開前台卡片旗標、測試訂單尚未取消。

## LUCISSI 會員首單免運（會員互通第 1 階段，2026-10-17，分支 `claude/lucissi-member-perk`）

使用者決定第 1 階段權益為雙向首單免運；母站「女性護理私密凝膠」採「連到 CARE」而非搬移（CARE 只有 SAENGAK 的原廠文件，搬移會多一份需維護的 PIF）。母站部分由另一個工作階段在 `LUCISSI_website` 另開 PR。契約與上線步驟見 `docs/LUCISSI_MEMBER_PARTNER_API.md`。

- 新增 `POST /api/partner/member-status`（HMAC 簽章、300 秒時間窗、只回 `isMember`）與 `api/_lib/partner-member.ts`。
- 新增 `POST /api/promotions/lucissi-member-perk`：Email 已驗證、CARE 首單（先同步認領同 Email 訪客訂單）、母站確認為會員時，為這位會員建立專屬 Shopify 免運折扣（單一 `LC` 代碼、總使用 1 次、綁定本人 Shopify 顧客、60 天到期）；紀錄狀態 pending → issued → used／expired，同時領取只回「建立中」。訂單 webhook 在會員第一筆付款訂單後結算：用了代碼標 used，沒用就停用折扣標 expired。會員折扣依名稱前綴與代碼格式從公開列表與一般領券流程排除（不依賴環境變數）。PR #45 Codex 審查後由「共用折扣＋批次代碼」改為此設計。
- 新增 migration `20261016205350_partner_member_perks.sql`（原檔名 `20261017120000`，2026-10-18 對齊正式站版本）（`public.partner_member_exists` 僅 service_role、`public.partner_member_perks` 會員只能讀自己的）與 pgTAP `partner_member_perks.test.sql`（12 項）。
- 優惠活動頁與會員中心「我的優惠券」加上領取卡片，以 `VITE_PUBLIC_LUCISSI_MEMBER_PERK_ENABLED` 控制，預設隱藏。隱私權政策新增「與 LUCISSI 的會員資格互認」。
- 已執行驗證：`npm test -- --run`（49 檔／482 項）、`npm run build`、`npm run verify:content`、`npm run verify:supabase` 通過；本機 Supabase 套用 migration 後 `npm run test:db` 225 項通過。本機開啟旗標確認卡片未登入狀態的畫面與文案；登入後領取流程以單元測試涵蓋，未在瀏覽器端到端執行。
- 未執行：未套用正式 migration、未設定 Vercel 環境變數、未部署；綁定顧客的代碼能否在本店結帳套用需上線時實測；母站 API 尚未完成，兩站互相呼叫未驗證。

## 商品改名、母站分工與會員互通決策（2026-10-17）

- 使用者決定：品類分工照建議執行；會員需要互通；互認對象只限 lucissi.com 官網會員（品牌另在蝦皮販售，蝦皮買家不在互認範圍）；兩站同屬拜悠衣品有限公司（兩站頁尾統一編號 90014835 一致）。
- Shopify `gh2xgs-zf`（使用者授權，經 Chrome 已登入的後台）：商品 7811041820739 依款式判斷適合 CARE（高腰純棉、雙層棉質底襠、僅側邊蕾絲），只有名稱不符語氣，標題「性感蕾絲女三角內褲」改為「蕾絲邊高腰純棉三角褲」；網址 handle 未改；重新載入回讀標題與搜尋結果標題皆為新名稱，正式站商品頁回讀新名稱。後台另有含「性感」的草稿商品（蕾絲內褲、蕾絲睡衣），未上架、未更動。
- 正式站公告列回讀「LUCISSI 的日常照護系列｜全館滿 NT$1,500 免運」（PR #43 已部署）。
- 母站正式分類頁唯讀盤點：私密保養 1（女性護理私密凝膠）、個人護理 1（面膜）、除毛用品 0、高腰包臀褲 11、無痕舒適褲 24、運動與休閒 21；部分內褲同款同時在兩站販售。分工規則因此修正為：照護化粧品只在 CARE；機能貼身衣物可兩站並列但 CARE 為主、價格庫存由 ERP 一致；性感款只在母站；CARE 品名不用「性感」等字眼。
- 第 1 階段會員權益建議「雙向首單免運」，待使用者確認；實作需同時修改 `LUCISSI_website` 與本程式庫。完整內容見設計系統「母站分工與會員互通」。
- CARE 列表售價約 NT$20–689（中位數約 NT$69，列表最低規格價），供日後評估免運門檻參考。

## 免運門檻比照 LUCISSI 改為 NT$1,500（2026-10-17，分支 `claude/free-shipping-1500`）

使用者決定免運門檻「按照 LUCISSI」；母站 `LUCISSI_website/config/brands/lucissi.manifest.json` 為滿 NT$1,500、未滿 NT$146。

- 程式碼：`DEFAULT_FREE_SHIPPING_THRESHOLD` 1499 → 1500；公告列、購物車免運進度、後台預設值隨常數更新；FREESHIP 後備促銷說明改由常數產生。
- 資料庫：migration `supabase/migrations/20261016195154_align_free_shipping_threshold_with_lucissi.sql`（`site_settings.free_shipping_threshold` 改 1500；FREESHIP `min_spend` 改 1500，說明只替換金額、保留「每位顧客限用一次・不可與其他折扣併用」）。使用者同意後，2026-10-17 以 MCP `apply_migration` 套用到正式 Supabase `tmqzkagkrzhioftvwbqo`（版本 `20261016195154`，檔名同步）；套用前回讀 1499，套用後回讀 threshold 1500、FREESHIP 1500。
- Shopify `gh2xgs-zf` 後台（使用者授權，經 Chrome 已登入的後台操作）：運送設定檔「一般設定檔」› Domestic › 標準：最低訂單金額 1,499 → 1,500，運費 $146 不變，重新載入回讀「滿 $1500.00 免費」；折扣「初夏免運專案 - 滿額免運費」（代碼 FREESHIP）：最低消費 $1,499 → $1,500，重新載入回讀「最低消費金額 $1,500.00」。折扣標題仍含過季的「初夏」，未更動。
- 正式 API `https://lucissicare.com/api/shopify/discounts` 回讀 `siteSettings` `{freeShippingThreshold: 1500, defaultShippingFee: 146}`，FREESHIP `min_spend` 1500。
- 注意：FREESHIP 由「SAENGAK Order Sync」應用程式建立並曾編輯；若該應用程式日後重新同步折扣，需確認不會改回 1,499。
- 已執行驗證：`npm test -- --run`（47 檔／461 項）、`npm run build`、`npm run verify:content`、`npm run verify:supabase`（靜態檢查）通過。
- 未執行：本分支程式碼尚未合併部署；合併前公告列仍顯示舊的 1,499（購物車與結帳已是 1,500）。

## 照護入口收斂為「貼身照護」（2026-10-17，分支 `claude/care-pillars-narrow`）

依設計系統「照護面向評估」的市場與品牌評估，使用者決定收斂五個面向（前一節 PR #41 已上線的版本）。

- 導覽改為 全部商品｜私密保養｜舒適內搭｜生理期照護｜LUCISSI Talk；首頁入口由五欄改三欄。品牌主張由「照顧身體的日常」改為「貼近身體的日常照護」，背書句「LUCISSI 的日常照護系列」不變。
- 身體保養併入私密保養（子分類「除毛與修整」）；運動內衣併入舒適內搭（子分類「運動時穿著」）；肌膚保養與輕盈運動退出導覽與首頁。
- 新增跨分類情境入口「生理期照護」（`isPeriodCareProduct`）：生理褲、私密濕巾、私密舒緩凝膠、內搭清洗配件，或標籤／productType 明確標示生理期的商品。
- 舊連結保持可用：`身體保養`→私密保養並預選「除毛與修整」，`輕盈運動`→舒適內搭並預選「運動時穿著」，`肌膚保養`→全部商品；`私密護理`、`貼身穿著`、`舒適穿著` 照舊。
- 首頁主視覺、品牌宣言、頁尾背書、關於我們、全部商品頁與 meta description 的範圍文案同步改為「私密保養、舒適內搭，與生理期照護／的每一天」。
- 已執行驗證：`npm run typecheck`、`npm test -- --run`（47 檔／461 項）、`npm run build`、`npm run verify:content`（166 檔）通過。本機 dev server 連既有 Shopify 資料：私密保養 9（含除毛刀）、舒適內搭 18（含運動內衣）、生理期照護 5、`身體保養` 舊連結 1 件並預選子分類、`輕盈運動` 舊連結 1 件、`肌膚保養` 舊連結 27 件全部商品；桌機與手機 375 首頁無水平捲動。
- 未執行：未部署；未改 Shopify 後台。「性感蕾絲女三角內褲」仍在舒適內搭，是否移回母站待使用者決定。

## 五個照護面向導覽與背書文案（2026-10-17，分支 `claude/lucissi-care-brand-web-51f3a7`）

依使用者確認的提案（設計系統「導覽與文案提案」）實作；重疊品類、會員互通、免運門檻統一與新照片仍待使用者決定，未處理。PR #40 已於同日合併後再接續本分支。

- 新增 `src/content/carePillars.ts` 作為五個面向（私密保養／身體保養／肌膚保養／舒適內搭／輕盈運動）的單一來源：導覽名稱、頁首文案、首頁圖卡、子分類、商品歸類與舊分類名對應。舊網址 `?category=私密護理`、`貼身穿著`、`舒適穿著` 仍可用，會解析為新面向。
- 商品歸類只在程式端判斷，**未改 Shopify 後台**：除毛刀→身體保養、護衣袋→舒適內搭、運動內衣→輕盈運動；運動與身體保養只看品名與 productType（內褲帶「運動時穿著」標籤時仍歸舒適內搭）。
- `brandOwnership.ts`：非 SAENGAK 關鍵字加入「內衣」「運動」，productType「舒適內搭」「輕盈運動」也視為非 SAENGAK，避免運動內衣被誤標 SAENGAK。
- Header：導覽改為 全部商品｜五個面向｜LUCISSI Talk（優惠活動、關於我們移到頁尾與手機選單），目前面向加底線並標 `aria-current`；公告列改為靜態「LUCISSI 的日常照護系列｜全館滿 NT$1,499 免運」（門檻取 `DEFAULT_FREE_SHIPPING_THRESHOLD`，不另打 API；Supabase 門檻若改，這裡要一起改）。結帳安全說明移出公告列。
- 搜尋／分類頁：五個面向的頁首文案與子分類切換；子分類文案移除「專利高活性」「專利益生菌」「韓國沙龍級」「頂級親膚純棉」等無文件依據的宣稱。商品少於 4 件的面向在商品下方加上 LUCISSI Talk 文章（`PillarArticles`）；沒有商品時不顯示「找不到商品」，改顯示「正在準備中」與文章。
- 首頁：主視覺由 5 張減為 3 張並移除重複標題；新增五面向入口（`PillarSection`）與「來自 LUCISSI」區塊；「精選產品」改「本季精選」並刪除「最受歡迎」字樣；Solution 區 h2 改「超值組合」；貼身穿著橫幅改舒適內搭。
- 頁尾加 LUCISSI 背書與「前往 LUCISSI」連結，新增「品牌」欄（關於我們、LUCISSI Talk、優惠活動）。關於我們、精選頁文案同步；`<title>`／meta description 改為「LUCISSI CARE｜LUCISSI 的日常照護系列」。
- `verify-public-content.mjs` 新增被移除宣稱的回歸檢查。
- 新面向暫用既有 v5 照片（身體保養 `home-philosophy`、肌膚保養 `article-care`／`about-daily-portrait`、輕盈運動 `about-balance-portrait`），待使用者決定是否新製。
- 已執行驗證：`npm ci`（worktree 原本的 node_modules 早於 Tailwind 4 遷移，build 找不到 `@tailwindcss/postcss`）、`npm run typecheck`、`npm test -- --run`（47 檔／459 項）、`npm run build`（僅既有 chunk 大小警告）、`npm run verify:content`（166 檔）皆通過。本機 dev server 連既有 Shopify 資料逐一檢查五個面向與舊網址：私密保養 8、身體保養 1、肌膚保養 0（顯示準備中與文章）、舒適內搭 16、輕盈運動 1；桌機與手機 375 首頁、關於我們、頁尾無水平捲動或錯位，console 無錯誤。
- 已知：舒適內搭目前包含「性感蕾絲女三角內褲」，與 CARE 非性感化語氣不一致，屬商品選品決定，未更動。
- 未執行：未部署；未改 Shopify productType／Collections；未更新 `sitemap.xml`（目前未列分類網址）。

## 品牌檢視低風險視覺修正（2026-10-17，分支 `claude/compassionate-chaum-640a12`）

依 LUCISSI CARE 品牌檢視只做機械性修正；導覽分類、文案定位、LUCISSI 背書與 Logo 仍待營運決策，未變更。

- 字型：`--font-sans` 改為 `"Noto Sans TC"` 優先（Apple 裝置原本會先用 `-apple-system`），Google Fonts 載入補上 800／900 字重供 `font-extrabold`／`font-black` 使用；移除未使用的 Pacifico 字型載入與 `.logo-font`。
- 對比：`text-gray-400`（#8A7B79，在 #F8F5F1 上 3.72:1）的文字用途（文章日期、刪除線原價、說明文字、收藏愛心、規格選項、後台輔助文字）及 input／textarea placeholder（全域規則與 14 處明確的 `placeholder-gray-400`）改為 `gray-500`（#655859）。保留 `gray-400` 的只有圖示、✕ 關閉鈕與停用／不可選狀態（非文字 3:1 已達標，停用元件不受 WCAG 對比要求）。
- 首頁：移除兩個空白 `py-12 bg-white` 間隔區；LUCISSI Talk 區改為白底，與上方象牙色 EditorialHero 以底色區隔。刪除未被引用的 `StorySection.tsx`。
- 跑馬燈：`--marquee-height` 由 28px 改為 32px，`Header.tsx` 的橫幅高度與兩個 header 的 `marginTop` 改用該變數（`.page-content` 頁面內容因此下移 4px）；`prefers-reduced-motion: reduce` 時停止動畫，改為靜止並以省略號截斷。
- 商品卡（`ProductCard` 與首頁 `SolutionSection` 同款卡片）：價格改為 `NT$`；BEST／NEW 標籤由紅／藍改為品牌紫 `bg-brand`＋`text-white`（#5B3D48／#FFFDFC）；手機（`sm` 以下）價格字級由 18px 改 16px，避免 `NT$` 前綴在 320px 寬超出卡片內距。移除未使用的韓元換算函式。
- 已執行驗證：`npm run typecheck`、`npm test -- --run`（46 檔／453 項）、`npm run build`（僅既有 chunk 大小警告）、`npm run verify:content`（160 檔）皆通過。以本機 dev server（連既有 Shopify 資料）用 Chrome 擷取首頁與 `/search` 修改前後全頁畫面（桌機 1280、手機 390），另測 reduced-motion 與 320／360 寬價格寬度；首頁桌機高度少 192px（兩個間隔區），其餘版面無回歸。目前商品資料沒有 BEST／NEW 標籤，新標籤顏色僅經程式碼確認。
- 未執行：未部署、未在實體 iOS 裝置確認字型。

## 正式服務查核（2026-10-17）

- 正式 Supabase Auth：site_url 為 `https://lucissicare.com`，回跳白名單包含正式 `/auth/confirm` 與 `/reset-password`，Email 驗證開啟。SMTP 為 `smtp.resend.com:465`／`resend`，寄件地址 `noreply@auth.saengak.com.tw`；原寄件者顯示名稱 SAENGAK 已改為 LUCISSI CARE，API 回讀其餘 SMTP 憑證及 Auth 設定未變。
- 實際正式驗證信寄送 HTTP 200，Resend `01a145c3-72b7-7ee8-b487-3e1470c5414a` 回讀 LUCISSI CARE 寄件者、01:30 Delivered。測試 Email 為 `company@lucissi.com`；本輪在正式 Auth 建立待驗證帳號，未建立訂單／付款。使用者已確認收信並成功回到正式站；DB 回讀 Email 已驗證、最後登入為 2026-10-17 01:33:40（Asia/Taipei）。
- Shopify `gh2xgs-zf` 的 TapPay 顯示「啟用中／測試模式已開啟」，無實際收款。管理入口需 TapPay Portal 登入；光貿也停在登入頁，使用者表示將登入兩者。尚不能確認正式商家資格與光貿 seller／API key。
- 正式 outbox 兩筆 pending／attempts=0 對應 #1006（8330730242115）、#1007（8339114950723）；Shopify API 確認兩筆 test=true、TapPay SALE SUCCESS/test=true。兩筆發票工作已改為 manual_review、last_error_code=SHOPIFY_TEST_ORDER 並回讀 attempts=0／未開票，排除自動派送；Shopify 訂單未取消、未退款。
- Vercel 中 Amego 欄位存在，但為 sensitive、不可解密讀回；「欄位存在」不代表正式憑證或 release/mode 已驗證。本輪未呼叫正式發票派送 API，未變更任何金流／發票開關。正式 `guest_checkout_enabled=false`。
- 修正 Vercel 發票開關為只有明確 `AmegoInvoiceReleaseEnabled=true` 才能派送，與 Edge Function 一致；缺值、空值、false、大寫 TRUE 及其他值皆回 503，不認領工作／不呼叫供應商。46 檔／453 項測試、typecheck、build 通過；修正 b26667a 已推送，CI 38940417377 成功，Vercel dpl_DHFEiYrmqFfANZsqEhM1UuhU5HN3 Ready 且 lucissicare.com alias 回讀該 SHA。


## 訪客結帳上線準備（2026-10-16）

- 修正 `530b2c3` 已推送 main，GitHub Actions `38899581967` 成功；正式 Vercel `dpl_5rAjoDsTwBHiuFkdsN7jvJZSoeRR` Ready，`lucissicare.com` alias 已回讀綁定該版，會員登入按鈕已恢復。訪客 Turnstile 使用獨立 site key。
- 六個正式 Shopify webhook 已原地更新至 `https://lucissicare.com/api/webhooks/shopify`。限速實測前 10 次無登入請求回 401，超限回 429。
- 已建立無正式資料的 Supabase 分支 `guest-checkout-acceptance`（`cpgdxvqywuhredsdgvrd`）；只有此分支訪客開關為 true。分支費用 US$0.01344／小時另加用量，驗收結束需清理。
- 隔離驗收：實際 TapPay 沙盒付款訂單 **#1008／NT$166** 成功，Shopify 真實 webhook 寫入隔離 DB；使用者確認 `company@lucissi.com` 收到訂單確認信。
- 發票：獨立光貿公開沙盒 smoke 發票 `AB12361278` 開立及作廢皆回讀 99。#1008 在 Vercel 發現 `fetcher is not a function`，已修正預設 fetch handler 誤把 runtime context 當 fetch 的問題；隔離部署 `dpl_3ATpoHvu9q54cJzikidENsyuooCC` 測試發票 `AB12361301` 已回讀 99；#1008 已取消並回讀 TapPay 測試退款成功，作廢亦回讀 99。
- 新增 migration 明確授予 `service_role` promotions／user_coupons CRUD；只套用隔離分支，正式庫原本已有這些權限。隔離 hosted DB 8 檔／213 項 pgTAP 通過；程式 46 檔／449 項通過，修正後 Preview build 成功。
- 測試分支 SMTP 535 已以經核准的單一網域寄信金鑰修復，Resend 回讀 Delivered，使用者確認收信並已驗證 Email；使用者在手機被 Vercel 保護擋住回跳，已寄限時存取連結及新登入信。20:22 使用者確認進入會員頁，DB 回讀 #1008 已認領且正確歸屬該已驗證會員。正式 SMTP 未變更。
- 正式 `guest_checkout_enabled=false`，本輪最後回讀訪客訂單／聯絡資料／link 皆 0。真實 Turnstile 已通過隔離桌機前端與 API，手機已見驗證成功；仍缺正式付款與發票設定及訪客個資營運規則。TapPay 仍為測試模式。
- 五項測試 webhook 已刪除，Admin API 回讀只剩原六項正式訂閱。測試分支與寄信金鑰暫保留供真人 Turnstile 驗收。
- 真人 Turnstile Preview `dpl_HY7KGcAykeeTqqrSKpofn6xE6uDb` 與 alias `saengak-web-d2ux-guest-acceptance.vercel.app` 已建立，Cloudflare 與伺服器精確 whitelist，20:27 使用者手機截圖顯示驗證成功（Email 空白阻擋符合預期）；20:29 桌機完成真實驗證並導向 Shopify，DB 新增 guest link，未付款。手機填 Email 後導向待確認。
- 詳細證據、暫時訂閱及清理事項見 [訪客結帳上線查核](GUEST_CHECKOUT_LAUNCH_CHECKLIST.md)。

## 訪客結帳前端（2026-10-16，分支 `claude/guest-checkout-frontend`，疊在 PR #37 上）

實作 `docs/GUEST_CHECKOUT_PLAN.md` §9 步驟 4，細節見該文件 §9.2。

- 程式碼：`CartSidebar` 與新元件 `SignedOutCheckoutActions`（未登入且開關開啟時顯示「登入結帳（使用會員優惠）」與「訪客結帳」）、`src/lib/shopifyCheckout.ts` 訪客請求與新錯誤碼、`src/lib/guestOrders.ts`（`claim_guest_orders`）、`AuthContext` 於 `SIGNED_IN` 認領、會員中心載入訂單前認領、`/order-status` 訪客說明。
- 已執行驗證：`npm test -- --run`（44 個檔案、413 項通過，新增 31 項）；`npm run build` 通過。
- 未執行：未在瀏覽器實測訪客流程（需要開關為 true 與 `VITE_PUBLIC_TURNSTILE_SITE_KEY`）；未開啟 `guest_checkout_enabled`、未套用任何遠端 migration、未部署。

## 訪客結帳後端（2026-10-16，分支 `claude/guest-checkout-backend`）

實作 `docs/GUEST_CHECKOUT_PLAN.md` §9 步驟 1–3，細節見該文件 §9.1。

- 程式碼：migration `20261016024415_allow_guest_checkout_orders.sql`、`parseShopifyOrderWebhook` 解析訂單 Email、`api/create-shopify-cart.ts` 訪客分支與 `api/_lib/turnstile.ts`。前端未修改。
- 已執行驗證：`npm test -- --run`（43 個檔案、400 項通過，含 PR #37 審查修正）；本機 Supabase（Docker）`npm run test:db`，213 項 pgTAP 斷言通過，其中 `guest_checkout.test.sql` 43 項（含認領競態）。Migration 以 `supabase migration up --local` 套用在既有本機資料庫上，未從空資料庫重建。
- 正式資料庫：2026-10-16 已以 MCP `apply_migration` 套用到正式 Supabase `tmqzkagkrzhioftvwbqo`（正式版本 `20261016024415`，檔名同步）。套用前確認：既有 11 筆 checkout link、2 筆訂單皆有會員；正式 `sync_shopify_order_webhook` 與 repo 20260904 版本內容相同（md5 一致）。套用後回讀：三個函式內容與 migration 檔 md5 一致；5 個 check constraint 已驗證；`guest_checkout_enabled` 為 `false`；`private.guest_order_contacts` 未授權 anon／authenticated、RLS 開啟；`claim_guest_orders` 只授權 authenticated。
- 未執行：`dhktmpcvtoxcicqkwgpn` 未觸碰；未部署 Edge Function `shopify-orders-webhook`（舊版呼叫新 RPC 相容，因 `p_contact_email` 有預設值）；未設定 `TURNSTILE_SECRET_KEY`。§8 的正式設定仍待查證。
- 部署順序：合併前先把 migration 套用到正式 Supabase，再部署 webhook 程式（Vercel 與 Edge Function）。呼叫端在舊 RPC 上會不帶 `p_contact_email` 重試，訂單同步不會中斷，但這只是保險。
- 審查修正（PR #37）：認領競態的 upsert 條件、`p_contact_email` 為空不送與 `PGRST202` 退回、Turnstile `hostname`／`action` 檢查（`TURNSTILE_ALLOWED_HOSTNAMES`）。

## 訪客結帳設計（2026-10-16，分支 `claude/guest-checkout-plan`）

只新增設計文件 `docs/GUEST_CHECKOUT_PLAN.md`，未修改程式碼或 migration，也未查詢或變更任何正式服務。

- 阻塞點已確認：`sync_shopify_order_webhook` 找不到會員 link 就回 `unlinked` 並提早結束（不寫 orders、不建立發票工作）；`orders.user_id`、`shopify_checkout_links.user_id` 為 `not null`；upsert 條件 `excluded.user_id = orders.user_id` 對 null 不成立；webhook 解析器不讀訂單 Email。
- 方案重點：link 與 orders 加 `checkout_kind`、`user_id` 可為 null；訪客 Email 存 `private.guest_order_contacts`；訪客購物車需 Turnstile、不得帶折扣碼、以 `site_settings.guest_checkout_enabled` 控制上線；認領只比對**已驗證**的 Email；查詢 API 只回傳限縮欄位並限速。
- 未實作原因：需重建正式訂單同步 RPC、新增免登入 API，且依賴尚未查證的正式設定（Supabase Email 確認、Shopify 顧客聯絡方式、實際 webhook 端點）。見設計文件 §8、§10。

## Tailwind CSS 4 遷移與完整稽核（2026-10-16，分支 `claude/tailwind4-full-audit`）

接續 CI 修復分支，移除剩餘 25 項開發依賴稽核問題，CI 恢復為單一 `npm audit --audit-level=moderate`。合併含 PR #30 的 `main` 時，以同一流程（先移除 v3 無效 class、再跑升級工具、再套用修正）重新遷移 `main` 版本的 `src/`，而非手動合併 class 字串；對 `main` 未改動的檔案，該流程輸出與本分支先前結果一致。

1. **Tailwind CSS 3.4 → 4.3**：以官方 `@tailwindcss/upgrade` 轉換後人工修正。`tailwind.config.ts` 併入 `src/index.css` 的 `@theme`；PostCSS 改用 `@tailwindcss/postcss`，移除 `autoprefixer`。
   - 升級工具誤改的非 class 值已還原：Google 按鈕 `theme: 'outline'`、`Button` 的 `variant: 'outline'`。
   - 為維持 v3 畫面而加入的相容設定（皆在 `src/index.css`，含註解）：預設邊框色、placeholder 色、按鈕 pointer、表單欄位底色；v3 預設色票（使用到的色系）與 rem 行高；`space-x/y` 的 v3 選擇器；網站自訂樣式放到 `@layer utilities` 末端以保留 v3 cascade；漸層加 `/srgb` 保持 v3 的 sRGB 插值。
   - 刪除 `index.css` 中與 Tailwind 內建／主題重複的 `.bg-brand`、`.bg-brand-ink`、`.text-brand`、`.border-brand`（升級工具把 `text-[#5B3D48]` 等改成 `text-brand`，重複定義會蓋過 `border-t-transparent` 等設定）及 `.line-clamp-1/2/3`（v3 把響應式 variant 輸出在自訂 CSS 之後，`md:line-clamp-none` 才能生效）。
   - 移除在 v3 中不存在、v4 才會生效的 class（`shadow-xs`／`shadow-2xs`、`backdrop-blur-xs`、`drop-shadow-xs`、`scrollbar-none`），以免新增原本沒有的陰影、模糊或隱藏捲軸；`.shadow-xs`（v3 的 `shadow-sm`）加入扁平設計的去陰影清單。
   - 26 組「基礎 `leading-*` 搭配響應式 `md:text-*`」補上 v3 等效的 `md:leading-*`（v4 中 `leading-*` 會優先於 `text-*` 的行高）。
   - 保留 promotion 頁 spinner 的 `border-3`：v3 下此 class 無效、spinner 沒有邊框而不可見，v4 讓它顯示；這是唯一刻意的畫面變更。
2. **Vercel CLI**：最新 64.2.0 仍經 `@vercel/*` → ts-morph → fast-glob → micromatch 帶入 `braces`（無修補版本），因此不升級而是移除 devDependency；`dev:vercel` 改為 `npx --yes vercel@64 dev`。原本只為 Vercel CLI 依賴樹存在的 `overrides` 全部移除，lock 中其他套件版本未變。

### 本次本機驗證

Node.js v26.3.1、npm 11.16.0；另以 `npx npm@10.9.4` 模擬 CI 的 npm 10。

| 檢查 | 結果 |
| --- | --- |
| 乾淨目錄 `npx npm@10.9.4 ci --ignore-scripts`（lock 未被改寫）與 `npm ci`（npm 11） | 通過 |
| `npm audit --audit-level=moderate`（npm 11 與 npm 10） | 0 項 |
| `npm run typecheck` | 通過 |
| `npx tsc -p tsconfig.app.json --noEmit` | 27 項錯誤，與 `main` 基準相同（既有問題，見待處理 3） |
| `npm test -- --run`（合併 PR #30／#31 後） | 41 個檔案、365 個測試全部通過 |
| `npm run build` | 通過；仍有主 chunk 超過 500 kB 的警告 |
| `npm run verify:content` | 通過，檢查 157 個檔案 |
| `npm run verify:supabase` | 靜態基線通過 |
| 畫面比對：`main`（v3，含 PR #30）與本分支合併結果（v4）dev server，本機 Chrome headless，1440×900 與 375×812；首頁、商品頁、商品列表、搜尋、購物車側欄、登入、註冊、會員（未登入）、優惠活動、訂單查詢、部落格、社群、熱門好評、退換貨、FAQ、客服 | 32 組整頁截圖逐像素比對皆 0 差異（退換貨桌機首輪有 531 px 的載入時序差，重跑兩次皆 0）；逐元素 computed style 僅剩等效表示差異（漸層顯式 stop 位置、透明 ring 層） |

未比對：已登入會員頁、管理後台、hover／focus 等互動狀態。GitHub Actions 在 Node 22 上的結果以 PR 的 CI 執行為準。

## 2026-10-16 基本運費統一為 NT$146（分支 `claude/shipping-fee-146`）

參照 LUCISSI 網站（`LUCISSI_website/config/brands/lucissi.manifest.json`：黑貓宅急便常溫宅配 `standardFee` 146，2026-10-11 驗證）。本店 Shopify 結帳本來就收 $146，網站卻沿用舊初始值 80，購物車顯示的運費比結帳低。

- 程式碼：`src/domain/shipping.ts` 的 `DEFAULT_SHIPPING_FEE` 改為 146；後台 `SiteSettings` 預設值改用此常數。
- 資料庫：migration `supabase/migrations/20261016020514_unify_default_shipping_fee.sql`，2026-10-16 已以 MCP `apply_migration` 套用到正式 Supabase `tmqzkagkrzhioftvwbqo`（版本 `20261016020514`）；套用前回讀 80，套用後回讀 146。
- 正式 API：`https://lucissicare.com/api/shopify/discounts` 回讀 `siteSettings` 為 `{freeShippingThreshold: 1499, defaultShippingFee: 146}`。
- 免運門檻維持本店決定的 NT$1,499（LUCISSI 為 1,500，未跟著改）。
- Shopify 運費規則未變動（原本即 $146）。

## 2026-10-16 免運門檻統一為 NT$1,499（分支 `claude/guest-checkout-free-ship`，PR #35）

營運決定全站免運門檻為 NT$1,499、客服先只用 Email、訪客結帳開放（實作待發票設計）。

### 程式碼設定

- 新增 `src/domain/shipping.ts`：`DEFAULT_FREE_SHIPPING_THRESHOLD = 1499`、`DEFAULT_SHIPPING_FEE = 80`；`CartSidebar`、`src/lib/promotions.ts`（FREESHIP 後備改名「滿額免運」）、`api/shopify/discounts.ts`、後台 `SiteSettings` 共用此常數。
- 新增 migration `supabase/migrations/20261015225032_unify_free_shipping_threshold.sql`：把 `site_settings.free_shipping_threshold` 由舊初始值 1500 改為 1499，並把 `promotions` 的 FREESHIP 標題由「初夏免運專案」改為「滿額免運」。API 優先採用資料庫值，所以只改程式碼預設值不會改變顧客看到的門檻。

### 正式服務狀態（2026-10-16 查詢）

| 項目 | 狀態 |
| --- | --- |
| Supabase `tmqzkagkrzhioftvwbqo` 的 `free_shipping_threshold` | 1499（10/15 已由後台設定；套用本 migration 後回讀仍為 1499） |
| Supabase FREESHIP 促銷 | 2026-10-16 已以 MCP `apply_migration` 套用本 migration（正式資料庫 migration 版本 `20261015225032`，檔名同步）；回讀標題「滿額免運」、min_spend 1499 |
| Shopify 運費規則 | 已顯示「滿 $1499.00 免費」；運費 $146，2026-10-16 已將網站 `default_shipping_fee` 統一為 146（見下節） |

### 本次驗證

| 檢查 | 結果 |
| --- | --- |
| `npm test -- --run` | 367 測試全部通過（含新增 `src/domain/shipping.test.ts`） |
| `npm run verify:supabase` | 靜態基線通過（未對資料庫執行 migration） |
| `node scripts/verify-public-content.mjs` | 通過 |

### 同日 Shopify 後台修改（非程式碼）

- SAENGAK 凝膠、慕斯、濕巾、噴霧四件商品的副標、重點、規格成分、使用方式、圖文卡與說明，已依 NAS 原廠文件改寫並以 Storefront API 逐欄回讀一致；移除專利、純素、Dermatest 最高等級等無文件宣稱，慕斯 pH 改為 5.5、無香料。
- 20 件商品的「春季特別企劃」活動標籤已清除；涼感冰絲無痕內褲（7811043393603）副標改為中腰。
- 仍待處理：16 件內褲文案仍含「抗菌／權威機構／低敏」；舊版凝膠商品 7811130785859 仍寫「專利／低敏」。

## 2026-10-15 UX 審視修正（分支 `claude/website-design-ux-review-4438d6`）

提交 `f8013f4`，PR #30；2026-10-16 合併含 CI 修復的 `main`（`261a4d3`）後重新驗證。審視結果與進度畫板：https://claude.ai/artifact/FHj7kF1B3SL7VJEPceY2Eh （私人連結）。

### 程式碼變更

- 顧客可見的「確認中」文案、IG 假貼文分頁移除；客服頁、隱私、AdChoices、退換貨改以 `Company@lucissi.com` 說明（`src/content/site.ts` 的 `supportContact`）。退換貨「以 Email 受理」的流程描述待營運確認。
- 停用預設賣點、假促銷、★4.9、全標 NEW、預設尺寸表／版型值與 mock 商品後備；`ShopifyDescriptionViewer` 的成分、產地、檢驗、授權只呈現 Shopify 資料，缺資料的區塊隱藏。
- 有貨優先排序、商品頁預設有貨規格、尺寸／顏色篩選改用規格選項、搜尋標籤錯誤修正（`src/domain/algorithms.ts` 新增 `isProductSoldOut`、`sortAvailableFirst`、`pickInitialVariant`、`matchesVariantOption`）。
- `/order-status` 改為訂單查詢頁；`/product-preview` 只在開發環境載入。
- 手機商品頁固定購買列、規格樣式分開、購物車發票收合、清空需確認、搜尋頁窄版橫幅、首頁重複精選區移除、每頁分頁標題（`src/lib/pageTitle.ts`）。
- `scripts/verify-public-content.mjs` 加入「確認中」、假促銷、Dermatest／韓國授權等回歸字串。

### 本次驗證（合併後）

| 檢查 | 結果 |
| --- | --- |
| `npm test -- --run`（合併 CI 修復後） | 41 檔案、365 測試全部通過 |
| `npx tsc --noEmit -p tsconfig.app.json` | 27 個既有錯誤，與修改前基準相同，未新增 |
| `npm run build` | 通過 |
| `node scripts/verify-public-content.mjs` | 通過，157 個檔案 |
| 本機預覽（Vite dev，真實 Shopify Storefront 資料） | 桌機與 375px 手機檢查列表排序、預設規格、篩選、搜尋標籤、訂單查詢、購物車、手機購買列、分頁標題；`/api/*` 需 `vercel dev`，Vite 下回傳 500 屬環境限制 |

### 待處理（非程式碼）

- Shopify 商品文案需依原廠文件修正：凝膠與慕斯成分不符原廠成分表、慕斯 pH（原廠 5.5）、「專利」無文件、純素證書已於 2026-03-19 到期、內褲「低敏檢測／抗菌／拉伸測試」無檢測報告、15 件商品仍顯示「春季特別企劃」。
- ~~待決策：訪客結帳、全站唯一免運門檻、客服~~：2026-10-16 已決定（見最上方 PR #35 段落）；退換貨流程細節仍待營運確認。

## CI 修復（2026-10-15，分支 `claude/fix-ci-validate`）

GitHub Actions「Validate repository」自 2026-09-09 起在 `main` 與各 dependabot 分支皆失敗，本分支修復三個原因：

1. **`npm ci` 在 Node 22／npm 10 失敗**（`Missing: @tootallnate/once@2.0.0, smol-toml@1.5.2, undici@5.29.0, @fastify/busboy@2.1.1 from lock file`）。npm 10 無法正確套用部分以版本為鍵的 overrides。改為：`@tootallnate/once`、`smol-toml` 使用名稱鍵（各自只有 Vercel CLI 相關的消費者）；`undici` 改為巢狀於 `vercel` 之下，並對 `@vercel/sandbox` 保留 `^7.27.1`，避免把它降回 6.x。其餘仍可被 npm 10 接受的版本鍵 overrides 維持不變。已確認 lock 內仍是修補版本。
2. **`tests/invoice-guangmao-api.test.ts` 7 個失敗**：測試 `beforeEach` 補上僅供測試的假 `AmegoSellerTaxId`／`AmegoAppKey`／`AmegoIssuerNote`。`api/invoice/guangmao.ts` 的 Fail-Closed 憑證防護未修改，SEC-6 測試仍逐一刪除憑證並驗證回 500。未加入任何真實憑證。
3. **`npm audit`**：在不升級主版本的前提下修補——vitest 4.1.10→4.1.12、sharp 0.35.5、undici 6.29.1／7.30.1、smol-toml 1.9.1、js-yaml 4.3.2、brace-expansion、fast-uri、source-map-js。結果由 39 項降為 25 項（2 moderate、23 high），**正式（production）依賴為 0 項**。剩餘全部屬開發工具：
   - `braces`（GHSA-vfj7-8cjw-p6xm）目前沒有修補版本，經由 Tailwind CSS 3（chokidar、micromatch、fast-glob）及 Vercel CLI（`@vercel/*` → ts-morph → fast-glob）引入；
   - `postcss-selector-parser` <7.1.6，Tailwind CSS 3／postcss-nested 6 固定使用 6.x。
   修復需要 Tailwind CSS 4 遷移與 Vercel CLI 主版本更新，未執行 `npm audit fix --force`。
   因此 CI 稽核改為兩段：`npm audit --omit=dev --audit-level=moderate`（正式依賴）與 `npm audit --audit-level=critical`（全部依賴）。這是 CI 閘門的放寬，應在 Tailwind／Vercel CLI 升級後恢復完整 moderate 稽核。

### 本次本機驗證

Node.js v26.3.1、npm 11.16.0；另以 `npx npm@10.9.4` 模擬 CI 的 npm 10。

| 檢查 | 結果 |
| --- | --- |
| `npm ci`（npm 11）與乾淨目錄 `npm@10.9.4 ci --ignore-scripts`、`npm ls --all` | 通過 |
| `npm run typecheck` | 通過 |
| `npm test -- --run`（合併 PR #30／#31 後） | 41 個檔案、365 個測試全部通過 |
| `npm run build` | 通過；仍有主 chunk 超過 500 kB 的警告 |
| `npm run verify:content` | 通過，檢查 157 個檔案 |
| `npm run verify:supabase` | 靜態基線通過 |
| `npm audit --omit=dev --audit-level=moderate` | 0 項 |
| `npm audit --audit-level=critical` | 通過（25 項 moderate／high 皆為開發依賴，無 critical） |

GitHub Actions 在 Node 22 上的結果以 PR 的 CI 執行為準。

## 先前同步紀錄（2026-10-15）

### 同步內容

- 將原本未提交的本機網站改版、圖片與製圖工作紀錄保存為 `d485e99`。
- 合併遠端 `main` 的 5 個更新提交，最新基準為 `dc54236`，整合提交為 `c93b89e`；保留新版品牌、精選商品、超值組合與網域／回呼設定。
- 整合後應用程式、API 與測試內容和 `dc54236` 一致；沒有為此次備份改寫業務邏輯。
- 新增 README、AGENTS、項目記憶與本文件；素材提示詞、來源紀錄和製圖腳本一併保存。
- 修正 `.gitignore`，讓專案文件與 creative 資料可持續追蹤；`.env.local`、依賴、建置輸出、服務工作階段及本機診斷仍排除。
- 本次不包含正式資料庫、Shopify 後台資料或完整對話歷史的匯出；Git push 的最終結果以遠端提交與交接回覆為準。

### 當時驗證

本機 Node.js v24.14.0、npm 11.9.0；使用既有安裝依賴執行。CI 使用 Node.js 22，本次未另外重裝依賴。

| 檢查 | 結果 |
| --- | --- |
| `npm run typecheck` | 指令通過；現有 script 是根目錄 `tsc --noEmit`，根 tsconfig 使用空 files 與 project references，不等同另外逐個 referenced project 執行完整型別檢查 |
| `npm test -- --run` | 40 個檔案：39 通過、1 失敗；356 個測試：349 通過、7 失敗 |
| `npm run build` | 通過；965 modules，主 chunk 約 510.15 kB，有超過 500 kB 的警告 |
| `npm run verify:content` | 通過，檢查 158 個檔案 |
| `npm run verify:supabase` | 靜態基線通過；不代表實際資料庫測試已執行 |
| `npm audit --audit-level=moderate` | 未通過：37 項（5 moderate、32 high） |
| 候選檔案金鑰檢查 | 未發現本機環境金鑰值或所檢查的常見 credential pattern；不是完整安全稽核 |
| `git diff --check` | 通過 |

## 已知待處理

1. ~~`tests/invoice-guangmao-api.test.ts` 的 7 個案例失敗~~：已於 CI 修復分支補上假憑證 fixture。
2. ~~依賴稽核剩餘 25 項開發依賴問題~~：已由 Tailwind CSS 4 遷移與移除 Vercel CLI devDependency 解決，CI 恢復完整 `npm audit --audit-level=moderate`。
3. 現有 typecheck script 應評估是否完整檢查 referenced projects。
4. 主 bundle 大於 500 kB；後續可評估拆分，不影響本次成功建置。
5. ~~`src/content/site.ts` 客服待確認文案~~：已於 UX 修正改為 Email 管道；電話與官方 LINE 仍待營運決定。

## 尚未驗證

本次沒有執行資料庫整合測試、真實付款／發票、瀏覽器完整回歸、正式 DNS／OAuth／webhook 或部署健康檢查；也未確認推送後平台自動部署的結果。歷史素材文件中的測試紀錄屬當時結果。
