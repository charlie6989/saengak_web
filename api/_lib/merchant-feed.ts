import { isProductSoldOut, pickInitialVariant } from '../../src/domain/algorithms.js';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '../../src/lib/seo.js';
import { productBrand, productCanonicalUrl } from '../../src/lib/structuredData.js';
import type { CareSpecFields, ProductSeoRecord } from './document-head.js';

/**
 * Google Merchant Center 商品資料（RSS 2.0 + g: 命名空間），網址 /merchant-feed.xml。
 * 每個商品一筆，不拆規格：商品頁沒有規格網址，Google 檢查的是商品頁預設規格（pickInitialVariant）的價格與庫存。
 * 運費與退貨政策設在 Merchant Center 帳戶，不寫在這裡。
 * 規格沒有條碼（Shopify barcode 皆空白），所以標示 identifier_exists = no。
 * 名稱與說明只用 Shopify 已填的內容組合（2026-12-04）：名稱加上副標裡名稱沒有的詞；
 * 說明依序為商品說明、產品特點、規格（care_specs）、使用與保養，不另寫文案。
 */

const TITLE_MAX = 150;
const DESCRIPTION_MAX = 5000;
const ADDITIONAL_IMAGES_MAX = 10;

// XML 1.0 不允許的控制字元
// eslint-disable-next-line no-control-regex
const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g;

const escapeXml = (value: string): string =>
  value
    .replace(INVALID_XML_CHARS, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const flatten = (value: string | undefined): string => (value || '').replace(/\s+/g, ' ').trim();
const clip = (value: string, max: number): string => (value.length > max ? `${value.slice(0, max - 1)}…` : value);

/** 去掉句尾標點，讓多項內容可以用「；」串成一句。 */
const sentence = (value: string): string => flatten(value).replace(/[。；;，,.\s]+$/u, '');

const SPEC_LABELS: Array<[keyof CareSpecFields, string]> = [
  ['volume', '規格'],
  ['texture', '質地／材質'],
  ['application', '用途'],
  ['origin', '產地'],
  ['ingredients', '成分'],
  ['shelf_life', '保存與更換'],
];

/** 商品名稱，後面接副標（以「｜」分隔）裡名稱還沒有的詞，例如「雲朵純棉中腰三角褲 純棉雙層底襠 蝴蝶結腰頭」。 */
export function feedTitle(name: string, subtitle?: string): string {
  const base = flatten(name);
  const extras = flatten(subtitle)
    .split(/\s*[｜|]\s*/)
    .map(flatten)
    .filter((part) => part && !base.includes(part));
  return clip([base, ...new Set(extras)].join(' '), TITLE_MAX);
}

/** 商品說明 → 產品特點（說明裡已有的句子不重複）→ 規格 → 使用與保養。 */
export function feedDescription(product: ProductSeoRecord, fallback: string): string {
  const base = flatten(product.description) || flatten(product.seoDescription) || fallback;
  const info = product.feedInfo;
  const highlights = (info?.highlights ?? []).map(sentence).filter((item) => item && !base.includes(item));
  const specs = SPEC_LABELS
    .map(([key, label]) => [label, sentence(product.careSpecs?.[key] ?? '')] as const)
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}：${value}`);
  const care = (info?.careInstructions ?? []).map(sentence).filter(Boolean);
  const parts = [
    base,
    highlights.length ? `產品特點：${highlights.join('；')}。` : '',
    specs.length ? `${specs.join('。')}。` : '',
    care.length ? `使用與保養：${care.join('；')}。` : '',
  ];
  return clip(parts.filter(Boolean).join(' '), DESCRIPTION_MAX);
}

/** Merchant Center 價格格式：「99 TWD」；有小數時保留兩位。 */
export function formatFeedPrice(price: number): string {
  return `${Number.isInteger(price) ? price : price.toFixed(2)} TWD`;
}

export interface MerchantFeedItem {
  id: string;
  title: string;
  description: string;
  link: string;
  imageLink: string;
  additionalImageLinks: string[];
  availability: 'in_stock' | 'out_of_stock';
  price: string;
  brand: string;
  productType?: string;
  mpn?: string;
}

/** 沒有網址、名稱、圖片或價格的商品不列入（Google 會拒登，也不會出現在商品頁結構化資料）。 */
export function merchantFeedItem(product: ProductSeoRecord): MerchantFeedItem | null {
  const link = productCanonicalUrl(product.id);
  const title = flatten(product.name);
  const imageUrls = [product.featuredImage?.url, ...(product.images ?? []).map((image) => image.url)]
    .filter((url): url is string => Boolean(url && url.startsWith('https://')));
  const uniqueImages = [...new Set(imageUrls)];
  const variants = product.variants ?? [];
  const initialPrice = pickInitialVariant(variants)?.price;
  const price = initialPrice && initialPrice > 0 ? initialPrice : product.price;
  if (!link || !title || !uniqueImages.length || !(price > 0)) return null;

  const skus = variants.map((variant) => variant.sku).filter(Boolean) as string[];
  return {
    id: product.numericId,
    title: feedTitle(title, product.feedInfo?.subtitle),
    description: feedDescription(product, title),
    link,
    imageLink: uniqueImages[0],
    additionalImageLinks: uniqueImages.slice(1, 1 + ADDITIONAL_IMAGES_MAX),
    availability: isProductSoldOut(product) ? 'out_of_stock' : 'in_stock',
    price: formatFeedPrice(price),
    brand: productBrand(product),
    productType: flatten(product.productType) || undefined,
    // 多規格商品的 SKU 各不相同，商品層級只在單一規格時標示
    mpn: skus.length === 1 ? skus[0] : undefined,
  };
}

function renderItem(item: MerchantFeedItem): string {
  const field = (name: string, value: string | undefined) => (value ? `      <g:${name}>${escapeXml(value)}</g:${name}>\n` : '');
  return `    <item>
${field('id', item.id)}${field('title', item.title)}${field('description', item.description)}${field('link', item.link)}${field('image_link', item.imageLink)}${item.additionalImageLinks.map((url) => field('additional_image_link', url)).join('')}${field('availability', item.availability)}${field('price', item.price)}${field('brand', item.brand)}${field('condition', 'new')}${field('identifier_exists', 'no')}${field('mpn', item.mpn)}${field('product_type', item.productType)}    </item>
`;
}

export function merchantFeedItems(products: ProductSeoRecord[]): MerchantFeedItem[] {
  return products.map(merchantFeedItem).filter((item): item is MerchantFeedItem => item !== null);
}

export function renderMerchantFeed(items: MerchantFeedItem[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(`${SITE_URL}/`)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
${items.map(renderItem).join('')}  </channel>
</rss>
`;
}
