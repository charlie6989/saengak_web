/**
 * Shopify CDN 圖片尺寸參數。
 *
 * 商品相簿有 4167px 原始檔，直接載入會讓商品頁縮圖空白數秒（2026-10-18 實測一頁約 3.9 MB）。
 * Shopify CDN 支援 `width` 參數依需求縮圖；非 Shopify 的網址（本站 /images、data: 等）原樣回傳。
 */
const SHOPIFY_IMAGE_HOST = /(^|\.)cdn\.shopify\.com$|\.myshopify\.com$/i;

export function shopifyImageUrl(url: string | undefined | null, width: number): string {
  if (!url) return '';
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!SHOPIFY_IMAGE_HOST.test(parsed.hostname)) return url;
  parsed.searchParams.set('width', String(Math.round(width)));
  return parsed.toString();
}

/**
 * 商品頁主圖的尺寸（src/pages/product/page.tsx）。middleware.ts 在商品頁 HTML 預先載入同一組 srcset，
 * 兩邊必須一致，瀏覽器才會用預載的那張，不會重下一次（2026-12-13）。
 */
export const PRODUCT_MAIN_IMAGE_WIDTHS = [600, 900, 1200] as const;
export const PRODUCT_MAIN_IMAGE_SIZES = '(min-width: 1024px) 50vw, 100vw';

export function productMainImageSrc(url: string | undefined | null): string {
  return shopifyImageUrl(url, 1200);
}

export function productMainImageSrcSet(url: string | undefined | null): string {
  if (!url) return '';
  return PRODUCT_MAIN_IMAGE_WIDTHS.map((width) => `${shopifyImageUrl(url, width)} ${width}w`).join(', ');
}

/** 商品卡圖片寬度（src/components/feature/ProductCard.tsx）；middleware.ts 預先載入列表第一張卡片圖時用同一個寬度。 */
export const PRODUCT_CARD_IMAGE_WIDTH = 600;
