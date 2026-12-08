import EditorialHero from '../../components/feature/EditorialHero';
import { editorialImage, editorialImageAlt } from '../../content/editorialImages';
import { displayArticleTags } from '../../domain/storefrontCopy';
import { useState, useEffect, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import Header from '../../components/feature/Header';
import Footer from '../../components/feature/Footer';
import { formatTwd, estimateReadingMinutes, sortAvailableFirst } from '../../domain/algorithms';
import { NOINDEX_ROBOTS } from '../../lib/seo';
import { replaceStructuredData, setPageMeta } from '../../lib/documentMeta';
import { lookupPageState, servedDocumentFor } from '../../lib/servedDocument';
import { articleBreadcrumbs, articleMeta, breadcrumbJsonLd, buildArticleJsonLd } from '../../lib/structuredData';
import { getShopifyArticles, lookupShopifyArticleByHandle, getShopifyProducts, type ShopifyArticle, type ShopifyProduct } from '../../lib/shopify';
import { compareAtPriceLabel } from '../../domain/solutionSection';
import { selectArticleRecommendedProducts } from '../../domain/articleRecommendations';
import { shopifyImageUrl } from '../../lib/shopifyImage';
import { LUCISSI_MEMBER_PERK_ENABLED } from '../../lib/memberPerk';

interface TocItem {
  id: string;
  text: string;
  level: number;
}

export default function BlogArticle() {
  const { handle } = useParams<{ handle?: string }>();
  const navigate = useNavigate();
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [article, setArticle] = useState<ShopifyArticle | null>(null);
  // 標題、說明、canonical 與 BlogPosting：與伺服器產生的 head 相同（src/lib/structuredData.ts）
  useEffect(() => {
    if (!article?.title || !article.handle) return;
    const meta = articleMeta(article);
    setPageMeta({ title: meta.title, description: meta.description || undefined, canonicalUrl: meta.canonicalUrl });
    return replaceStructuredData([buildArticleJsonLd(article), breadcrumbJsonLd(articleBreadcrumbs(article))]);
  }, [article]);
  const [relatedArticles, setRelatedArticles] = useState<ShopifyArticle[]>([]);
  const [loading, setLoading] = useState(true);
  // Shopify 暫時讀不到，或伺服器已確認有這篇文章但瀏覽器讀到的資料還沒有它
  const [lookupUnavailable, setLookupUnavailable] = useState(false);
  // 站內換頁到確定不存在的文章時才由瀏覽器設 noindex；第一份 HTML 的 robots 由伺服器決定（找不到時回 404），
  // 不因瀏覽器端較舊或失敗的查詢改成 noindex（規則見 src/lib/servedDocument.ts）。
  const [noindexMissing, setNoindexMissing] = useState(false);
  useEffect(() => {
    if (!loading && !article && noindexMissing) setPageMeta({ robots: NOINDEX_ROBOTS });
  }, [loading, article, noindexMissing]);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeTocId, setActiveTocId] = useState<string>('');
  const [readingProgress, setReadingProgress] = useState(0);
  const [isMobileTocOpen, setIsMobileTocOpen] = useState(false);

  const activeHandle = handle || 'daily-feminine-care-guide';

  useEffect(() => {
    window.scrollTo(0, 0);
    let isMounted = true;

    async function loadArticleData() {
      setLoading(true);
      setLookupUnavailable(false);
      setNoindexMissing(false);
      try {
        const result = await lookupShopifyArticleByHandle(activeHandle);
        if (isMounted) {
          const state = lookupPageState(result.status, servedDocumentFor(window.location.pathname));
          setArticle(result.status === 'found' ? result.article : null);
          setLookupUnavailable(state.view === 'unavailable');
          setNoindexMissing(state.noindex);
        }

        const allArticles = await getShopifyArticles(6);
        if (isMounted) {
          const others = allArticles.filter(
            (a) => a.handle !== activeHandle && a.id !== activeHandle
          );
          setRelatedArticles(others.slice(0, 3));
        }
      } catch (err) {
        console.error('Error fetching blog article:', err);
        if (isMounted) setLookupUnavailable(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadArticleData();

    return () => {
      isMounted = false;
    };
  }, [activeHandle, reloadKey]);

  // 監聽閱讀滾動進度與當前可見標題 (ScrollSpy)
  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (totalScroll > 0) {
        const currentProgress = (window.scrollY / totalScroll) * 100;
        setReadingProgress(Math.min(100, Math.max(0, currentProgress)));
      }

      // 偵測當前標題位置
      const headings = document.querySelectorAll('.article-content h2, .article-content h3');
      let currentActive = '';
      headings.forEach((h) => {
        const rect = h.getBoundingClientRect();
        if (rect.top <= 160) {
          currentActive = h.id;
        }
      });
      if (currentActive) {
        setActiveTocId(currentActive);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [article]);

  // 解析文章 HTML 並自動注入 ID 以便目錄跳轉
  const { processedHtml, toc } = useMemo(() => {
    const rawHtml = article?.contentHtml || article?.excerpt || '';
    if (!rawHtml || typeof window === 'undefined') {
      return { processedHtml: rawHtml, toc: [] };
    }

    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(rawHtml, 'text/html');
      const headings = doc.querySelectorAll('h2, h3');
      const tocList: TocItem[] = [];

      // 表格包一層可左右捲動的容器：手機寬度放不下時不擠成一團
      doc.querySelectorAll('table').forEach((table) => {
        if (table.parentElement?.classList.contains('article-table-wrap')) return;
        const wrap = doc.createElement('div');
        wrap.className = 'article-table-wrap';
        table.replaceWith(wrap);
        wrap.appendChild(table);
      });

      headings.forEach((heading, idx) => {
        const text = heading.textContent?.trim() || '';
        const safeId = `section-${idx + 1}-${text.slice(0, 15).replace(/[\s\W]+/g, '-')}`;
        heading.setAttribute('id', safeId);
        tocList.push({
          id: safeId,
          text,
          level: heading.tagName === 'H2' ? 2 : 3,
        });
      });

      return {
        processedHtml: doc.body.innerHTML,
        toc: tocList,
      };
    } catch {
      return { processedHtml: rawHtml, toc: [] };
    }
  }, [article]);

  // 推薦商品改用精簡查詢抓完整商品池，再依文章主題精準配對（有貨優先）；讀取失敗時區塊不顯示
  const [catalogProducts, setCatalogProducts] = useState<ShopifyProduct[]>([]);
  useEffect(() => {
    let cancelled = false;
    getShopifyProducts({ first: 50, fields: 'list' })
      .then((items) => {
        if (!cancelled) setCatalogProducts(sortAvailableFirst(items || []));
      })
      .catch(() => {
        if (!cancelled) setCatalogProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const recommendationPlan = useMemo(
    () => selectArticleRecommendedProducts(article, catalogProducts, 3),
    [article, catalogProducts],
  );
  const recommendedProducts = recommendationPlan.products;

  const handleShare = (platform: string) => {
    const url = window.location.href;
    const title = article?.title || 'LUCISSI CARE 專欄文章';

    switch (platform) {
      case 'facebook':
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`);
        break;
      case 'twitter':
        window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`);
        break;
      case 'line':
        window.open(`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}`);
        break;
      case 'copy':
        navigator.clipboard.writeText(url);
        alert('連結已複製到剪貼簿');
        break;
    }
    setShowShareMenu(false);
  };

  const handleTocClick = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveTocId(id);
    }
  };

  if (loading) {
    return (
      <div className="flow-root min-h-screen bg-ivory" style={{ fontFamily: 'Noto Sans TC, sans-serif' }}>
        <Header />
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="inline-block animate-spin h-10 w-10 border-4 border-brand border-t-transparent rounded-full mb-4"></div>
          <p className="text-gray-600 font-medium">專欄文章載入中...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!article && lookupUnavailable) {
    return (
      <div className="flow-root min-h-screen bg-ivory" style={{ fontFamily: 'Noto Sans TC, sans-serif' }}>
        <Header />
        <div className="max-w-4xl mx-auto px-6 py-24 text-center">
          <i className="ri-wifi-off-line text-6xl text-gray-300 mb-4 inline-block"></i>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">文章暫時無法載入</h2>
          <p className="text-gray-600 mb-8">連線可能不穩定，請稍後再試一次。</p>
          <div className="flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-block px-8 py-3 bg-brand text-white rounded-lg hover:opacity-90 transition-opacity cursor-pointer font-medium"
            >
              重新載入
            </button>
            <Link
              to="/community"
              className="inline-block px-8 py-3 border border-brand text-brand rounded-lg hover:bg-brand/5 transition-colors cursor-pointer font-medium"
            >
              返回文章列表
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="flow-root min-h-screen bg-ivory" style={{ fontFamily: 'Noto Sans TC, sans-serif' }}>
        <Header />
        <div className="max-w-4xl mx-auto px-6 py-24 text-center">
          <i className="ri-file-warning-line text-6xl text-gray-300 mb-4 inline-block"></i>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">找不到該專欄文章</h2>
          <p className="text-gray-600 mb-8">此文章可能已被移動或尚未發布，請瀏覽其他精選文章。</p>
          <Link
            to="/community"
            className="inline-block px-8 py-3 bg-brand text-white rounded-lg hover:opacity-90 transition-opacity cursor-pointer font-medium"
          >
            返回文章列表
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const readMinutes = estimateReadingMinutes(article.contentHtml || article.excerpt || '');
  const displayDate = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('zh-TW')
    : '2026/9/1';
  const visibleTags = displayArticleTags(article.tags);
  const categoryName = article.blog?.title || visibleTags[0] || '專欄文章';
  const coverImage = editorialImage(article.handle, article.image?.url, 'hero');

  return (
    <div className="flow-root min-h-screen bg-ivory" style={{ fontFamily: 'Noto Sans TC, sans-serif' }}>
      {/* 頂部閱讀進度條（移至 Header 下緣，不與頂部公告列重疊） */}
      <div
        className="fixed left-0 h-1 bg-brand z-40 transition-all duration-150 ease-out"
        style={{ top: 'calc(var(--marquee-height) + 64px)', width: `${readingProgress}%` }}
      />

      <Header />

      <EditorialHero
        className="mt-24"
        image={coverImage}
        alt={editorialImageAlt(article.handle, article.image?.altText, article.title)}
        eyebrow={`LUCISSI CARE JOURNAL · ${categoryName}`}
        title={article.title}
        description={article.excerpt || ''}
      >
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-brand/15 pt-4 text-sm text-gray-500">
          <span>{readMinutes} 分鐘閱讀</span>
          <span aria-hidden="true">·</span>
          <span>{displayDate}</span>
          <span>{article.author || 'LUCISSI CARE 編輯團隊'}</span>
        </div>
      </EditorialHero>

      {/* Main Content Area */}
      <main className="page-content bg-[#F7F6F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          {/* Breadcrumb Navigation */}
          <nav aria-label="路徑導覽" className="flex items-center space-x-2 text-sm mb-10 text-gray-500">
            <Link to="/" className="shrink-0 whitespace-nowrap cursor-pointer hover:text-brand transition-colors">
              首頁
            </Link>
            <i className="ri-arrow-right-s-line shrink-0 text-gray-400"></i>
            <Link to="/community" className="shrink-0 whitespace-nowrap cursor-pointer hover:text-brand transition-colors">
              LUCISSI Talk
            </Link>
            <i className="ri-arrow-right-s-line shrink-0 text-gray-400"></i>
            <span className="min-w-0 text-gray-900 font-medium truncate sm:max-w-md">{article.title}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-start">
            {/* 左側主文章內容 (8 欄) */}
            <article className="lg:col-span-8 bg-white p-6 sm:p-10 md:p-12 rounded-2xl shadow-xs border border-gray-100/80">
              {/* Article Top Actions（只保留實際可用的分享功能，移除未寫入儲存的假書籤按鈕） */}
              <div className="flex items-center justify-end pb-6 mb-8 border-b border-gray-100">
                <div className="relative">
                  <button
                    onClick={() => setShowShareMenu(!showShareMenu)}
                    className="flex items-center space-x-2 px-4 py-2 text-sm rounded-lg bg-gray-50 text-gray-700 hover:bg-blush hover:text-brand transition-all cursor-pointer font-medium"
                  >
                    <i className="ri-share-forward-line"></i>
                    <span>分享</span>
                  </button>

                  {showShareMenu && (
                    <div className="absolute right-0 top-full mt-2 bg-white border border-gray-200 rounded-xl shadow-xl z-30 min-w-48 overflow-hidden py-1">
                      <button
                        onClick={() => handleShare('facebook')}
                        className="w-full flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        <i className="ri-facebook-circle-fill mr-3 text-blue-600 text-lg"></i>
                        分享到 Facebook
                      </button>
                      <button
                        onClick={() => handleShare('line')}
                        className="w-full flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        <i className="ri-line-fill mr-3 text-green-500 text-lg"></i>
                        分享到 LINE
                      </button>
                      <button
                        onClick={() => handleShare('twitter')}
                        className="w-full flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        <i className="ri-twitter-x-line mr-3 text-gray-900 text-lg"></i>
                        分享到 X (Twitter)
                      </button>
                      <button
                        onClick={() => handleShare('copy')}
                        className="w-full flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer border-t border-gray-100"
                      >
                        <i className="ri-file-copy-line mr-3 text-gray-500 text-lg"></i>
                        複製文章連結
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 嚴格法規與非醫療宣稱免責警語 */}
              <div className="mb-10 p-5 rounded-xl border border-blush/80 bg-blush/50 text-sm leading-relaxed text-emerald-950 flex items-start space-x-3.5">
                <i className="ri-information-line text-brand text-xl shrink-0 mt-0.5"></i>
                <div>
                  <strong className="text-brand font-semibold block mb-0.5">日常衛教與生活保養說明</strong>
                  本專欄內容為日常衛生清潔習慣與一般生活保養分享，不具備任何醫療與診斷意圖。如有任何個人健康或身體不適疑慮，請儘速諮詢合格婦產科專科醫師。
                </div>
              </div>

              {/* 手機版文首可折疊章節目錄：一進文章就能快速跳轉重點，不再掉到 3,000 字文末 */}
              {toc.length > 0 && (
                <div className="mb-8 border border-gray-200 bg-ivory lg:hidden" data-testid="mobile-article-toc">
                  <button
                    type="button"
                    onClick={() => setIsMobileTocOpen((open) => !open)}
                    aria-expanded={isMobileTocOpen}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-brand cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <i className="ri-list-check text-base" aria-hidden="true"></i>
                      <span>文章章節目錄（{toc.length} 段重點）</span>
                    </span>
                    <i
                      className={`ri-arrow-down-s-line text-lg transition-transform ${isMobileTocOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    ></i>
                  </button>
                  {isMobileTocOpen && (
                    <nav aria-label="文章快速章節目錄" className="border-t border-gray-200 px-3 py-2 space-y-1">
                      {toc.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setIsMobileTocOpen(false);
                            handleTocClick(item.id);
                          }}
                          className={`block w-full text-left py-2 px-2 text-xs text-gray-700 hover:bg-white hover:text-brand cursor-pointer ${
                            item.level === 3 ? 'pl-5 text-gray-500' : 'font-medium'
                          }`}
                        >
                          {item.text}
                        </button>
                      ))}
                    </nav>
                  )}
                </div>
              )}

              {/* 文章正文內容 (注入專屬排版系統) */}
              <div
                className="article-content"
                dangerouslySetInnerHTML={{ __html: processedHtml }}
              />

              {/* 文末對題日常選品導購區塊（桌機與手機皆在正文結束後立即可見） */}
              {recommendedProducts.length > 0 && (
                <section
                  aria-labelledby="article-contextual-products-heading"
                  data-testid="article-contextual-products"
                  className="mt-12 border border-brand/25 bg-ivory p-5 sm:p-7"
                >
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-gray-200">
                    <div>
                      <p className="text-xs font-medium tracking-[0.16em] text-brand">CURATED FOR THIS TOPIC</p>
                      <h3 id="article-contextual-products-heading" className="mt-1 text-lg sm:text-xl font-bold text-gray-900">
                        {recommendationPlan.heading}
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm text-gray-600">{recommendationPlan.subtitle}</p>
                    </div>
                    <Link
                      to={recommendationPlan.ctaHref}
                      className="inline-flex shrink-0 items-center text-xs sm:text-sm font-semibold text-brand underline underline-offset-4 hover:text-brand-ink"
                    >
                      {recommendationPlan.ctaLabel}
                      <span aria-hidden="true" className="ml-1.5">→</span>
                    </Link>
                  </div>

                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {recommendedProducts.map((product) => {
                      const productNumericId = product.id.split('/').pop() || product.id;
                      return (
                        <Link
                          key={product.id}
                          to={`/product/${productNumericId}`}
                          className="group flex sm:flex-col gap-3.5 sm:gap-0 border border-gray-200 bg-white p-3 sm:p-0 transition-colors hover:border-brand"
                        >
                          <div className="w-20 h-20 sm:w-full sm:h-auto sm:aspect-square overflow-hidden bg-gray-50 shrink-0">
                            <img
                              src={shopifyImageUrl(product.image, 400)}
                              alt={product.name || product.title}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <div className="flex-1 min-w-0 sm:p-3.5 flex flex-col justify-between">
                            <h4 className="text-sm font-semibold text-gray-900 line-clamp-2 group-hover:text-brand transition-colors leading-snug">
                              {product.name || product.title}
                            </h4>
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-brand">{formatTwd(product.price)}</span>
                              <span className="text-xs font-medium text-brand group-hover:underline">查看商品 →</span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  {LUCISSI_MEMBER_PERK_ENABLED && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-3.5 text-xs text-gray-600">
                      <span>新會員首次購物可領取不限金額免運代碼（超商與宅配皆適用）。</span>
                      <Link to="/promotion" className="font-semibold text-brand underline underline-offset-4 hover:text-brand-ink">
                        前往領取首單免運 →
                      </Link>
                    </div>
                  )}
                </section>
              )}

              {/* 專欄標籤 */}
              {visibleTags.length > 0 && (
                <div className="mt-14 pt-8 border-t border-gray-100">
                  <h4 className="text-sm font-bold text-gray-900 mb-3.5">相關主題標籤</h4>
                  <div className="flex flex-wrap gap-2">
                    {visibleTags.map((tag, index) => (
                      <span
                        key={index}
                        className="px-3.5 py-1.5 text-xs font-medium bg-blush text-brand rounded-full hover:bg-brand hover:text-white transition-all cursor-pointer"
                        onClick={() => navigate('/community')}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 作者與編輯承諾區塊 */}
              <div className="mt-10 p-6 sm:p-8 rounded-2xl bg-[#F7F6F3] border border-brand/10 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="w-14 h-14 rounded-2xl bg-brand text-white flex items-center justify-center shrink-0 shadow-xs">
                  <i className="ri-leaf-line text-2xl"></i>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1.5">
                    <h4 className="text-base font-bold text-gray-900">{article.author || 'LUCISSI CARE 編輯團隊'}</h4>
                    <span className="text-xs bg-blush text-brand px-2.5 py-0.5 rounded-full font-medium">
                      內容審核
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm sm:leading-5 text-gray-600 leading-relaxed">
                    LUCISSI CARE 編輯團隊致力於提供成分透明、不誇大療效的日常女性生活保養指引。以溫柔而科學的視角，陪伴妳探索更舒適的自己。
                  </p>
                </div>
              </div>
            </article>

            {/* 右側重點摘要與互動目錄側邊欄 (4 欄 - Sticky) */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
              {/* 「本篇核心速讀」已移除（2026-11-29）：原本依網址關鍵字挑三組固定文字，多數文章不對題 */}
              {/* 卡片 2: 📑 文章目錄導覽 (桌機側欄常駐；手機改由文首折疊目錄顯示) */}
              {toc.length > 0 && (
                <div className="hidden lg:block bg-white rounded-2xl p-6 shadow-xs border border-gray-100/90">
                  <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-gray-100">
                    <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                      <i className="ri-list-check text-brand text-lg"></i>
                      文章章節目錄
                    </h3>
                    <span className="text-xs text-gray-500 font-normal">
                      {Math.round(readingProgress)}% 進度
                    </span>
                  </div>
                  <nav className="space-y-1.5">
                    {toc.map((item) => {
                      const isActive = activeTocId === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleTocClick(item.id)}
                          className={`w-full text-left transition-all cursor-pointer rounded-lg py-2 px-3 flex items-center gap-2.5 text-xs ${
                            item.level === 3 ? 'pl-6 text-gray-500' : 'font-medium text-gray-700'
                          } ${
                            isActive
                              ? 'bg-blush text-brand font-bold border-l-2 border-brand'
                              : 'hover:bg-gray-50 hover:text-gray-900'
                          }`}
                        >
                          <i
                            className={`text-xs ${
                              isActive
                                ? 'ri-arrow-right-s-fill text-brand'
                                : 'ri-checkbox-blank-circle-line text-gray-300'
                            }`}
                          ></i>
                          <span className="truncate">{item.text}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>
              )}

              {/* 卡片 3: 🌿 本篇相關選品 (對題推薦，含縮圖與分類連結) */}
              {recommendedProducts.length > 0 && (
              <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-100/90">
                <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-gray-100">
                  <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                    <i className="ri-heart-3-line text-brand text-lg"></i>
                    {recommendationPlan.pillar.name}推薦
                  </h3>
                  <Link to={recommendationPlan.ctaHref} className="text-xs text-brand font-medium hover:underline">
                    看全部 →
                  </Link>
                </div>
                <div className="space-y-3.5">
                  {recommendedProducts.map((product) => (
                    <Link
                      key={product.id}
                      to={`/product/${product.id.split('/').pop() || product.id}`}
                      className="cursor-pointer group flex items-center gap-3.5 p-2 rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-gray-50 shrink-0">
                        <img
                          src={shopifyImageUrl(product.image, 200)}
                          alt={product.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-xs text-gray-900 line-clamp-1 group-hover:text-brand transition-colors mb-1">
                          {product.name || product.title}
                        </h4>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-brand">{formatTwd(product.price)}</span>
                          {product.originalPrice && product.originalPrice > product.price && (
                            <span className={`text-[10px] text-gray-500 ${compareAtPriceLabel(product).struck ? 'line-through' : ''}`}>{compareAtPriceLabel(product).prefix}{formatTwd(product.originalPrice)}</span>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
              )}

              {/* 卡片 4: 📖 更多專欄 (Related Articles) */}
              {relatedArticles.length > 0 && (
                <div className="bg-white rounded-2xl p-6 shadow-xs border border-gray-100/90">
                  <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-gray-100">
                    <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                      <i className="ri-book-open-line text-brand text-lg"></i>
                      更多精選專欄
                    </h3>
                  </div>
                  <div className="space-y-4">
                    {relatedArticles.map((related) => (
                      <Link
                        key={related.id}
                        to={`/blog/${related.handle}`}
                        className="cursor-pointer group flex gap-3.5 items-center p-1.5 rounded-xl hover:bg-gray-50 transition-colors"
                      >
                        <div className="w-16 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                          <img
                            src={editorialImage(related.handle, related.image?.url)}
                            alt={editorialImageAlt(related.handle, related.image?.altText, related.title)}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-bold text-brand uppercase tracking-wider block mb-0.5">
                            {displayArticleTags(related.tags)[0] || '專欄'}
                          </span>
                          <h4 className="font-bold text-xs text-gray-900 line-clamp-1 group-hover:text-brand transition-colors">
                            {related.title}
                          </h4>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>

          {/* 底部導覽與對應分類探索按鈕 */}
          <div className="flex flex-wrap items-center justify-between gap-3 mt-14 pt-8 border-t border-gray-200">
            <Link
              to="/community"
              className="inline-flex items-center text-sm font-semibold text-gray-700 hover:text-brand transition-colors cursor-pointer bg-white px-5 py-2.5 border border-gray-200"
            >
              <i className="ri-arrow-left-line mr-2 text-base"></i>
              返回 LUCISSI Talk
            </Link>
            <Link
              to={recommendationPlan.ctaHref}
              className="inline-flex items-center text-sm font-semibold text-white bg-brand hover:bg-brand-ink transition-colors cursor-pointer px-5 py-2.5"
            >
              {recommendationPlan.ctaLabel}
              <i className="ri-arrow-right-line ml-2 text-base"></i>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
