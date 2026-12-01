import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getShopifyProducts = vi.fn();

vi.mock('../src/lib/shopify', () => ({
  getShopifyProducts: (...args: unknown[]) => getShopifyProducts(...args),
}));

async function loadModule() {
  vi.resetModules();
  return import('../src/lib/productListPrefetch');
}

describe('商品列表預抓', () => {
  beforeEach(() => {
    getShopifyProducts.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('進站是 /products 或 /search 時預抓，頁面接手同一個請求', async () => {
    const { startProductListPrefetch, takeProductListPrefetch, PRODUCT_LIST_FIRST } = await loadModule();
    getShopifyProducts.mockResolvedValue([{ id: 'p1' }]);

    startProductListPrefetch('/products/');
    startProductListPrefetch('/products');

    expect(getShopifyProducts).toHaveBeenCalledTimes(1);
    expect(getShopifyProducts).toHaveBeenCalledWith({ first: PRODUCT_LIST_FIRST, fields: 'list' });
    await expect(takeProductListPrefetch()).resolves.toEqual([{ id: 'p1' }]);
    expect(getShopifyProducts).toHaveBeenCalledTimes(1);

    const again = await loadModule();
    getShopifyProducts.mockResolvedValue([]);
    again.startProductListPrefetch('/search');
    expect(getShopifyProducts).toHaveBeenCalledTimes(2);
  });

  it('其他頁面不預抓', async () => {
    const { startProductListPrefetch, takeProductListPrefetch } = await loadModule();

    for (const path of ['/', '/product/123', '/blog', '/products-old']) {
      startProductListPrefetch(path);
    }

    expect(getShopifyProducts).not.toHaveBeenCalled();
    expect(takeProductListPrefetch()).toBeNull();
  });

  it('預抓結果只用一次，之後回到列表頁重新抓', async () => {
    const { startProductListPrefetch, takeProductListPrefetch } = await loadModule();
    getShopifyProducts.mockResolvedValue([]);

    startProductListPrefetch('/products');
    await takeProductListPrefetch();

    expect(takeProductListPrefetch()).toBeNull();
  });

  it('預抓失敗時改抓一次，不產生未處理的 rejection', async () => {
    const { startProductListPrefetch, takeProductListPrefetch } = await loadModule();
    getShopifyProducts
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce([{ id: 'retry' }]);

    startProductListPrefetch('/products');
    await Promise.resolve();

    await expect(takeProductListPrefetch()).resolves.toEqual([{ id: 'retry' }]);
    expect(getShopifyProducts).toHaveBeenCalledTimes(2);
  });

  it('改抓也失敗時把錯誤交給頁面處理', async () => {
    const { startProductListPrefetch, takeProductListPrefetch } = await loadModule();
    getShopifyProducts.mockRejectedValue(new Error('down'));

    startProductListPrefetch('/products');

    await expect(takeProductListPrefetch()).rejects.toThrow('down');
  });
});
