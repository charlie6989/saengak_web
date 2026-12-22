import { hasTestProductMarker } from '../../src/domain/testProducts.js';
import { hasPublicArticleTag } from '../../src/domain/storefrontCopy.js';
import { summarizeText, type RobotsDirective } from '../../src/lib/seo.js';
import type { ArticleSeoSource, Crumb, JsonLd, ProductSeoSource } from '../../src/lib/structuredData.js';
import { resolveDisplayVendor } from '../../src/lib/brandOwnership.js';
import { careInstructionsTitle, productSpecSection, type SpecProduct } from '../../src/domain/productSpecs.js';
import { productFallbackBlocks, type FallbackBlock, type ProductDetails } from './crawler-content.js';
import { LIST_PRODUCT_FRAGMENT, PRODUCT_LIST_DATA_ID, PRODUCT_LIST_VARIABLES, productsQuery } from '../../src/lib/productListQuery.js';

/**
 * 伺服器產生的 document head（middleware.ts 使用）。單頁應用的第一份 HTML 原本每頁都一樣；
 * 搜尋引擎與分享預覽只讀這份 HTML，所以先把路由的標題、說明、canonical、Open Graph 與結構化資料寫進去，
 * 並在空的 #root 放一段只給不執行 JavaScript 的爬蟲讀的文字（React 掛載時會整段取代）。
 * 瀏覽器換頁後由 src/lib/documentMeta.ts 更新同一組標籤。所有訪客拿到同一份 HTML。
 * 放在 api/_lib/：底線開頭的目錄不算 Vercel 函式（Hobby 方案 12 個已滿）。import 一律寫 .js 副檔名。
 */

export interface PageLink {
  name: string;
  url: string;
}

/** 給不執行 JavaScript 的爬蟲讀的頁面摘要；React 掛載時會取代。 */
export interface PageFallback {
  heading: string;
  /** 已格式化，例如「NT$680」或「NT$321 – NT$645」。 */
  price?: string;
  summary?: string;
  /** 首頁在前，最後一層是頁面本身（不加連結）。 */
  breadcrumbs: Crumb[];
  /** 頁面本文（文章內文、常見問題問答），與頁面實際顯示的內容相同；見 crawler-content.ts。 */
  content?: FallbackBlock[];
  links?: PageLink[];
}

export interface HeadImage {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}

export interface DocumentHead {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: RobotsDirective;
  type: 'website' | 'product' | 'article';
  image?: HeadImage;
  jsonLd?: JsonLd[];
  fallback?: PageFallback;
  /**
   * 頁面的 LCP 圖，預先載入，不等主程式載完才開始下載。字串是單一網址（首頁 /images/...）；
   * 有 srcset 的圖（商品頁主圖）要給同一組 srcset 與 sizes，瀏覽器才會用預載的那張。
   */
  preloadImages?: PreloadImage[];
  /**
   * /products 的商品列表資料（Storefront products.edges 原樣，查詢與前端相同，見 src/lib/productListQuery.ts）。
   * 前端讀到就直接顯示，不必等主程式載完再向 Shopify 抓（2026-12-14）。
   */
  productListEdges?: unknown[];
}

export type PreloadImage = string | { href: string; srcset?: string; sizes?: string };

function preloadImageTag(image: PreloadImage): string {
  const { href, srcset, sizes } = typeof image === 'string' ? { href: image } : image;
  const responsive = srcset ? ` imagesrcset="${escapeHtml(srcset)}"${sizes ? ` imagesizes="${escapeHtml(sizes)}"` : ''}` : '';
  return `<link rel="preload" as="image" href="${escapeHtml(href)}"${responsive} data-route-preload />`;
}

