import { next, rewrite } from '@vercel/functions';
import { SHOPIFY_ADMIN_API_VERSION, SHOPIFY_API_VERSION, SHOPIFY_STOREFRONT_PUBLIC_TOKEN, SHOPIFY_STORE_DOMAIN } from './api/_lib/shopify-config.js';
import { adminArticleSourceFromEnv, createArticleUpdatedAtCache } from './api/_lib/article-updates.js';
import {
  fetchListingProducts,
  fetchProductListEdges,
  fetchProductSeo,
  fetchPublicArticles,
  injectHeadTags,
  injectPageFallback,
  type ArticleSeoRecord,
  type DocumentHead,
  type ListingProduct,
  type PageLink,
  type PreloadImage,
  type ProductSeoRecord,
  type StorefrontOptions,
} from './api/_lib/document-head.js';
import { htmlToFallbackBlocks, type FallbackBlock } from './api/_lib/crawler-content.js';
import { staticPageBlocks } from './api/_lib/static-page-content.js';
import { formatTwd, sortAvailableFirst } from './src/domain/algorithms.js';
import { hasFeaturedTag, selectFeaturedProducts } from './src/domain/featuredProducts.js';
import { cardSummary } from './src/domain/productCardText.js';
import { normalizeLegacyStorefrontCopy } from './src/domain/storefrontCopy.js';
import { resolveShippingMethods } from './src/domain/shippingMethods.js';
import { buildFaqItems } from './src/content/faq.js';
import { CARE_PILLARS, belongsToCarePillar, findCarePillarByName } from './src/content/carePillars.js';
import { publicArticleSet } from './src/content/curatedArticles.js';
import { pickPillarArticles, pillarArticlesIntro } from './src/domain/pillarArticles.js';
import { HOME_HERO_PRELOAD_IMAGE } from './src/content/homeHero.js';
import {
  PRODUCT_CARD_IMAGE_WIDTH,
  PRODUCT_MAIN_IMAGE_SIZES,
  productMainImageSrc,
  productMainImageSrcSet,
  shopifyImageUrl,
} from './src/lib/shopifyImage.js';
import {
  DEFAULT_SHARE_IMAGE,
  NOINDEX_ROBOTS,
  SITE_NAME,
  canonicalUrlFor,
  formatPageTitle,
  seoForLocation,
  type RouteSeo,
} from './src/lib/seo.js';
import {
  HOME_CRUMB,
  articleBreadcrumbs,
  articleMeta,
  breadcrumbJsonLd,
  buildArticleJsonLd,
  buildProductJsonLd,
  collectionPageJsonLd,
  faqPageJsonLd,
  productBreadcrumbs,
  productCategoryCrumb,
  productMetaDescription,
  productPageTitle,
  siteJsonLd,
  type ArticleSeoSource,
  type Crumb,
} from './src/lib/structuredData.js';

/**
 * 所有網頁請求的第一份 HTML：取本次部署的 /index.html，依路由寫入 head（標題、說明、robots、canonical、
 * Open Graph、結構化資料）與給爬蟲的備援文字，查無商品／文章／路由時回 HTTP 404（畫面仍由 SPA 顯示）。
 * 所有 User-Agent 拿到同一份 HTML；任何失敗都退回原本的殼層（next()）。
 * 例外：社群連結預覽爬蟲（LINE、Facebook 等）的商品／文章頁仍改寫到 /api/share/product。
 * 搜尋引擎爬蟲絕不能送到那個函式（它回 X-Robots-Tag: noindex）。
 */

// 社群連結預覽爬蟲（LINE 用 facebookexternalhit;line-poker）。只列預覽用的爬蟲，不含搜尋引擎，
// 也不比對 LINE／Facebook 內建瀏覽器的一般訪客 UA（Line/、FBAN）。
export const SHARE_PREVIEW_BOT = /facebookexternalhit|facebot|line-poker|twitterbot|slackbot|discordbot|telegrambot|whatsapp|linkedinbot|pinterest|skypeuripreview|redditbot|embedly/i;

