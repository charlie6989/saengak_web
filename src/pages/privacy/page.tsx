import { Link } from 'react-router-dom';
import Header from '../../components/feature/Header';
import Footer from '../../components/feature/Footer';
import { siteContent } from '../../content/site';

const dataUses = [
  ['帳號與會員資料', '電子郵件、姓名及您主動填寫的會員資料，用於登入、帳號安全與會員功能。'],
  ['購物與訂單資料', '購物車、商品、收件與訂單狀態，依結帳畫面所示方式處理。'],
  ['訪客結帳資料', '以訪客身分結帳時填寫的 Email，用於訂單確認、電子發票通知、客服查詢訂單，以及您日後以同一 Email 註冊並完成驗證時，將訂單併入會員帳號。'],
  ['網站運作資料', '瀏覽器可能儲存購物車或登入狀態；主機與服務供應商也可能留下必要的安全與錯誤紀錄。'],
  ['瀏覽統計資料', '網站使用 Google Analytics 與 Vercel Web Analytics 統計瀏覽情形，例如瀏覽的頁面、停留時間、來源網站、裝置與瀏覽器類型、概略地區；另以 Vercel Speed Insights 記錄網頁載入速度等效能數據，並以 PostHog 記錄瀏覽、點擊與畫面操作過程（畫面錄影）以改善網站。Google Analytics 與 PostHog 另會記錄購物步驟（瀏覽商品、加入購物車、前往結帳）與註冊、登入，內容只有商品、規格、價格、數量與登入方式（Email、Google 或 Facebook）。站內搜尋的關鍵字會隨搜尋結果頁的標題與搜尋紀錄傳送給 Google Analytics 與 PostHog，用於了解顧客在找哪些商品；請勿在搜尋欄輸入個人資料。畫面錄影會遮蔽所有輸入欄位內容，登入、註冊、會員、訂單查詢等顯示或填寫個人資料的頁面不錄影。Google Analytics 與 PostHog 會在瀏覽器設定 Cookie 或本機儲存（例如 _ga、ph_ 開頭的項目）；Vercel Web Analytics 與 Speed Insights 不使用 Cookie。這些服務都不會取得您填寫的姓名、Email 或付款資料，傳送的網址（含來源網址與畫面錄影中的網址）會去除查詢參數（商品分類、行銷活動來源參數，以及 Google Analytics 使用的 Google 廣告點擊參數除外）。您可以在瀏覽器封鎖或刪除 Cookie，或安裝 Google 提供的「Google Analytics 停用瀏覽器外掛程式」拒絕 Google Analytics 統計。'],
];

