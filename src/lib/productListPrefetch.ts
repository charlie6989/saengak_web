import { getShopifyProducts, productsFromEdges, type ShopifyProduct } from './shopify';
import { PRODUCT_LIST_DATA_ID, PRODUCT_LIST_FIRST } from './productListQuery';

/**
 * 商品列表頁（/products、/search）一進站就先向 Shopify 抓商品（2026-12-01）。
 *
 * 原本要等主程式、頁面分塊都載完，頁面 effect 才發請求（正式站第 3.4 秒才開始，第一次載入 LCP 4.7 秒）。
 * main.tsx 在畫面渲染前呼叫 startProductListPrefetch，頁面再用 takeProductListPrefetch 接手同一個請求。
 * 預抓結果只用一次：之後站內換頁回到列表頁會重新抓，避免拿到過時的庫存。
 *
 * 2026-12-14：伺服器（middleware.ts）把同一份查詢結果內嵌在 /products 的 HTML，
 * 有內嵌資料時直接使用，不再等主程式載完後才向 Shopify 發請求。讀不到或格式不對時照舊向 Shopify 抓。
 */

export { PRODUCT_LIST_FIRST };

const PREFETCH_PATHS = new Set(['/products', '/search']);

let pending: Promise<ShopifyProduct[]> | null = null;

/** 列表頁只取卡片需要的欄位（`fields: 'list'`）；商品頁專用欄位不在結果裡。 */
export function loadProductList(): Promise<ShopifyProduct[]> {
  return getShopifyProducts({ first: PRODUCT_LIST_FIRST, fields: 'list' });
}

/**
 * 取出伺服器內嵌的列表資料（Storefront products.edges 原樣），轉成與 loadProductList 相同的商品。
 * 只讀一次：讀完就移除元素，之後站內換頁回到列表頁會重新向 Shopify 抓。
 */
export function readInlineProductList(doc: Document | undefined = typeof document === 'undefined' ? undefined : document): ShopifyProduct[] | null {
  const element = doc?.getElementById(PRODUCT_LIST_DATA_ID);
  if (!element) return null;
  element.remove();
  try {
    const edges: unknown = JSON.parse(element.textContent || '');
    if (!Array.isArray(edges) || !edges.every((edge) => edge && typeof edge === 'object' && 'node' in edge)) return null;
    return productsFromEdges(edges as { node: unknown }[]);
  } catch {
    return null;
  }
}

export function startProductListPrefetch(pathname: string): void {
  if (pending) return;
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (!PREFETCH_PATHS.has(normalized)) return;

  const inline = readInlineProductList();
  if (inline) {
    pending = Promise.resolve(inline);
    return;
  }
  pending = loadProductList();
  // 頁面接手時才處理錯誤；在那之前不要變成未處理的 rejection。
  pending.catch(() => undefined);
}

/**
 * 取得預抓結果（若有）並清掉。預抓失敗時改抓一次，不直接顯示讀取失敗。
 * 沒有預抓時回傳 null，由頁面自己抓。
 */
export function takeProductListPrefetch(): Promise<ShopifyProduct[]> | null {
  const prefetched = pending;
  pending = null;
  if (!prefetched) return null;
  return prefetched.catch(() => loadProductList());
}