const SHARE_PRODUCT_PATH = /^\/product\/(\d{1,20})$/;
const SHARE_ARTICLE_PATH = /^\/blog\/([a-z0-9][a-z0-9-]{0,99})$/;

// 殼層由本次部署經過 middleware 再取一次；這個標頭讓 /index.html → / 的轉址不會對它形成迴圈
export const SHELL_REQUEST_HEADER = 'x-lucissi-care-shell';
const SHELL_TIMEOUT_MS = 3000;
const STOREFRONT_TIMEOUT_MS = 1500;

// 舊網域由 vercel.json 整站轉到 lucissicare.com，middleware 不處理
const LEGACY_HOSTS = new Set(['saengak.com.tw', 'www.saengak.com.tw']);

const isGetOrHead = (request: Request) => request.method === 'GET' || request.method === 'HEAD';
const hasFileExtension = (pathname: string) => /\.[a-z0-9]+$/i.test(pathname);

/** API、建置產物、圖片與點開頭的路徑（.well-known）不經過這裡。 */
export function isPassthroughPath(pathname: string): boolean {
  // _vercel：Vercel Web Analytics／Speed Insights 的腳本與收集端點，由平台處理
  return /^\/(?:api|assets|images|_vercel)(?:\/|$)/.test(pathname) || /^\/\./.test(pathname);
}

function isDocumentRequest(request: Request, url: URL) {
  return isGetOrHead(request) && url.pathname !== '/index.html' && !hasFileExtension(url.pathname);
}

/**
 * 每頁只有一個網址：/index.html 轉到 /，去掉結尾與重複的斜線（保留查詢字串）。
 * 已是標準網址時回傳 null。
 */
export function canonicalRedirectPath(request: Request, url: URL): string | null {
  if (!isGetOrHead(request)) return null;
  if (url.pathname === '/index.html') return request.headers.has(SHELL_REQUEST_HEADER) ? null : `/${url.search}`;
  if (hasFileExtension(url.pathname)) return null;
  const path = `/${url.pathname.split('/').filter(Boolean).join('/')}`;
  return path === url.pathname ? null : `${path}${url.search}`;
}

function storefrontOptions(fetchImpl: typeof fetch): StorefrontOptions {
  return {
    domain: SHOPIFY_STORE_DOMAIN,
    token: SHOPIFY_STOREFRONT_PUBLIC_TOKEN,
    apiVersion: SHOPIFY_API_VERSION,
    fetchImpl,
    timeoutMs: STOREFRONT_TIMEOUT_MS,
  };
}

export type RenderedHead = DocumentHead & { status: number; redirectPath?: string };

function productPrice(product: ProductSeoRecord): string | undefined {
  const prices = (product.variants ?? []).map((variant) => variant.price ?? 0).filter((price) => price > 0);
  const low = prices.length ? Math.min(...prices) : product.price;
  const high = prices.length ? Math.max(...prices) : product.price;
  if (!(low > 0)) return undefined;
  return high > low ? `${formatTwd(low)} – ${formatTwd(high)}` : formatTwd(low);
}

const productLink = (product: { numericId: string; name: string }): PageLink => ({ name: product.name, url: `/product/${product.numericId}` });
const pillarLinks = (): PageLink[] => CARE_PILLARS.map((pillar) => ({
  name: pillar.name,
  url: `/products?${new URLSearchParams({ category: pillar.name })}`,
}));

function notFoundHead(base: RenderedHead, heading: string): RenderedHead {
  return {
    ...base,
    title: formatPageTitle(heading),
    robots: NOINDEX_ROBOTS,
    status: 404,
    jsonLd: undefined,
    fallback: { heading, breadcrumbs: [HOME_CRUMB, { name: heading }], links: [{ name: '全部商品', url: '/products' }] },
  };
}