// OWNER-REVIEW：店主已於 2026-11-07 核准現行文字；2026-11-19 店主決定加 GA4，新增「瀏覽統計資料」與服務供應商 Google Analytics；2026-11-28 店主要求安裝 Vercel Web Analytics 與 Speed Insights，「瀏覽統計資料」與服務供應商一併列入；同日店主要求比照 LUCISSI 母站安裝 PostHog（含遮蔽輸入的畫面錄影），一併列入；2026-11-29 補充畫面錄影中的網址同樣去除查詢參數、行銷活動來源參數（utm_）保留；同日補充來源網址也去除查詢參數、GA4 保留 Google 廣告點擊參數（gclid、gbraid、wbraid）；同日店主決定保留站內搜尋關鍵字分析（GA4 站內搜尋事件與搜尋頁標題），並在政策中說明；2026-12-01 店主同意加入購物步驟與註冊登入事件（GA4、PostHog），補充說明事件內容，此句待店主確認；2026-11-09 店主決定訪客 Email 不設保存期限（長期保存，仍可依請求刪除，法定交易與發票紀錄除外）、無載具個人發票開立後寄到顧客 Email、客服以 Email 查詢訪客訂單。其餘保存期間比照 LUCISSI，未列固定年限；政策文字仍待律師審閱。
export default function Privacy() {
  return (
    <div className="min-h-screen bg-stone-50 text-gray-800">
      <Header />
      <main className="mx-auto max-w-4xl px-5 pb-20 pt-36">
        <p className="mb-3 text-sm font-medium tracking-wide text-brand">最後更新：{siteContent.privacyUpdatedAt}</p>
        <h1 className="mb-10 text-4xl font-bold text-gray-950">隱私權政策</h1>
        <section className="space-y-4 rounded-2xl bg-white p-7 shadow-xs">
          <h2 className="text-2xl font-semibold">資料控管者</h2>
          <dl className="grid gap-3 text-sm sm:grid-cols-[9rem_1fr]">
            <dt className="text-gray-500">品牌</dt><dd>{siteContent.brandName}</dd>
            <dt className="text-gray-500">營運公司</dt><dd>{siteContent.legalName}</dd>
            <dt className="text-gray-500">統一編號</dt><dd>{siteContent.taxId}</dd>
            <dt className="text-gray-500">登記地址</dt><dd>{siteContent.registeredAddress}</dd>
          </dl>
        </section>

        <section className="mt-8 space-y-5 rounded-2xl bg-white p-7 shadow-xs">
          <h2 className="text-2xl font-semibold">可能處理的資料</h2>
          {dataUses.map(([title, description]) => (
            <div key={title} className="border-l-4 border-brand pl-4">
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-gray-600">{description}</p>
            </div>
          ))}
        </section>

        <section className="mt-8 space-y-4 rounded-2xl bg-white p-7 shadow-xs">
          <h2 className="text-2xl font-semibold">服務供應商與資料安全</h2>
          <p className="leading-7">網站使用或可能使用 Vercel（網站託管）、Supabase（會員、訂單與受限發票處理資料）、Shopify（商品、購物車與結帳）、TapPay（付款）、ShipAny 與其承運商（宅配、收件與追蹤）、SiteGiant（訂單出貨管理）、綠界科技與其合作超商（超商取貨運單、到店與取件通知），Amego 光貿（電子發票、統編、載具、捐贈與通知），以及 Google Analytics、Vercel Web Analytics、Speed Insights 與 PostHog（瀏覽統計、網頁效能與畫面錄影）。各服務只依完成交易、配送、法定發票及安全維運所需範圍處理資料。</p>
          <p className="leading-7">ShipAny、SiteGiant、綠界科技及承運商可能處理收件人姓名、電話、地址或取貨門市；Amego 可能處理買受人名稱、統一編號、通知 Email、載具或捐贈碼；個人發票未指定手機條碼或捐贈時，會開立至光貿會員載具，並將發票通知寄到您的 Email。發票暫存資料位於瀏覽器不可直接讀寫的後端，完成開立或作廢後會清除工作佇列中的敏感請求內容；依法必須保存的訂單與發票紀錄則依適用法令辦理。</p>
          <p className="leading-7">會員與訂單資料已設定帳號隔離規則；但任何網路服務都無法保證絕對安全，請勿在非官方管道提供密碼、卡號或驗證碼。</p>
        </section>

        <section className="mt-8 space-y-4 rounded-2xl bg-white p-7 shadow-xs">
          <h2 className="text-2xl font-semibold">與 LUCISSI 的會員資格互認</h2>
          <p className="leading-7">LUCISSI CARE 與 LUCISSI 官網（lucissi.com）同屬{siteContent.legalName}（統一編號 {siteContent.taxId}）。為了提供兩站會員的首單禮遇，當您在其中一站申請領取時，該站會以您已驗證的 Email 向另一站確認「是否為已驗證 Email 的會員」，只取得是或否的結果，不交換姓名、地址、電話或訂單資料。</p>
          <p className="leading-7">這項確認只在您主動領取禮遇時進行，不會用於寄送行銷訊息；若日後要用於行銷，會另外徵求您的同意。</p>
        </section>

        <section className="mt-8 space-y-4 rounded-2xl bg-white p-7 shadow-xs">
          <h2 className="text-2xl font-semibold">資料保存期間</h2>
          <p className="leading-7">資料保存期間依帳號使用、交易履行、客服處理、使用者請求及適用法令而定。</p>
          <p className="leading-7">訪客結帳時填寫的 Email 會與訂單紀錄一併長期保存，不設自動刪除期限，以便日後查詢訂單、提供客服及寄送發票相關通知。您可依下方方式請求刪除；依法必須保存的交易與發票紀錄除外。</p>
        </section>

        <section className="mt-8 space-y-4 rounded-2xl bg-white p-7 shadow-xs">
          <h2 className="text-2xl font-semibold">查詢、更正與刪除</h2>
          <p className="leading-7">您可依適用法令請求查詢、閱覽、更正、停止利用或刪除個人資料。請來信 {siteContent.companyEmail} 提出申請；{siteContent.supportSafetyNotice}</p>
          <Link to="/customer-service" className="inline-flex rounded-md bg-brand px-5 py-3 text-sm font-medium text-white hover:bg-brand">前往客服中心</Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
