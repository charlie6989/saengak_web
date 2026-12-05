import { beforeEach, describe, expect, it, vi } from 'vitest';

const getShopifyProducts = vi.fn();
vi.mock('../src/lib/shopify', () => ({
  getShopifyProducts: (...args: unknown[]) => getShopifyProducts(...args),
}));

import { HOME_PRODUCTS_FIRST, loadHomeProducts } from '../src/lib/homeProducts';

describe('首頁兩個商品區共用同一個請求', () => {
  beforeEach(() => getShopifyProducts.mockReset());

  it('同時呼叫只發一次請求，拿到同一份結果', async () => {
    getShopifyProducts.mockResolvedValue([{ id: 'p1' }]);
    const [a, b] = await Promise.all([loadHomeProducts(), loadHomeProducts()]);
    expect(getShopifyProducts).toHaveBeenCalledTimes(1);
    expect(getShopifyProducts).toHaveBeenCalledWith({ first: HOME_PRODUCTS_FIRST, fields: 'list' });
    expect(a).toBe(b);
  });

  it('請求結束後再呼叫會重新抓（回到首頁拿最新庫存）', async () => {
    getShopifyProducts.mockResolvedValue([]);
    await loadHomeProducts();
    await loadHomeProducts();
    expect(getShopifyProducts).toHaveBeenCalledTimes(2);
  });

  it('失敗時兩邊都收到錯誤，下一次會重試', async () => {
    getShopifyProducts.mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce([{ id: 'ok' }]);
    const results = await Promise.allSettled([loadHomeProducts(), loadHomeProducts()]);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected']);
    await expect(loadHomeProducts()).resolves.toEqual([{ id: 'ok' }]);
    expect(getShopifyProducts).toHaveBeenCalledTimes(2);
  });
});