const MANAGED_HEAD_TAGS = [
  /<title>[\s\S]*?<\/title>\s*/gi,
  /<meta\s+name="(?:description|robots|twitter:card|twitter:title|twitter:description|twitter:image)"[^>]*>\s*/gi,
  /<meta\s+property="og:(?:title|description|type|url|image|image:width|image:height|image:alt)"[^>]*>\s*/gi,
  /<link\s+rel="canonical"[^>]*>\s*/gi,
  /<script\s+type="application\/ld\+json"\s+data-seo-jsonld[^>]*>[\s\S]*?<\/script>\s*/gi,
  /<link\s+rel="preload"\s+as="image"[^>]*data-route-preload[^>]*>\s*/gi,
  new RegExp(`<script\\s+type="application/json"\\s+id="${PRODUCT_LIST_DATA_ID}"[^>]*>[\\s\\S]*?</script>\\s*`, 'gi'),
];

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** <script> 內的 JSON 不能關閉元素或開啟註解。 */
export function scriptSafeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function renderHeadTags(head: DocumentHead): string {
  const meta = (attribute: 'name' | 'property', key: string, content?: string | number) =>
    content === undefined || content === '' ? '' : `<meta ${attribute}="${key}" content="${escapeHtml(String(content))}" />`;
  return [
    `<title>${escapeHtml(head.title)}</title>`,
    meta('name', 'description', head.description),
    meta('name', 'robots', head.robots),
    `<link rel="canonical" href="${escapeHtml(head.canonicalUrl)}" />`,
    meta('property', 'og:type', head.type),
    meta('property', 'og:url', head.canonicalUrl),
    meta('property', 'og:title', head.title),
    meta('property', 'og:description', head.description),
    meta('property', 'og:image', head.image?.url),
    meta('property', 'og:image:width', head.image?.width),
    meta('property', 'og:image:height', head.image?.height),
    meta('property', 'og:image:alt', head.image?.alt),
    meta('name', 'twitter:card', head.image ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', head.title),
    meta('name', 'twitter:description', head.description),
    meta('name', 'twitter:image', head.image?.url),
    // 不加 fetchpriority="high"：Vercel 走 HTTP/2 單一連線，高優先的圖會與主程式分頻寬，
    // 正式部署實測反而讓 LCP 變慢（圖要等程式渲染才顯示）。預設優先度仍會提早開始下載（2026-12-01）。
    ...(head.preloadImages ?? []).map(preloadImageTag),
    ...(head.jsonLd ?? []).map((item) => `<script type="application/ld+json" data-seo-jsonld>${scriptSafeJson(item)}</script>`),
    head.productListEdges ? `<script type="application/json" id="${PRODUCT_LIST_DATA_ID}">${scriptSafeJson(head.productListEdges)}</script>` : '',
  ].filter(Boolean).join('\n    ');
}

/** 取代殼層的預設路由標籤；其他 head 元素（字型、圖示、og:site_name 等）不動。 */
export function injectHeadTags(html: string, head: DocumentHead): string {
  const closing = html.search(/<\/head>/i);
  if (closing < 0) throw new Error('Document shell has no </head>.');
  let documentHead = html.slice(0, closing);
  for (const pattern of MANAGED_HEAD_TAGS) documentHead = documentHead.replace(pattern, '');
  return `${documentHead.trimEnd()}\n    ${renderHeadTags(head)}\n  ${html.slice(closing)}`;
}

// 殼層的 #root 是空的；備援內容只會填進這個元素
const EMPTY_ROOT = '<div id="root"></div>';

// 視覺上隱藏：React 掛載時就會取代，顧客不會看到沒有樣式的閃爍，不執行 JavaScript 的爬蟲仍讀得到
const FALLBACK_STYLE = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';

function renderInlines(block: FallbackBlock): string {
  return block.inlines
    .map((inline) => inline.href
      ? `<a href="${escapeHtml(inline.href)}">${escapeHtml(inline.text)}</a>`
      : escapeHtml(inline.text))
    .join('');
}

/** 連續的清單項目合成一個 <ul>；標題用 h2／h3，其餘為段落。 */
export function renderFallbackContent(blocks: FallbackBlock[]): string {
  const parts: string[] = [];
  let inList = false;
  for (const block of blocks) {
    if (block.kind === 'li' && !inList) { parts.push('<ul>'); inList = true; }
    if (block.kind !== 'li' && inList) { parts.push('</ul>'); inList = false; }
    const tag = block.kind === 'li' ? 'li' : block.kind;
    parts.push(`<${tag}>${renderInlines(block)}</${tag}>`);
  }
  if (inList) parts.push('</ul>');
  return `<section>${parts.join('')}</section>`;
}

export function renderPageFallback(fallback: PageFallback): string {
  const link = (item: { name: string; url?: string }) =>
    item.url ? `<a href="${escapeHtml(item.url)}">${escapeHtml(item.name)}</a>` : `<span>${escapeHtml(item.name)}</span>`;
  return [
    `<div data-seo-fallback style="${FALLBACK_STYLE}">`,
    fallback.breadcrumbs.length ? `<nav aria-label="路徑導覽">${fallback.breadcrumbs.map(link).join(' › ')}</nav>` : '',
    `<h1>${escapeHtml(fallback.heading)}</h1>`,
    fallback.price ? `<p>${escapeHtml(fallback.price)}</p>` : '',
    fallback.summary ? `<p>${escapeHtml(fallback.summary)}</p>` : '',
    fallback.content?.length ? renderFallbackContent(fallback.content) : '',
    fallback.links?.length ? `<ul>${fallback.links.map((item) => `<li>${link(item)}</li>`).join('')}</ul>` : '',
    '</div>',
  ].join('');
}

/** 把爬蟲備援內容填進殼層空的 #root；createRoot().render() 掛載時會清掉。 */
export function injectPageFallback(html: string, fallback?: PageFallback): string {
  return fallback && html.includes(EMPTY_ROOT)
    ? html.replace(EMPTY_ROOT, () => `<div id="root">${renderPageFallback(fallback)}</div>`)
    : html;
}

export interface StorefrontOptions {
  domain: string;
  token: string;
  apiVersion: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

type GraphRecord = Record<string, unknown>;
const record = (value: unknown): GraphRecord => (value && typeof value === 'object' ? value as GraphRecord : {});
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const amount = (value: unknown): number => {
  const parsed = Number.parseFloat(text(record(value).amount));
  return Number.isFinite(parsed) ? parsed : 0;
};
const nodes = (value: unknown): GraphRecord[] => {
  const list = record(value).nodes;
  return Array.isArray(list) ? list.map(record) : [];
};
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []);

/** 只讀公開欄位；Shopify 回答失敗或格式不對時 throw，由呼叫端退回路由預設值（不當作商品不存在）。 */
async function storefrontQuery(options: StorefrontOptions, query: string, variables: Record<string, unknown>): Promise<GraphRecord> {
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(options.domain)) throw new Error('Invalid store domain.');
  const response = await (options.fetchImpl ?? fetch)(`https://${options.domain}/api/${options.apiVersion}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': options.token },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(options.timeoutMs ?? 1500),
  });
  const payload = record(await response.json().catch(() => null));
  if (!response.ok || (Array.isArray(payload.errors) && payload.errors.length) || !payload.data) {
    throw new Error('Storefront lookup failed.');
  }
  return record(payload.data);
}

const PRODUCT_FIELDS = `id title handle description vendor productType tags availableForSale
  seo { title description }
  featuredImage { url width height altText }
  images(first: 5) { nodes { url } }
  priceRange { minVariantPrice { amount } }
  variants(first: 50) { nodes { sku availableForSale price { amount } } }
  subtitle: metafield(namespace: "custom", key: "subtitle") { value }
  highlights: metafield(namespace: "custom", key: "highlights") { value }
  lifestyleShowcase: metafield(namespace: "custom", key: "lifestyle_showcase") { value }
  craftDetails: metafield(namespace: "custom", key: "craft_details") { value }
  careInstructions: metafield(namespace: "custom", key: "care_instructions") { value }
  careSpecs: metafield(namespace: "custom", key: "care_specs") { value }`;

export interface ProductSeoRecord extends ProductSeoSource {
  numericId: string;
  handle: string;
  featuredImage?: HeadImage;
  /** 給爬蟲備援內容的較長摘要。 */
  summary: string;
  /** 商品詳情頁籤的文字（副標、特點、特色、細節、說明），給爬蟲備援內容；沒有填寫時為空陣列。 */
  details: FallbackBlock[];
  /** 只有 Merchant Center 商品資料（fetchFeedProducts）會帶：副標、產品特點、使用／洗滌說明。 */
  feedInfo?: Pick<ProductDetails, 'subtitle' | 'highlights' | 'careInstructions'> & {
    /** Shopify 商品規格選項（名稱與全部選項值，依商品設定的順序），用來列出服飾的可選顏色。 */
    options?: ProductOption[];
  };
  /** 只有 Merchant Center 商品資料會帶：care_specs（規格、質地、用途、產地、成分、保存），沒有填寫時為空物件。 */
  careSpecs?: CareSpecFields;
}

export interface ProductOption {
  name: string;
  values: string[];
}

/** Shopify 商品的規格選項（options.optionValues）。 */
export function productOptions(node: GraphRecord): ProductOption[] {
  if (!Array.isArray(node.options)) return [];
  return node.options.map(record).flatMap((option) => {
    const name = text(option.name).trim();
    const values = Array.isArray(option.optionValues) ? option.optionValues.map((value) => text(record(value).name).trim()).filter(Boolean) : [];
    return name && values.length ? [{ name, values }] : [];
  });
}

export interface CareSpecFields {
  volume?: string;
  texture?: string;
  application?: string;
  origin?: string;
  ingredients?: string;
  shelf_life?: string;
}

/** 每個欄位最多取的項目數與單項字數，避免異常內容讓 HTML 過大 */
const MAX_DETAIL_ITEMS = 12;
const MAX_DETAIL_CHARS = 400;
const clip = (value: unknown): string => text(value).replace(/\s+/g, ' ').trim().slice(0, MAX_DETAIL_CHARS);
const metafieldValue = (value: unknown): string => text(record(value).value);
const parseJson = (value: string): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
};

/** list 型 metafield（JSON 字串陣列）；與網站 parseProductHighlights 相同，不是 JSON 時以換行或「|」分隔。 */
function textList(raw: string): string[] {
  if (!raw) return [];
  const parsed = parseJson(raw);
  const items = Array.isArray(parsed) ? parsed : parsed === undefined ? raw.split(/[\n\r|]+/) : [];
  return items.map(clip).filter(Boolean).slice(0, MAX_DETAIL_ITEMS);
}

function cardList(raw: string): Array<{ kind?: unknown; title: string; description: string }> {
  const parsed = raw ? parseJson(raw) : undefined;
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => ({ kind: record(item).kind, title: clip(record(item).title), description: clip(record(item).description) }))
    .filter((item) => item.title || item.description)
    .slice(0, MAX_DETAIL_ITEMS);
}

/** 與網站商品頁（formatShopifyProduct、ShopifyDescriptionViewer）讀同一組 metafield。 */
export function productDetails(node: GraphRecord): ProductDetails {
  return {
    subtitle: clip(metafieldValue(node.subtitle)) || undefined,
    highlights: textList(metafieldValue(node.highlights)),
    sections: cardList(metafieldValue(node.lifestyleShowcase))
      .map(({ kind, title, description }) => ({ kind: kind === 'feature' ? 'feature' as const : 'usage' as const, title, description })),
    crafts: cardList(metafieldValue(node.craftDetails)).map(({ title, description }) => ({ title, description })),
    careInstructions: textList(metafieldValue(node.careInstructions)),
    careInstructionsTitle: careInstructionsTitle(specProduct(node)),
    specs: productSpecSection(specProduct(node), careSpecFields(node)),
  };
}

/** 與商品頁傳給 ShopifyDescriptionViewer 的類別、標籤與品牌相同。 */
function specProduct(node: GraphRecord): SpecProduct {
  const productName = text(node.title);
  const productType = text(node.productType);
  const tags = strings(node.tags);
  return {
    productName,
    category: productType || tags[0] || '女性護理',
    tags,
    vendor: resolveDisplayVendor({ productType, name: productName, vendor: text(node.vendor) }),
  };
}

/** 與網站商品頁的 formatShopifyProduct 相同欄位對應，讓伺服器與瀏覽器算出相同的 head。 */
export function toProductSeoRecord(node: GraphRecord): ProductSeoRecord | null {
  const numericId = text(node.id).match(/^gid:\/\/shopify\/Product\/(\d{1,20})$/)?.[1];
  const name = text(node.title);
  if (!numericId || !name) return null;
  const tags = strings(node.tags);
  const handle = text(node.handle);
  // 內部驗收商品在網站上視同不存在
  if (hasTestProductMarker([name, handle, text(node.vendor), ...tags])) return null;
  const seo = record(node.seo);
  const featured = record(node.featuredImage);
  const images = nodes(node.images).map((image) => ({ url: text(image.url) })).filter((image) => image.url);
  const description = text(node.description);
  return {
    id: text(node.id),
    numericId,
    handle,
    name,
    description,
    seoTitle: text(seo.title).trim() || undefined,
    seoDescription: text(seo.description).trim() || undefined,
    price: amount(record(node.priceRange).minVariantPrice),
    image: images[0]?.url,
    images,
    vendor: text(node.vendor),
    productType: text(node.productType),
    tags,
    availableForSale: node.availableForSale !== false,
    variants: nodes(node.variants).map((variant) => {
      // 只有 Merchant Center 商品資料的查詢會取 selectedOptions（用來標示預設規格的顏色）
      const selectedOptions = Array.isArray(variant.selectedOptions)
        ? variant.selectedOptions.map(record).map((option) => ({ name: text(option.name), value: text(option.value) })).filter((option) => option.name && option.value)
        : undefined;
      return {
        sku: text(variant.sku),
        availableForSale: variant.availableForSale !== false,
        price: amount(variant.price),
        ...(selectedOptions?.length ? { selectedOptions } : {}),
      };
    }),
    featuredImage: text(featured.url).startsWith('https://')
      ? {
          url: text(featured.url),
          width: typeof featured.width === 'number' ? featured.width : undefined,
          height: typeof featured.height === 'number' ? featured.height : undefined,
          alt: text(featured.altText) || name,
        }
      : undefined,
    summary: summarizeText(description, 300),
    details: productFallbackBlocks(productDetails(node)),
  };
}

/** 依數字 ID 或 handle 查商品。商品不存在（或是內部驗收商品）回傳 null；不確定時 throw。 */
export async function fetchProductSeo(
  ref: { id: string } | { handle: string },
  options: StorefrontOptions,
): Promise<ProductSeoRecord | null> {
  const byId = 'id' in ref;
  if (byId && !/^\d{1,20}$/.test(ref.id)) return null;
  const data = await storefrontQuery(
    options,
    byId
      ? `query ProductSeo($id: ID!) { product(id: $id) { ${PRODUCT_FIELDS} } }`
      : `query ProductSeoByHandle($handle: String!) { product(handle: $handle) { ${PRODUCT_FIELDS} } }`,
    byId ? { id: `gid://shopify/Product/${ref.id}` } : { handle: ref.handle },
  );
  if (!('product' in data)) throw new Error('Storefront lookup failed.');
  return data.product ? toProductSeoRecord(record(data.product)) : null;
}