async function productHead(base: RenderedHead, route: RouteSeo, url: URL, options: StorefrontOptions): Promise<RenderedHead> {
  // gid 形式的舊網址直接轉到數字 ID，不需要查商品
  if (route.productId && url.pathname !== `/product/${route.productId}`) {
    return { ...base, status: 308, redirectPath: `/product/${route.productId}${url.search}` };
  }
  const productRequest = fetchProductSeo(route.productId ? { id: route.productId } : { handle: route.productHandle ?? '' }, options);
  // 同分類商品連結用的清單與商品一起查，不多等一次來回；清單失敗只是少了連結
  const listing: Promise<ListingProduct[]> = route.productId ? fetchListingProducts(options).catch(() => []) : Promise.resolve([]);
  let product: ProductSeoRecord | null;
  try {
    product = await productRequest;
  } catch {
    // Shopify 逾時或失敗不代表商品不存在：回路由預設 head，不回 404
    return base;
  }
  if (!product) return notFoundHead(base, '找不到商品');
  if (!route.productId) return { ...base, status: 308, redirectPath: `/product/${product.numericId}${url.search}` };

  const breadcrumbs = productBreadcrumbs(product);
  const jsonLd = buildProductJsonLd(product);
  const mainImage = productMainImage(product);
  return {
    ...base,
    ...(mainImage ? { preloadImages: [mainImage] } : {}),
    title: productPageTitle(product),
    description: productMetaDescription(product) || base.description,
    image: product.featuredImage ?? base.image,
    jsonLd: jsonLd ? [jsonLd, breadcrumbJsonLd(breadcrumbs)] : undefined,
    fallback: {
      heading: product.name,
      price: productPrice(product),
      summary: product.summary,
      content: product.details,
      breadcrumbs,
      links: relatedProductLinks(product, await listing),
    },
  };
}

/**
 * 商品頁主圖（頁面相簿的第一張，與 src/pages/product/page.tsx 相同的 srcset 與 sizes）。
 * 2026-12-13 PageSpeed 手機：商品頁 LCP 10.1 秒，主圖要等主程式載完、再向 Shopify 查到商品後才開始下載。
 */
export function productMainImage(product: Pick<ProductSeoRecord, 'image' | 'featuredImage'>): PreloadImage | undefined {
  const url = product.image ?? product.featuredImage?.url;
  if (!url) return undefined;
  return { href: productMainImageSrc(url), srcset: productMainImageSrcSet(url), sizes: PRODUCT_MAIN_IMAGE_SIZES };
}

/** 商品頁爬蟲備援內容的站內連結上限（同分類商品） */
export const RELATED_PRODUCT_LINKS = 8;

/**
 * 商品頁的站內連結：同照護分類的其他商品（依暢銷排序，最多 8 個）、所屬分類與全部商品。
 * 2026-12-01 Search Console：10 個商品頁「已發現－尚未建立索引」且從未檢索；商品頁伺服器 HTML 原本只有麵包屑，
 * 沒有連到其他商品。沒有分類的商品列暢銷商品。
 */
function relatedProductLinks(product: ProductSeoRecord, listing: ListingProduct[]): PageLink[] {
  const category = productCategoryCrumb(product);
  const pillar = findCarePillarByName(category?.name);
  const related = listing
    .filter((item) => item.numericId !== product.numericId)
    .filter((item) => !pillar || belongsToCarePillar(item, pillar.id))
    .slice(0, RELATED_PRODUCT_LINKS)
    .map(productLink);
  return [
    ...related,
    ...(category?.url ? [{ name: `${category.name}全部商品`, url: category.url }] : []),
    { name: '全部商品', url: '/products' },
  ];
}

/** 文章實際更新時間（Admin API，見 api/_lib/article-updates.ts）；同一個執行個體內快取 10 分鐘。 */
const articleUpdatedAt = createArticleUpdatedAtCache();

