/**
 * /llms.txt：給 AI 搜尋與大型語言模型讀的網站導覽（格式依 https://llmstxt.org）。
 * 與 sitemap.xml 一起在 vite build 時產生（vite.config.ts 的 sitemapPlugin），商品與文章清單每次部署更新。
 *
 * 只放網站上已公開、已審過的文字：品牌介紹、路由表（src/lib/seo.ts）的頁面說明、照護分類說明、
 * 商品名稱、文章標題與 SEO 說明，以及程式預設的運費。不要另寫網站上沒有的宣稱。
 */

import { CARE_PILLARS } from '../content/carePillars.js';
import { publicArticleSet } from '../content/curatedArticles.js';
import { promotionFirstOrderText } from '../content/promotionGuide.js';
import { siteContent } from '../content/site.js';
import { seoForLocation } from '../lib/seo.js';
import { parseFirstOrderOffer, type FirstOrderOffer } from './firstOrderOffer.js';
import { normalizeLegacyStorefrontCopy } from './storefrontCopy.js';
import { formatTwd, freeShippingRule, resolveShippingMethods, shippingFeeSummary } from './shippingMethods.js';
import type { SitemapProduct } from './sitemap.js';
import { CATEGORY_PATHS } from './sitemap.js';

const SITE_URL = 'https://lucissicare.com';

export interface LlmsArticle {
  handle: string;
  title?: string;
  excerpt?: string;
  seoTitle?: string;
  seoDescription?: string;
}

const ARTICLE_HANDLE = /^[a-z0-9][a-z0-9-]{0,99}$/;
const numericProductId = (gid: string): string | undefined => gid.match(/^gid:\/\/shopify\/Product\/(\d{1,20})$/)?.[1];

/** Markdown 連結文字裡的方括號與換行會破壞格式 */
const linkText = (value: string) => value.replace(/[[\]\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim();

function pageLine(path: string, name?: string): string {
  const route = seoForLocation(path);
  return `- [${linkText(name ?? route.heading)}](${SITE_URL}${path}): ${oneLine(route.description)}`;
}

/** 與網站相同：有公開的 Shopify 文章時只列它們，否則（含讀取失敗）列站內精選文章。 */
export function llmsArticles(shopifyArticles: LlmsArticle[] | null): LlmsArticle[] {
  const seen = new Set<string>();
  return publicArticleSet(shopifyArticles).flatMap((article) => {
    if (!ARTICLE_HANDLE.test(article.handle) || seen.has(article.handle)) return [];
    seen.add(article.handle);
    return [article];
  });
}

/**
 * 首單免運目前是否開放：建置時讀正式站的公開 API（與前台相同來源，建置環境不需要 Admin 金鑰）。
 * 讀取失敗時丟出錯誤，由建置外掛警告並略過這一行。停用折扣後要重新部署，llms.txt 才會移除。
 */
export async function fetchLiveFirstOrderOffer(fetchImpl: typeof fetch = fetch): Promise<FirstOrderOffer | null> {
  const response = await fetchImpl(`${SITE_URL}/api/shopify/discounts`, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parseFirstOrderOffer(((await response.json()) as { firstOrderOffer?: unknown } | null)?.firstOrderOffer);
}

export function renderLlmsTxt(products: SitemapProduct[], articles: LlmsArticle[], firstOrderOffer: FirstOrderOffer | null = null): string {
  const home = seoForLocation('/');
  const shipping = resolveShippingMethods({ pickupEnabled: true });

  const pillarLines = CARE_PILLARS.map((pillar, index) =>
    `- [${linkText(pillar.name)}](${SITE_URL}${CATEGORY_PATHS[index]}): ${oneLine(pillar.description)}`);

  const productLines = products.flatMap((product) => {
    const id = numericProductId(product.id);
    const name = normalizeLegacyStorefrontCopy(product.title ?? '');
    return id && name ? [`- [${linkText(name)}](${SITE_URL}/product/${id})`] : [];
  });

  const articleLines = articles.map((article) => {
    const title = normalizeLegacyStorefrontCopy(article.seoTitle?.trim() || article.title || article.handle);
    const description = normalizeLegacyStorefrontCopy(article.seoDescription?.trim() || article.excerpt || '');
    return `- [${linkText(title)}](${SITE_URL}/blog/${article.handle})${description ? `: ${oneLine(description)}` : ''}`;
  });

  return [
    '# LUCISSI CARE',
    '',
    `> ${oneLine(home.description)}`,
    '',
    `網站 ${SITE_URL}，繁體中文（台灣），以新台幣計價，由${siteContent.legalName}經營。商品頁與文章頁的內容以網站為準；LUCISSI Talk 的文章附查核來源，屬一般資訊，不能替代個別醫療評估。`,
    '',
    '## 照護分類',
    '',
    pageLine('/products', '全部商品'),
    ...pillarLines,
    '',
    '## 商品',
    '',
    ...(productLines.length ? productLines : [`- [全部商品](${SITE_URL}/products)`]),
    '',
    '## LUCISSI Talk 文章',
    '',
    pageLine('/community', 'LUCISSI Talk'),
    ...articleLines,
    '',
    '## 購物說明',
    '',
    `- 運費：${shippingFeeSummary(shipping)}；${freeShippingRule(shipping)}。`,
    ...(firstOrderOffer ? [`- 首單免運：${promotionFirstOrderText(firstOrderOffer.minSpend)}`] : []),
    pageLine('/faq'),
    pageLine('/return-policy'),
    pageLine('/customer-service'),
    pageLine('/promotion'),
    '',
    '## 關於',
    '',
    pageLine('/about'),
    pageLine('/privacy'),
    pageLine('/terms'),
    '',
  ].join('\n');
}