export interface ArticleSeoRecord extends ArticleSeoSource {
  tags: string[];
  /** 只有 `withContent` 時才有：文章本文 HTML（給爬蟲備援內容用） */
  contentHtml?: string;
}

/**
 * 帶公開標籤的 Shopify 文章（與文章頁相同，取前 50 篇）。Shopify 失敗時 throw。
 * `withContent`：一併取本文。Storefront 的 articles 查詢不支援以 handle 篩選，所以文章頁一次取全部本文
 * （2026-12-01 實測 14 篇 gzip 約 32 KB、0.4 秒，與原本不取本文的查詢同一次來回）。
 */
export async function fetchPublicArticles(
  options: StorefrontOptions,
  { withContent = false }: { withContent?: boolean } = {},
): Promise<ArticleSeoRecord[]> {
  const data = await storefrontQuery(
    options,
    `query SeoArticles($first: Int!) { articles(first: $first) { nodes { title handle excerpt publishedAt seo { title description } image { url altText } tags${withContent ? ' contentHtml' : ''} } } }`,
    { first: 50 },
  );
  if (!('articles' in data)) throw new Error('Storefront lookup failed.');
  return nodes(data.articles).flatMap((node) => {
    const tags = strings(node.tags);
    const title = text(node.title);
    const handle = text(node.handle);
    if (!title || !handle || !hasPublicArticleTag(tags)) return [];
    const seo = record(node.seo);
    const image = record(node.image);
    return [{
      title,
      handle,
      excerpt: text(node.excerpt),
      publishedAt: text(node.publishedAt) || undefined,
      seoTitle: text(seo.title).trim() || undefined,
      seoDescription: text(seo.description).trim() || undefined,
      image: text(image.url) ? { url: text(image.url), altText: text(image.altText) } : null,
      tags,
      ...(withContent ? { contentHtml: text(node.contentHtml) } : {}),
    }];
  });
}