async function articleHead(base: RenderedHead, route: RouteSeo, options: StorefrontOptions): Promise<RenderedHead> {
  const handle = route.articleHandle ?? '';
  const adminSource = adminArticleSourceFromEnv(SHOPIFY_STORE_DOMAIN, SHOPIFY_ADMIN_API_VERSION);
  const [shopifyArticles, updates] = await Promise.all([
    fetchPublicArticles(options, { withContent: true }).catch((): ArticleSeoRecord[] | null => null),
    articleUpdatedAt(adminSource && { ...adminSource, fetchImpl: options.fetchImpl, timeoutMs: STOREFRONT_TIMEOUT_MS }),
  ]);
  // 與文章頁相同：有公開的 Shopify 文章時只用它們，否則（含讀取失敗）用站內精選文章
  const found: ArticleSeoSource | undefined = publicArticleSet(shopifyArticles).find((item) => item.handle === handle);
  // Shopify 沒有回應時不能斷定文章不存在
  if (!found) return shopifyArticles ? notFoundHead(base, '找不到文章') : base;
  const article: ArticleSeoSource = { ...found, updatedAt: updates.get(handle) };

  const meta = articleMeta(article);
  const breadcrumbs = articleBreadcrumbs(article);
  return {
    ...base,
    title: meta.title,
    description: meta.description || base.description,
    canonicalUrl: meta.canonicalUrl,
    image: meta.image ?? base.image,
    jsonLd: [buildArticleJsonLd(article), breadcrumbJsonLd(breadcrumbs)],
    // 文章本文給不執行 JavaScript 的爬蟲（AI 搜尋）讀；站內精選文章（Shopify 讀取失敗時）沒有本文
    fallback: { heading: meta.heading, summary: meta.description, breadcrumbs, content: articleContent(article) },
  };
}

function articleContent(article: ArticleSeoSource & { contentHtml?: string }): FallbackBlock[] | undefined {
  const html = article.contentHtml;
  if (!html) return undefined;
  const blocks = htmlToFallbackBlocks(normalizeLegacyStorefrontCopy(html));
  return blocks.length ? blocks : undefined;
}

/** 固定頁面的伺服器 HTML 附上常用頁面連結，未執行 JavaScript 的爬蟲也能看到內容與站內連結。 */
const SERVICE_LINKS: PageLink[] = [
  { name: '全部商品', url: '/products' },
  { name: 'LUCISSI Talk 私密對話', url: '/community' },
  { name: '優惠活動', url: '/promotion' },
  { name: '常見問題', url: '/faq' },
  { name: '退換貨說明', url: '/return-policy' },
  { name: '客服中心', url: '/customer-service' },
  { name: '隱私權政策', url: '/privacy' },
  { name: '條款和協議', url: '/terms' },
];
const serviceLinks = (currentPath: string): PageLink[] => SERVICE_LINKS.filter((item) => item.url !== currentPath);

async function listingLinks(route: RouteSeo, options: StorefrontOptions, listing?: Promise<ListingProduct[]>): Promise<PageLink[]> {
  const products = await (listing ?? fetchListingProducts(options).catch(() => []));
  const pillar = findCarePillarByName(route.category);
  return products.filter((product) => !pillar || belongsToCarePillar(product, pillar.id)).map(productLink);
}

/** 不影響列表內容的網址參數（廣告與內部流量標記）；有其他參數（分類、搜尋、標籤…）時列表第一張不一定相同。 */
const NEUTRAL_LISTING_PARAM = /^(utm_[a-z_]+|fbclid|gclid|ttclid|ga_internal)$/i;

/** 沒有篩選的 /products：頁面依暢銷排序、有貨在前，第一張卡片可以在伺服器端算出來。 */
export function isPlainProductListing(route: RouteSeo, url: URL): boolean {
  if (url.pathname.replace(/\/+$/, '') !== '/products' || route.category) return false;
  return [...url.searchParams.keys()].every((key) => NEUTRAL_LISTING_PARAM.test(key));
}

/** 手機列表一排兩張卡片，兩張一樣大，哪張先畫完就是 LCP（PageSpeed 量到的是第二張），所以第一排都預載。 */
export const LISTING_PRELOAD_CARDS = 2;

/**
 * 列表頁第一排商品卡的圖（2026-12-13 PageSpeed 手機：/products 的 LCP 是第一排的卡片圖，9.0 秒，
 * 圖片網址要等主程式載完、再向 Shopify 查到商品後才知道）。與頁面同樣的順序：Shopify 暢銷排序、排除內部驗收商品、
 * 有貨在前（src/pages/search/page.tsx；商品沒有評論數，「最受歡迎」排序不改變順序）。
 */
