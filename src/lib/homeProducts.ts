import { getShopifyProducts, type ShopifyProduct } from './shopify';

/**
 * 首頁「精選商品」（ProductSection）與「私密保養」（SolutionSection）同時掛載，原本各發一次相同的
 * `getShopifyProducts({ first: 50 })`（2026-12-01 正式站量到兩個完全相同的請求）。改為共用進行中的同一個請求。
 * 請求結束就清掉，之後回到首頁會重新抓，不會拿到過時的庫存。兩邊只讀不改回傳的陣列。
 * 兩區只顯示商品卡片，改用精簡欄位（`fields: 'list'`，2026-12-05）：精簡欄位含 SolutionSection 要的
 * subtitle、promotionBadge。回傳的商品沒有商品頁專用欄位，不可拿去顯示商品頁。
 */
export const HOME_PRODUCTS_FIRST = 50;

let inflight: Promise<ShopifyProduct[]> | null = null;

export function loadHomeProducts(): Promise<ShopifyProduct[]> {
  if (!inflight) {
    const request = getShopifyProducts({ first: HOME_PRODUCTS_FIRST, fields: 'list' });
    inflight = request;
    const clear = () => {
      if (inflight === request) inflight = null;
    };
    request.then(clear, clear);
  }
  return inflight;
}