/**
 * Merchant Center 商品資料用：圖片與規格比商品頁 head 多取；商品詳情只取副標、特點、規格與使用／洗滌說明
 * （特色與細節卡的文字是配合圖片寫的，例如「可由細節圖查看」，不適合放進只有文字的商品說明）。
 */
const FEED_PRODUCT_FIELDS = `id title handle description vendor productType tags availableForSale
  featuredImage { url width height altText }
  images(first: 10) { nodes { url } }
  priceRange { minVariantPrice { amount } }
  variants(first: 100) { nodes { sku availableForSale price { amount } selectedOptions { name value } } }
  options { name optionValues { name } }
  subtitle: metafield(namespace: "custom", key: "subtitle") { value }
  highlights: metafield(namespace: "custom", key: "highlights") { value }
  careInstructions: metafield(namespace: "custom", key: "care_instructions") { value }
  careSpecs: metafield(namespace: "custom", key: "care_specs") { value }`;
/** 成分表可能比一般詳情長，單項上限放寬。 */
const MAX_SPEC_CHARS = 1500;
const CARE_SPEC_KEYS = ['volume', 'texture', 'application', 'origin', 'ingredients', 'shelf_life'] as const;

/** care_specs（JSON 物件）；不是物件或沒有填寫時回傳空物件。 */
export function careSpecFields(node: GraphRecord): CareSpecFields {
  const raw = metafieldValue(node.careSpecs);
  const parsed = record(raw ? parseJson(raw) : undefined);
  const specs: CareSpecFields = {};
  for (const key of CARE_SPEC_KEYS) {
    const value = text(parsed[key]).replace(/\s+/g, ' ').trim().slice(0, MAX_SPEC_CHARS);
    if (value) specs[key] = value;
  }
  return specs;
}
const FEED_PAGE_SIZE = 100;
const FEED_MAX_PAGES = 4;

