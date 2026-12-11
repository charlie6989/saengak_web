import { editorialImage, editorialImageAlt } from '../../content/editorialImages';
import { displayArticleTags } from '../../domain/storefrontCopy';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../components/feature/Header';
import Footer from '../../components/feature/Footer';
import HeroSection from './components/HeroSection';
import FreeShippingBanner from './components/FreeShippingBanner';
import ProductSection from './components/ProductSection';
import SolutionSection from './components/SolutionSection';
import PillarSection from './components/PillarSection';
import FromLucissiSection from './components/FromLucissiSection';
import { TALK_FALLBACK_ARTICLES } from '../../content/talkFallbackArticles';
import { getShopifyArticles } from '../../lib/shopify';

const fallbackArticles = TALK_FALLBACK_ARTICLES;

export default function Home() {
  const [articles, setArticles] = useState<any[]>([]);

  useEffect(() => {
    const fetchArticles = async () => {
      try {
        const items = await getShopifyArticles(3);
        if (items && items.length > 0) {
          setArticles(items.map((a) => ({
            id: a.id,
            handle: a.handle,
            title: a.title,
            excerpt: a.excerpt || '',
            contentHtml: a.contentHtml || '',
            tags: displayArticleTags(a.tags),
            publishedAt: a.publishedAt,
            image: { url: editorialImage(a.handle, a.image?.url), altText: editorialImageAlt(a.handle, a.image?.altText, a.title) },
          })));
        } else {
          setArticles(fallbackArticles);
        }
      } catch {
        setArticles(fallbackArticles);
      }
    };

    fetchArticles();
  }, []);

  return (
    <div className="min-h-screen bg-ivory" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
      <Header />

      <main className="pt-24">
        <HeroSection />

        <ProductSection
          title="本季精選"
          subtitle="從私密保養到舒適內搭，先從這些開始。"
        />

        <FreeShippingBanner />

        <PillarSection />

        <SolutionSection />

        {/* LUCISSI Talk｜私密對話 區塊：精簡為 Calm Care 專欄精選 3 欄，移除重複大圖與舊式圓角陰影 */}
        <section aria-labelledby="home-talk-title" className="bg-white py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="mb-2 text-xs font-medium tracking-[0.18em] text-brand">LUCISSI TALK · EDITORIAL</p>
                <h2 id="home-talk-title" className="text-3xl font-semibold text-brand md:text-4xl">
                  LUCISSI Talk｜私密對話
                </h2>
                <p className="mt-2 max-w-2xl text-base leading-relaxed text-gray-500">
                  整理女性健康、私密護理與貼身材質的日常指南，從生活習慣到選購重點一次讀懂。
                </p>
              </div>
              <Link
                to="/community"
                className="inline-flex min-h-11 items-center gap-2 self-start whitespace-nowrap border-b border-brand pb-1 text-sm font-medium text-brand transition-colors hover:text-brand-hover sm:self-auto"
              >
                探索全部文章
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {articles.length === 0 ? (
                <div className="col-span-full py-10 text-center">
                  <div className="inline-block h-8 w-8 animate-spin rounded-full border-b-2 border-brand"></div>
                </div>
              ) : articles.map((article: any) => (
                <Link
                  key={article.id}
                  to={`/blog/${article.handle || article.id}`}
                  className="group flex h-full flex-col overflow-hidden rounded-xs border border-border bg-ivory transition-colors hover:border-brand/40"
                >
                  <div className="aspect-4/3 overflow-hidden bg-blush">
                    <img
                      src={article.image?.url || '/images/lucissi-v5/thumb-standards.webp'}
                      alt={article.image?.altText || article.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="rounded-xs bg-brand px-2.5 py-0.5 text-xs font-medium text-white">
                        {article.tags && article.tags.length > 0 ? article.tags[0] : '專欄文章'}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(article.publishedAt).toLocaleDateString('zh-TW')}
                      </span>
                    </div>
                    <h3 className="mb-2 line-clamp-2 text-base font-semibold leading-snug text-charcoal transition-colors group-hover:text-brand md:text-lg">
                      {article.title}
                    </h3>
                    <p className="line-clamp-2 flex-1 text-sm leading-relaxed text-gray-600">
                      {article.excerpt || article.contentHtml?.replace(/<[^>]*>?/gm, '').substring(0, 100) + '...'}
                    </p>
                    <span className="mt-4 inline-flex items-center text-sm font-medium text-brand group-hover:underline">
                      閱讀全文<span aria-hidden="true" className="ml-1.5">→</span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <FromLucissiSection />
      </main>

      <Footer />
    </div>
  );
}