export function firstListingCardImages(products: ListingProduct[]): string[] {
  return sortAvailableFirst(products)
    .slice(0, LISTING_PRELOAD_CARDS)
    .flatMap((product) => (product.image ? [shopifyImageUrl(product.image, PRODUCT_CARD_IMAGE_WIDTH)] : []));
}

/**
 * 面向頁商品後的 LUCISSI Talk 相關文章：與頁面 PillarArticles 同樣的標題、引言與文章（標題連到文章、附摘要）。
 * 2026-12-04 健檢：面向頁伺服器 HTML 只有標題、一句介紹與商品名稱（約 260 字）。
 * 頁面在商品清單讀取失敗時不顯示文章；伺服器分不出讀取失敗與沒有商品，所以清單為空時都不列。
 */
async function pillarArticleBlocks(route: RouteSeo, options: StorefrontOptions, listing: Promise<PageLink[]>): Promise<FallbackBlock[] | undefined> {
  const pillar = findCarePillarByName(route.category);
  if (!pillar) return undefined;
  const [shopify, products] = await Promise.all([fetchPublicArticles(options).catch(() => null), listing]);
  if (!products.length) return undefined;
  const articles = pickPillarArticles(publicArticleSet(shopify), pillar);
  if (!articles.length) return undefined;
  const { heading, intro } = pillarArticlesIntro(pillar, true);
  return [
    { kind: 'h2', inlines: [{ text: heading }] },
    { kind: 'p', inlines: [{ text: intro }] },
    ...articles.flatMap((article): FallbackBlock[] => {
      const excerpt = normalizeLegacyStorefrontCopy(article.excerpt ?? '');
      return [
        { kind: 'h3', inlines: [{ text: articleMeta(article).heading, href: `/blog/${article.handle}` }] },
        ...(excerpt ? [{ kind: 'p' as const, inlines: [{ text: excerpt }] }] : []),
      ];
    }),
    { kind: 'p', inlines: [{ text: '閱讀更多 LUCISSI Talk', href: '/community' }] },
  ];
}

async function articleListLinks(options: StorefrontOptions): Promise<PageLink[]> {
  const shopify = await fetchPublicArticles(options).catch(() => null);
  // 與文章列表相同：有公開的 Shopify 文章時只列 Shopify 文章
  return publicArticleSet(shopify).map((article) => ({ name: articleMeta(article).heading, url: `/blog/${article.handle}` }));
}

/** 第一份 HTML 的 head 與狀態碼；商品與文章頁加入 Shopify 的公開資料。 */
export async function documentHeadFor(url: URL, fetchImpl: typeof fetch = fetch): Promise<RenderedHead> {
  const route = seoForLocation(url.pathname, url.search);
  const base: RenderedHead = {
    title: route.title,
    description: route.description,
    canonicalUrl: canonicalUrlFor(route),
    robots: route.robots,
    type: route.type,
    image: DEFAULT_SHARE_IMAGE,
    status: 200,
  };
  if (route.redirectTo) return { ...base, status: 308, redirectPath: `${route.redirectTo}${url.search}` };
  if (route.notFound) return notFoundHead(base, route.heading);

  const options = storefrontOptions(fetchImpl);
  const pageCrumbs = [HOME_CRUMB, { name: route.heading }];
  switch (route.page) {
    case 'home':
      return {
        ...base,
        preloadImages: [HOME_HERO_PRELOAD_IMAGE],
        jsonLd: siteJsonLd(),
        fallback: {
          heading: SITE_NAME,
          summary: route.description,
          breadcrumbs: [],
          links: [...pillarLinks(), { name: 'LUCISSI Talk', url: '/community' }, ...await listingLinks(route, options)],
        },
      };
    case 'products': {
      const plain = isPlainProductListing(route, url);
      const listing = fetchListingProducts(options, 60, { firstImage: plain }).catch((): ListingProduct[] => []);
      // 頁面不論分類、標籤或搜尋，都先載入同一份商品列表再在前端篩選，所以每個 /products 都內嵌（2026-12-14）
      const productList = fetchProductListEdges(options).catch((): null => null);
      const links = listingLinks(route, options, listing);
      const [productLinks, content, productListEdges] = await Promise.all([links, pillarArticleBlocks(route, options, links), productList]);
      const cardImages = plain ? firstListingCardImages(await listing) : [];
      return {
        ...base,
        ...(cardImages.length ? { preloadImages: cardImages } : {}),
        ...(productListEdges ? { productListEdges } : {}),
        jsonLd: listingJsonLd(route, base, pageCrumbs, productLinks),
        fallback: { heading: route.heading, summary: route.description, breadcrumbs: pageCrumbs, content, links: productLinks },
      };
    }
    case 'articles':
      return { ...base, fallback: { heading: route.heading, summary: route.description, breadcrumbs: pageCrumbs, links: await articleListLinks(options) } };
    case 'product':
      return productHead(base, route, url, options);
    case 'article':
      return articleHead(base, route, options);
    case 'static':
      if (route.canonicalPath === '/faq') return faqHead(base, route, pageCrumbs);
      if (route.canonicalPath === '/best-rated') return bestRatedHead(base, route, pageCrumbs, options);
      return {
        ...base,
        fallback: {
          heading: route.heading,
          summary: route.description,
          breadcrumbs: pageCrumbs,
          content: staticPageBlocks(route.canonicalPath),
          links: serviceLinks(route.canonicalPath),
        },
      };
    default:
      return base;
  }
}