/**
 * 全部公開商品（排除內部驗收商品），依 Shopify 預設順序分頁讀取。
 * 任何一頁失敗、或超過分頁上限仍有下一頁時 throw，不回傳不完整的清單（呼叫端回 503，Merchant Center 保留上一版）。
 */
export async function fetchFeedProducts(options: StorefrontOptions): Promise<ProductSeoRecord[]> {
  const products: ProductSeoRecord[] = [];
  let after: string | null = null;
  for (let page = 0; ; page += 1) {
    if (page >= FEED_MAX_PAGES) throw new Error('Product feed exceeds the page limit.');
    const data = await storefrontQuery(
      options,
      `query FeedProducts($first: Int!, $after: String) { products(first: $first, after: $after) { nodes { ${FEED_PRODUCT_FIELDS} } pageInfo { hasNextPage endCursor } } }`,
      { first: FEED_PAGE_SIZE, after },
    );
    if (!('products' in data)) throw new Error('Storefront lookup failed.');
    for (const node of nodes(data.products)) {
      const product = toProductSeoRecord(node);
      if (!product) continue;
      const { subtitle, highlights, careInstructions } = productDetails(node);
      products.push({ ...product, feedInfo: { subtitle, highlights, careInstructions, options: productOptions(node) }, careSpecs: careSpecFields(node) });
    }
    const pageInfo = record(record(data.products).pageInfo);
    if (pageInfo.hasNextPage !== true) return products;
    if (!text(pageInfo.endCursor)) throw new Error('Storefront lookup failed.');
    after = text(pageInfo.endCursor);
  }
}

