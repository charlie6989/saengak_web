import { isNonSaengakOwnBrandProduct, resolveDisplayVendor } from '../lib/brandOwnership.js';

/** Shopify custom.care_specs 的欄位。 */
export interface CareSpecValues {
  volume?: string;
  texture?: string;
  application?: string;
  origin?: string;
  ingredients?: string;
  shelf_life?: string;
}

/** 商品頁商品詳情（ShopifyDescriptionViewer）用來挑內容模板的欄位。 */
export interface SpecProduct {
  productName: string;
  /** 商品頁傳入的類別：productType，沒有時用第一個標籤，再沒有時為「女性護理」。 */
  category: string;
  tags: string[];
  /** 商品頁傳入的顯示用品牌（已經過 resolveDisplayVendor）。 */
  vendor?: string;
}

export interface SpecRow {
  label: string;
  value: string;
}

/** 服飾／內著類商品：顯示版型與尺碼，不顯示規格卡。除毛刀、護衣袋、凝膠等用品排除在外。 */
export function isApparelProduct({ productName, category, tags }: SpecProduct): boolean {
  const combined = `${category} ${tags.join(' ')} ${productName}`.toLowerCase();
  if (/收納|剃毛|護衣|洗衣|清洗袋|除毛|刮毛|凝膠|噴霧|濕巾|清潔露|慕斯/.test(combined)) return false;
  return /內褲|生理褲|內著|睡衣|內衣|服飾|衣服|衣物|underwear|apparel/.test(combined);
}

function brandCandidate({ productName, category, tags, vendor }: SpecProduct) {
  return { productType: category, title: productName, tags, vendor };
}

/** 商品頁「品牌」相關欄位用的品牌名稱；非自有品類且沒有合法 vendor 時為空字串。 */
export function specDisplayVendor(product: SpecProduct): string {
  return resolveDisplayVendor(brandCandidate(product), { allowSaengakFallbackForOwnBrand: false });
}

/** 非服飾、非 SAENGAK 自有保養品類的配件（除毛刀、護衣袋、收納包等），用通用商品規格卡。 */
export function isGenericAccessoryProduct(product: SpecProduct): boolean {
  return !isApparelProduct(product)
    && (isNonSaengakOwnBrandProduct(brandCandidate(product)) || /收納|剃毛器/.test(`${product.category} ${product.productName}`));
}

/** 使用／洗滌說明區塊的標題：服飾是洗滌與保養，其他商品是使用方式與保存。 */
export function careInstructionsTitle(product: SpecProduct): string {
  return isApparelProduct(product) ? '洗滌與保養說明 (Care Instructions)' : '使用方式與保存注意事項 (Usage & Storage)';
}

/** 規格卡（服飾以外的商品）的標題。 */
export function specCardTitle(product: SpecProduct): string {
  return isGenericAccessoryProduct(product) ? '商品規格卡 (Product Specifications)' : '護理規格與成分參數卡 (Specifications)';
}

/** 規格卡只列出有實際資料的欄位。容量或包裝單位沒有填寫時，只採用品名括號內標示，例如「(150ml)」。 */
export function specCardRows(product: SpecProduct, careSpecs: CareSpecValues | undefined): SpecRow[] {
  const unitFromName = product.productName.match(/\(([^)]+)\)/)?.[1] ?? '';
  const rows = isGenericAccessoryProduct(product)
    ? [
      { label: '規格／包裝 (Specification)', value: careSpecs?.volume || unitFromName },
      { label: '材質／款式 (Material)', value: careSpecs?.texture },
      { label: '適用對象／用途 (Application)', value: careSpecs?.application },
      { label: '品牌／來源 (Brand)', value: specDisplayVendor(product) },
      { label: '產地 (Origin)', value: careSpecs?.origin },
      { label: '保存／保固注意事項', value: careSpecs?.shelf_life },
    ]
    : [
      { label: '規格容量／單位 (Volume)', value: careSpecs?.volume || unitFromName },
      { label: '主要劑型 (Texture)', value: careSpecs?.texture },
      { label: '適用對象／部位 (Application)', value: careSpecs?.application },
      { label: '製造產地 (Origin)', value: careSpecs?.origin },
      { label: '主要成分 (Ingredients)', value: careSpecs?.ingredients },
      { label: '保存期限 (Shelf Life)', value: careSpecs?.shelf_life },
    ];
  return rows.filter((row): row is SpecRow => Boolean(row.value));
}

/**
 * 商品頁上由 care_specs 顯示的規格：服飾列在「基本商品資訊」的材質與製造國別，其他商品是規格卡。
 * 給爬蟲備援內容用；只列實際填寫的值（商品頁在產地未填時顯示的「請見商品包裝標示」不列）。
 * care_specs 一欄都沒填時不輸出：只剩品牌或品名括號單位的規格卡，對爬蟲沒有新資訊。
 */
export function productSpecSection(product: SpecProduct, careSpecs: CareSpecValues | undefined): { title: string; rows: SpecRow[] } | undefined {
  if (!careSpecs || !Object.values(careSpecs).some(Boolean)) return undefined;
  if (isApparelProduct(product)) {
    const rows = [
      { label: '材質 (Material)', value: careSpecs?.texture },
      { label: '製造國別 (Origin)', value: careSpecs?.origin },
    ].filter((row): row is SpecRow => Boolean(row.value));
    return rows.length ? { title: '基本商品資訊 (Product Details)', rows } : undefined;
  }
  const rows = specCardRows(product, careSpecs);
  return rows.length ? { title: specCardTitle(product), rows } : undefined;
}
