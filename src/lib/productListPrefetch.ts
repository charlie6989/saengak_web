import { getShopifyProducts, type ShopifyProduct } from './shopify';

/**
 * 商品列表頁（/products、/search）一進站就先向 Shopify 抓商品（2026-12-01）。
 *
 * 原本要等主程式、頁面分塊都載完，頁面 effect 才發請求（正式站第 3.4 秒才開始，第一次載入 LCP 4.7 秒）。
 * main.tsx 在畫面渲染前呼叫 startProductListPrefetch，頁面再用 takeProductListPrefetch 接手同一個請求。
 * 預抓結果只用一次：之後站內換頁回到列表頁會重新抓，避免拿到過時的庫存。
 */

/** 列表頁一次載入的商品數，頁面與預抓必須一致。 */
export const PRODUCT_LIST_FIRST = 100;

const PREFETCH_PATHS = new Set(['/products', '/search']);

let pending: Promise<ShopifyProduct[]> | null = null;

/** 列表頁只取卡片需要的欄位（`fields: 'list'`）；商品頁專用欄位不在結果裡。 */
export function loadProductList(): Promise<ShopifyProduct[]> {
  return getShopifyProducts({ first: PRODUCT_LIST_FIRST, fields: 'list' });
}

export function startProductListPrefetch(pathname: string): void {
  if (pending) return;
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (!PREFETCH_PATHS.has(normalized)) return;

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