export interface ListingProduct {
  numericId: string;
  name: string;
  productType?: string;
  tags: string[];
  /** 以下只有 `details` 時才有（精選商品頁備援內容用）；availableForSale 在 `firstImage` 時也有 */
  availableForSale?: boolean;
  /** 第一張商品圖（`firstImage` 時才有，與商品卡相同：列表頁預先載入第一張卡片圖用） */
  image?: string;
  price?: number;
  description?: string;
  /** Shopify custom.subtitle（商品卡的一行重點，`details` 時才有） */
  subtitle?: string;
}

/**
 * 列表頁與首頁備援內容的商品連結：一次輕量查詢（只取名稱與分類欄位），排除內部驗收商品。
 * `details`：另取可售狀態、最低價、說明與副標（由 cardSummary 取商品卡同樣的一行重點：有副標用副標，沒有用說明第一句）（精選商品頁，2026-12-10 加入；副標 2026-12-22）。
 */
/**
 * /products 要內嵌的商品列表：與前端 loadProductList 同一個查詢與變數，回傳 products.edges 原樣，
 * 由前端用同一個轉換函式處理（src/lib/productListPrefetch.ts）。格式不對時丟出錯誤，呼叫端不內嵌。
 */
export async function fetchProductListEdges(options: StorefrontOptions): Promise<unknown[]> {
  const data = await storefrontQuery(options, productsQuery(LIST_PRODUCT_FRAGMENT), { ...PRODUCT_LIST_VARIABLES });
  const edges = record(data.products).edges;
  if (!Array.isArray(edges) || !edges.every((edge) => record(edge).node && typeof record(edge).node === 'object')) {
    throw new Error('Storefront product list has an unexpected shape.');
  }
  return edges;
}

