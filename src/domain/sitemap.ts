/**
 * /sitemap.xml 由 vite build 產生（vite.config.ts 的 sitemapPlugin），商品清單在每次部署時更新。
 * 不用 Vercel Function：Hobby 方案的 12 個函式額度已滿。
 */

import { hasTestProductMarker } from './testProducts.js';
import { articleModifiedAt } from './articleDates.js';
import { hasPublicArticleTag } from './storefrontCopy.js';
import { publicArticleSet } from '../content/curatedArticles.js';
import { editorialImage, editorialShareImage } from '../content/editorialImages.js';
import { CARE_PILLARS } from '../content/carePillars.js';

const SITE_URL = 'https://lucissicare.com';
const PAGE_SIZE = 250;
const MAX_PAGES = 4;
const REQUEST_TIMEOUT_MS = 10_000;

export const STATIC_PATHS = [
  '/',
  '/products',
  '/best-rated',
  '/promotion',
  '/about',
  '/community',
  '/faq',
  '/customer-service',
  '/return-policy',
  '/privacy',
  '/terms',
];

/** 照護入口分類頁，寫法與頁面的 canonical 相同（URLSearchParams 編碼的中文）。 */
export const CATEGORY_PATHS = CARE_PILLARS.map((pillar) => `/products?${new URLSearchParams({ category: pillar.name })}`);

export interface SitemapProduct {
  id: string;
  updatedAt?: string;
  title?: string;
  handle?: string;
  vendor?: string;
  tags?: string[];
}

export interface SitemapArticle {
  handle: string;
  publishedAt?: string;
  /** 實際更新時間（建置時由 Admin API 讀，見 api/_lib/article-updates.ts）；lastmod 取發布與更新中較晚者 */
  updatedAt?: string;
  /** 以下給 llms.txt 用（src/domain/llmsTxt.ts），sitemap 本身只用 handle、publishedAt 與 updatedAt */
  title?: string;
  excerpt?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface StorefrontConfig {
  domain: string;
  apiVersion: string;
  token: string;
}

interface ProductsPage {
  data?: {
    products?: {
      nodes?: SitemapProduct[];
      pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
    };
  };
}

const QUERY = 'query SitemapProducts($first: Int!, $after: String) { products(first: $first, after: $after) { nodes { id updatedAt title handle vendor tags } pageInfo { hasNextPage endCursor } } }';

const escapeXml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

const numericProductId = (gid: string): string | undefined => gid.match(/^gid:\/\/shopify\/Product\/(\d{1,20})$/)?.[1];

const ARTICLE_HANDLE = /^[a-z0-9][a-z0-9-]{0,99}$/;
const lastmodTag = (value?: string) =>
  value && !Number.isNaN(Date.parse(value)) ? `<lastmod>${escapeXml(value)}</lastmod>` : '';

/**
 * 文章網址：與網站相同，有公開的 Shopify 文章時只列它們，否則（含讀取失敗）列站內精選文章。
 * `updatedAt`：handle → 實際更新時間（Admin API）；沒有的文章 lastmod 用發布時間。
 */
export function sitemapArticles(
  shopifyArticles: SitemapArticle[] | null = null,
  updatedAt: ReadonlyMap<string, string> = new Map(),
): SitemapArticle[] {
  const seen = new Set<string>();
  return publicArticleSet(shopifyArticles).flatMap((article) => {
    if (!ARTICLE_HANDLE.test(article.handle) || seen.has(article.handle)) return [];
    seen.add(article.handle);
    const updated = updatedAt.get(article.handle);
    return [{ handle: article.handle, publishedAt: article.publishedAt, ...(updated ? { updatedAt: updated } : {}) }];
  });
}

/** 有登記編輯圖的文章列出主圖與預覽圖，讓圖片搜尋找得到；未登記的通用圖不列，避免多篇文章共用同一張。 */
function articleImageTags(handle: string): string {
  if (!editorialShareImage(handle)) return '';
  return [editorialImage(handle, null, 'hero'), editorialImage(handle)]
    .map((path) => `<image:image><image:loc>${escapeXml(`${SITE_URL}${path}`)}</image:loc></image:image>`)
    .join('');
}

export function renderSitemap(products: SitemapProduct[], articles: SitemapArticle[] = sitemapArticles()): string {
  const staticUrls = [...STATIC_PATHS, ...CATEGORY_PATHS].map((path) => `  <url><loc>${escapeXml(`${SITE_URL}${path}`)}</loc></url>`);
  const productUrls = products.flatMap((product) => {
    const id = numericProductId(product.id);
    if (!id) return [];
    return [`  <url><loc>${SITE_URL}/product/${id}</loc>${lastmodTag(product.updatedAt)}</url>`];
  });
  const articleUrls = articles.map((article) =>
    `  <url><loc>${SITE_URL}/blog/${escapeXml(article.handle)}</loc>${lastmodTag(articleModifiedAt(article.publishedAt, article.updatedAt))}${articleImageTags(article.handle)}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[...staticUrls, ...articleUrls, ...productUrls].join('\n')}
</urlset>
`;
}

const isTestProduct = ({ title, handle, vendor, tags }: SitemapProduct): boolean =>
  hasTestProductMarker([title, handle, vendor, ...(tags ?? [])]);

/** 讀取 Storefront 可見且對顧客公開的商品（與前台相同，排除內部驗收商品）。任何一頁失敗就 throw，由呼叫端決定如何退回。 */
export async function fetchSitemapProducts({ domain, apiVersion, token }: StorefrontConfig): Promise<SitemapProduct[]> {
  const products: SitemapProduct[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const response: Response = await fetch(`https://${domain}/api/${apiVersion}/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': token,
      },
      body: JSON.stringify({ query: QUERY, variables: { first: PAGE_SIZE, after: cursor } }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Storefront responded ${response.status}`);
    const body = await response.json() as ProductsPage;
    const connection = body.data?.products;
    if (!connection?.nodes) throw new Error('Storefront returned no products');
    products.push(...connection.nodes.filter((product) => !isTestProduct(product)));
    if (!connection.pageInfo?.hasNextPage || !connection.pageInfo.endCursor) break;
    cursor = connection.pageInfo.endCursor;
  }
  return products;
}

const ARTICLES_QUERY = 'query SitemapArticles($first: Int!) { articles(first: $first) { nodes { handle publishedAt tags title excerpt seo { title description } } } }';

/** 讀取帶公開標籤的 Shopify 文章（與網站文章列表相同規則）。失敗時 throw，由呼叫端退回只列站內精選文章。 */
export async function fetchSitemapArticles({ domain, apiVersion, token }: StorefrontConfig): Promise<SitemapArticle[]> {
  const response = await fetch(`https://${domain}/api/${apiVersion}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': token,
    },
    body: JSON.stringify({ query: ARTICLES_QUERY, variables: { first: PAGE_SIZE } }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Storefront responded ${response.status}`);
  type ArticleNode = SitemapArticle & { tags?: string[]; seo?: { title?: string | null; description?: string | null } | null };
  const body = await response.json() as { data?: { articles?: { nodes?: ArticleNode[] } } };
  const nodes = body.data?.articles?.nodes;
  if (!nodes) throw new Error('Storefront returned no articles');
  return nodes
    .filter((article) => hasPublicArticleTag(article.tags))
    .map(({ handle, publishedAt, title, excerpt, seo }) => ({
      handle,
      publishedAt,
      title: title || undefined,
      excerpt: excerpt || undefined,
      seoTitle: seo?.title?.trim() || undefined,
      seoDescription: seo?.description?.trim() || undefined,
    }));
}
