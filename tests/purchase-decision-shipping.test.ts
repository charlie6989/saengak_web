import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_DELIVERY_METHOD, loadDeliverySelection } from '../src/lib/pickupPoints';

// 2026-12-22 整體視覺審視後的三項修正：訪客結帳為主要按鈕（tests/guest-checkout-ui.test.tsx）、
// 購物車預設超商取貨、商品頁首單免運放第一行。
describe('購物車沒選過配送方式時預設超商取貨', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('預設是超商取貨', () => {
    expect(DEFAULT_DELIVERY_METHOD).toBe('pickup');
  });

  it('沒有紀錄或讀取失敗時用超商取貨，有紀錄時照紀錄', () => {
    vi.stubGlobal('window', { localStorage: { getItem: () => null } });
    expect(loadDeliverySelection().method).toBe('pickup');

    vi.stubGlobal('window', { localStorage: { getItem: () => { throw new Error('blocked'); } } });
    expect(loadDeliverySelection().method).toBe('pickup');

    vi.stubGlobal('window', { localStorage: { getItem: () => JSON.stringify({ method: 'home' }) } });
    expect(loadDeliverySelection().method).toBe('home');
  });
});

describe('商品頁價格下方：首單免運在第一行', () => {
  const code = readFileSync('src/pages/product/page.tsx', 'utf8');

  it('首單免運的提示放在一般運費說明之前，並算出還差多少', () => {
    const firstOrderAt = code.indexOf('data-testid="product-first-order-gap"');
    const standardAt = code.indexOf('data-testid="free-shipping-gap"');
    expect(firstOrderAt).toBeGreaterThan(-1);
    expect(firstOrderAt).toBeLessThan(standardAt);
    expect(code).toContain('computeFreeShippingGap(getTotalPrice(), addAmount, firstOrderOffer.minSpend)');
  });

  it('有首單免運時，一般運費那行只寫非首次購物的門檻，不再寫「加入後還差」', () => {
    expect(code).toContain('非首次購物：超商取貨運費');
    expect(code).toContain('非首次購物：運費');
  });
});