export async function fetchListingProducts(
  options: StorefrontOptions,
  first = 60,
  { details = false, firstImage = false }: { details?: boolean; firstImage?: boolean } = {},
): Promise<ListingProduct[]> {
  const extra = [
    details || firstImage ? ' availableForSale' : '',
    details ? ' priceRange { minVariantPrice { amount } } description subtitle: metafield(namespace: "custom", key: "subtitle") { value }' : '',
    firstImage ? ' images(first: 1) { nodes { url } }' : '',
  ].join('');
  const data = await storefrontQuery(
    options,
    `query SeoListing($first: Int!) { products(first: $first, sortKey: BEST_SELLING) { nodes { id title handle vendor productType tags${extra} } } }`,
    { first },
  );
  if (!('products' in data)) throw new Error('Storefront lookup failed.');
  return nodes(data.products).flatMap((node) => {
    const numericId = text(node.id).match(/^gid:\/\/shopify\/Product\/(\d{1,20})$/)?.[1];
    const name = text(node.title).trim();
    const tags = strings(node.tags);
    if (!numericId || !name || hasTestProductMarker([name, text(node.handle), text(node.vendor), ...tags])) return [];
    const image = firstImage ? text(nodes(node.images)[0]?.url) : '';
    const imageField = image.startsWith('https://') ? { image } : {};
    if (!details) {
      return [{
        numericId,
        name,
        productType: text(node.productType),
        tags,
        ...(firstImage ? { availableForSale: node.availableForSale !== false, ...imageField } : {}),
      }];
    }
    const amount = Number(text(record(record(node.priceRange).minVariantPrice).amount));
    return [{
      numericId,
      name,
      productType: text(node.productType),
      tags,
      availableForSale: node.availableForSale !== false,
      ...(Number.isFinite(amount) && amount > 0 ? { price: amount } : {}),
      description: text(node.description).replace(/\s+/g, ' ').trim(),
      subtitle: text(record(node.subtitle).value).replace(/\s+/g, ' ').trim(),
      ...imageField,
    }];
  });
}
