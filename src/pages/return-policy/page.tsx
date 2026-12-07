import { Link } from 'react-router-dom';
import Header from '../../components/feature/Header';
import Footer from '../../components/feature/Footer';
import { siteContent } from '../../content/site';
import { RETURN_POLICY_NOTICE, RETURN_POLICY_SECTIONS } from '../../content/returnPolicy';

const sectionClass = 'rounded-2xl bg-white p-7 shadow-xs';

export default function ReturnPolicyPage() {
  return (
    <div className="min-h-screen bg-stone-50 text-gray-800">
      <Header />
      <main className="mx-auto max-w-4xl px-5 pb-20 pt-36">
        <p className="mb-3 text-sm font-medium tracking-wide text-brand">最後更新：{siteContent.contentReviewedAt}</p>
        <h1 className="mb-5 text-4xl font-bold text-gray-950">退換貨說明</h1>
        <div className="mb-10 rounded-xl border border-gray-200 bg-white p-5 text-gray-800">
          <p className="font-semibold">{RETURN_POLICY_NOTICE.title}</p>
          <p className="mt-2 text-sm leading-6">{RETURN_POLICY_NOTICE.body}</p>
        </div>

        <div className="space-y-7">
          {RETURN_POLICY_SECTIONS.map((section) => (
            <section key={section.heading} className={sectionClass}>
              <h2 className="text-2xl font-semibold">{section.heading}</h2>
              {section.paragraphs.map((text, index) => (
                <p key={text} className={`${index === 0 ? 'mt-4' : 'mt-3'} leading-7`}>{text}</p>
              ))}
              {section.steps ? (
                <ol className="mt-4 list-decimal space-y-2 pl-6 leading-7">
                  {section.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              ) : null}
              {section.after?.map((text) => <p key={text} className="mt-4 leading-7">{text}</p>)}
              {section.steps ? (
                <Link to="/customer-service" className="mt-5 inline-flex rounded-md bg-brand px-5 py-3 text-sm font-medium text-white hover:bg-brand">前往客服中心</Link>
              ) : null}
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
