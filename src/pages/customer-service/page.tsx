import { Link } from 'react-router-dom';
import Footer from '../../components/feature/Footer';
import Header from '../../components/feature/Header';
import { siteContent } from '../../content/site';
import { CUSTOMER_SERVICE_INTRO, CUSTOMER_SERVICE_SELF_HELP } from '../../content/customerService';

export default function CustomerService() {
  return (
    <div className="min-h-screen bg-ivory" style={{ fontFamily: 'Noto Sans TC, sans-serif' }}>
      <Header />

      <div className="bg-brand pb-20 pt-32 text-white">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <h1 className="mb-5 text-4xl font-bold sm:text-5xl">客服中心</h1>
          <p className="mx-auto max-w-2xl text-base text-blush sm:text-lg">
            {CUSTOMER_SERVICE_INTRO}
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 pb-20">
        <section className="relative -mt-10 rounded-2xl border border-gray-200 bg-white p-6 shadow-lg sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blush">
              <i className="ri-mail-line text-2xl text-brand" aria-hidden="true" />
            </div>
            <div>
              <h2 className="mb-2 text-xl font-bold text-gray-900">客服信箱</h2>
              <p className="mb-3 text-gray-700">
                <a href={`mailto:${siteContent.companyEmail}`} className="font-semibold text-brand hover:underline">{siteContent.companyEmail}</a>
              </p>
              <p className="mb-2 text-gray-700">{siteContent.supportContact}</p>
              <p className="text-sm leading-6 text-gray-600">{siteContent.supportSafetyNotice}</p>
            </div>
          </div>
        </section>

        <section className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <i className="ri-building-line mb-4 block text-3xl text-brand" />
            <h2 className="mb-4 text-xl font-bold text-gray-900">營運公司</h2>
            <dl className="space-y-3 text-sm text-gray-700">
              <div>
                <dt className="font-semibold text-gray-900">公司名稱</dt>
                <dd>{siteContent.legalName}</dd>
              </div>
              <div>
                <dt className="font-semibold text-gray-900">統一編號</dt>
                <dd>{siteContent.taxId}</dd>
              </div>
              <div>
                <dt className="font-semibold text-gray-900">電子郵件</dt>
                <dd><a href={`mailto:${siteContent.companyEmail}`} className="text-brand hover:underline">{siteContent.companyEmail}</a></dd>
              </div>
              <div>
                <dt className="font-semibold text-gray-900">登記地址</dt>
                <dd>{siteContent.registeredAddress}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <i className="ri-question-answer-line mb-4 block text-3xl text-brand" />
            <h2 className="mb-4 text-xl font-bold text-gray-900">自助查詢</h2>
            <p className="mb-5 text-sm leading-6 text-gray-600">
              {CUSTOMER_SERVICE_SELF_HELP}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/faq" className="rounded-md bg-brand px-5 py-3 text-sm font-medium text-white hover:bg-brand">
                查看常見問題
              </Link>
              <Link to="/return-policy" className="rounded-md border border-brand px-5 py-3 text-sm font-medium text-brand hover:bg-blush">
                查看退換貨說明
              </Link>
            </div>
          </div>
        </section>

        <p className="mt-8 text-center text-xs text-gray-500">
          最後更新：{siteContent.contentReviewedAt}
        </p>
      </main>

      <Footer />
    </div>
  );
}