/** 商品列表頁的 CollectionPage 與導覽標記；讀不到商品時不放（頁面也沒有商品可列）。 */
function listingJsonLd(route: RouteSeo, base: RenderedHead, crumbs: Crumb[], products: PageLink[]) {
  if (!products.length) return undefined;
  return [
    collectionPageJsonLd({ name: route.heading, description: base.description, url: base.canonicalUrl ?? '/products' }, products),
    breadcrumbJsonLd(crumbs),
  ];
}

/**
 * 精選商品（2026-12-10 加入）：與頁面相同的挑選規則（src/domain/featuredProducts.ts，暢銷排序、有貨優先），
 * 每項附價格與商品卡上的一句說明。健檢時伺服器 HTML 只有標題與一句說明（約 150 字），Search Console 一直「已發現－尚未建立索引」。
 */
async function bestRatedHead(base: RenderedHead, route: RouteSeo, crumbs: Crumb[], options: StorefrontOptions): Promise<RenderedHead> {
  const listing = await fetchListingProducts(options, 50, { details: true }).catch(() => []);
  const featured = sortAvailableFirst(selectFeaturedProducts(
    listing.map((product) => ({ ...product, id: product.numericId })),
    (product) => hasFeaturedTag(product.tags),
  ));
  const content: FallbackBlock[] = featured.flatMap((product): FallbackBlock[] => {
    // 價格與一行重點都和商品卡顯示的相同（cardSummary：有副標用副標，沒有用說明第一句）
    const detail = [product.price ? formatTwd(product.price) : '', cardSummary(product.subtitle, product.description)].filter(Boolean).join('｜');
    return [
      { kind: 'h2', inlines: [{ text: product.name, href: `/product/${product.numericId}` }] },
      ...(detail ? [{ kind: 'p' as const, inlines: [{ text: detail }] }] : []),
    ];
  });
  const links = featured.map(productLink);
  return {
    ...base,
    jsonLd: listingJsonLd(route, base, crumbs, links),
    fallback: {
      heading: route.heading,
      summary: route.description,
      breadcrumbs: crumbs,
      content: content.length ? content : undefined,
      links: [{ name: '全部商品', url: '/products' }, ...serviceLinks(route.canonicalPath)],
    },
  };
}

/**
 * 常見問題：問答寫進爬蟲備援內容並加 FAQPage。用程式預設的運費與配送方式，
 * 與頁面讀到 site_settings 前顯示的文字相同（見 src/content/faq.ts）。
 */
function faqHead(base: RenderedHead, route: RouteSeo, breadcrumbs: Crumb[]): RenderedHead {
  const items = buildFaqItems(resolveShippingMethods({ pickupEnabled: true }));
  const content: FallbackBlock[] = items.flatMap((item) => [
    { kind: 'h2' as const, inlines: [{ text: item.question }] },
    { kind: 'p' as const, inlines: [{ text: item.answer }] },
  ]);
  return {
    ...base,
    jsonLd: [faqPageJsonLd(items), breadcrumbJsonLd(breadcrumbs)],
    fallback: { heading: route.heading, summary: route.description, breadcrumbs, content, links: serviceLinks(route.canonicalPath) },
  };
}

/** 以路由 head 送出 SPA 殼層；任何失敗都退回原本的殼層。 */
export async function renderDocument(request: Request, url: URL, fetchImpl: typeof fetch = fetch): Promise<Response> {
  if (!isDocumentRequest(request, url)) return next();
  try {
    const shellHeaders = new Headers({ [SHELL_REQUEST_HEADER]: '1' });
    // 預覽部署有存取保護時，殼層請求需要同一組 cookie
    const cookie = request.headers.get('cookie');
    if (cookie) shellHeaders.set('cookie', cookie);
    const [shellResponse, head] = await Promise.all([
      fetchImpl(new URL('/index.html', url), { headers: shellHeaders, signal: AbortSignal.timeout(SHELL_TIMEOUT_MS) }),
      documentHeadFor(url, fetchImpl),
    ]);
    if (head.redirectPath) return Response.redirect(new URL(head.redirectPath, url), 308);
    if (!shellResponse.ok || !(shellResponse.headers.get('content-type') ?? '').includes('text/html')) return next();
    const html = injectPageFallback(injectHeadTags(await shellResponse.text(), head), head.fallback);
    const headers = new Headers(shellResponse.headers);
    for (const name of ['content-length', 'content-encoding', 'etag', 'last-modified', 'age']) headers.delete(name);
    headers.set('content-type', 'text/html; charset=utf-8');
    headers.set('cache-control', 'public, max-age=0, must-revalidate');
    // 找不到的頁面仍顯示 SPA 的 NotFound，狀態碼讓爬蟲不把它當成內容
    return new Response(request.method === 'HEAD' ? null : html, { status: head.status, headers });
  } catch {
    return next();
  }
}

export async function handleRequest(request: Request, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const url = new URL(request.url);
  if (LEGACY_HOSTS.has(url.hostname) || isPassthroughPath(url.pathname)) return next();

  // 只會轉址的舊網址（與 vercel.json 的 redirects 相同），保留查詢字串。
  // 先於斜線整理判斷：seoForLocation 會自行去掉多餘斜線，/blog/ 一次就轉到 /community，不必先 308 到 /blog。
  const redirectTo = isDocumentRequest(request, url) ? seoForLocation(url.pathname).redirectTo : undefined;
  if (redirectTo) return Response.redirect(new URL(`${redirectTo}${url.search}`, url), 308);

  const canonicalPath = canonicalRedirectPath(request, url);
  if (canonicalPath) return Response.redirect(new URL(canonicalPath, url), 308);

  if (SHARE_PREVIEW_BOT.test(request.headers.get('user-agent') || '')) {
    const product = url.pathname.match(SHARE_PRODUCT_PATH);
    if (product) return rewrite(new URL(`/api/share/product?id=${product[1]}`, request.url));
    const article = url.pathname.match(SHARE_ARTICLE_PATH);
    if (article) return rewrite(new URL(`/api/share/product?article=${article[1]}`, request.url));
  }

  return renderDocument(request, url, fetchImpl);
}

// Vercel 呼叫時第二個參數是 context，不是 fetch，所以另外包一層
export default function middleware(request: Request): Promise<Response> {
  return handleRequest(request);
}

export const config = {
  // Node.js runtime：與 api/ 函式相同，以 .js 副檔名載入專案內的 TypeScript 模組
  runtime: 'nodejs',
  matcher: ['/((?!api/|assets/|images/|_vercel/).*)'],
};
