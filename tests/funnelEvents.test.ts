import { beforeEach, describe, expect, it, vi } from 'vitest';

const ga = vi.fn();
const ph = vi.fn();
vi.mock('../src/lib/analytics', () => ({ trackEvent: (...args: unknown[]) => ga(...args) }));
vi.mock('../src/lib/posthog', () => ({ capturePosthogEvent: (...args: unknown[]) => ph(...args) }));

import {
  PENDING_AUTH_EVENT_KEY,
  cartValue,
  flushPendingAuthEvent,
  queueAuthEvent,
  shortShopifyId,
  trackAddShippingInfo,
  trackAddToCart,
  trackAuthEvent,
  trackBeginCheckout,
  trackCheckoutBlocked,
  trackGuestCheckoutStart,
  trackViewItem,
} from '../src/lib/funnelEvents';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

beforeEach(() => {
  ga.mockReset();
  ph.mockReset();
});

describe('funnel events', () => {
  it('uses the numeric Shopify ID that product URLs use', () => {
    expect(shortShopifyId('gid://shopify/Product/7811130785859')).toBe('7811130785859');
    expect(shortShopifyId('7811130785859')).toBe('7811130785859');
  });

  it('sends GA4 ecommerce parameters and a flat PostHog summary', () => {
    trackAddToCart({ id: 'gid://shopify/Product/1', name: '私密淨化凝膠', variant: '120ml', price: 590, quantity: 2 });
    expect(ga).toHaveBeenCalledWith('add_to_cart', {
      currency: 'TWD',
      value: 1180,
      items: [{ item_id: '1', item_name: '私密淨化凝膠', item_variant: '120ml', price: 590, quantity: 2 }],
    });
    expect(ph).toHaveBeenCalledWith('add_to_cart', {
      currency: 'TWD',
      value: 1180,
      item_count: 2,
      item_ids: ['1'],
      item_name: '私密淨化凝膠',
      item_variant: '120ml',
    });
  });

  it('counts a viewed product once and totals the checkout cart', () => {
    trackViewItem({ id: 'gid://shopify/Product/9', name: '生理褲', price: 450 });
    expect(ga.mock.calls[0][1]).toMatchObject({ value: 450, items: [{ item_id: '9', quantity: 1 }] });

    const items = [
      { id: '1', name: 'A', price: 100, quantity: 3 },
      { id: '2', name: 'B', price: 250.4, quantity: 1 },
    ];
    expect(cartValue(items)).toBe(550);
    trackBeginCheckout(items, 'guest');
    expect(ga).toHaveBeenLastCalledWith('begin_checkout', expect.objectContaining({ value: 550, checkout_kind: 'guest' }));
    expect(ph).toHaveBeenLastCalledWith('begin_checkout', expect.objectContaining({ item_count: 4, item_ids: ['1', '2'], checkout_kind: 'guest' }));
  });

  it('reports the chosen delivery method without the pickup store details', () => {
    const items = [{ id: 'gid://shopify/Product/5', name: '濕巾', variant: '單片', price: 20, quantity: 2 }];
    trackAddShippingInfo(items, 'pickup:seven-eleven');
    expect(ga).toHaveBeenCalledWith('add_shipping_info', expect.objectContaining({
      currency: 'TWD',
      value: 40,
      shipping_tier: 'pickup:seven-eleven',
      delivery_method: 'pickup',
    }));
    expect(ph).toHaveBeenCalledWith('add_shipping_info', expect.objectContaining({ shipping_tier: 'pickup:seven-eleven', delivery_method: 'pickup', item_count: 2 }));

    trackAddShippingInfo(items, 'home:standard');
    expect(ga).toHaveBeenLastCalledWith('add_shipping_info', expect.objectContaining({ shipping_tier: 'home:standard', delivery_method: 'home' }));
  });

  it('marks when a visitor opens guest checkout', () => {
    trackGuestCheckoutStart([{ id: '5', name: '濕巾', price: 20, quantity: 2 }]);
    expect(ga).toHaveBeenCalledWith('guest_checkout_start', expect.objectContaining({ value: 40, items: [expect.objectContaining({ item_id: '5' })] }));
    expect(ph).toHaveBeenCalledWith('guest_checkout_start', expect.objectContaining({ value: 40, item_ids: ['5'] }));
  });

  it('only sends the sign-in method for member events', () => {
    trackAuthEvent('sign_up', 'email');
    expect(ga).toHaveBeenCalledWith('sign_up', { method: 'email' });
    expect(ph).toHaveBeenCalledWith('sign_up', { method: 'email' });
  });

  it('never lets an analytics failure break shopping', () => {
    ga.mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => trackAddToCart({ id: '1', name: 'A', price: 1 })).not.toThrow();
    expect(ph).toHaveBeenCalled();
  });

  it('holds third-party sign-in events from /auth/ pages until the next page, once', () => {
    const storage = memoryStorage();
    queueAuthEvent('login', 'google', storage);
    expect(ga).not.toHaveBeenCalled();
    expect(flushPendingAuthEvent(storage)).toBe(true);
    expect(ga).toHaveBeenCalledWith('login', { method: 'google' });
    expect(flushPendingAuthEvent(storage)).toBe(false);
    expect(ga).toHaveBeenCalledTimes(1);
  });

  it('ignores tampered pending events', () => {
    const storage = memoryStorage();
    storage.setItem(PENDING_AUTH_EVENT_KEY, JSON.stringify({ name: 'purchase', method: 'google' }));
    expect(flushPendingAuthEvent(storage)).toBe(false);
    storage.setItem(PENDING_AUTH_EVENT_KEY, '{not json');
    expect(flushPendingAuthEvent(storage)).toBe(false);
    expect(storage.getItem(PENDING_AUTH_EVENT_KEY)).toBeNull();
    expect(ga).not.toHaveBeenCalled();
  });
  it('reports where checkout was blocked with fixed codes only', () => {
    const items = [{ id: 'gid://shopify/Product/7', name: '安全褲', price: 57, quantity: 4 }];
    trackCheckoutBlocked(items, { checkoutKind: 'guest', step: 'captcha', reason: 'captcha_error', errorCode: '600010' });
    expect(ph).toHaveBeenLastCalledWith('checkout_blocked', {
      currency: 'TWD',
      value: 228,
      item_count: 4,
      item_ids: ['7'],
      item_name: '安全褲',
      item_variant: undefined,
      checkout_kind: 'guest',
      block_step: 'captcha',
      block_reason: 'captcha_error',
      error_code: '600010',
    });
    expect(ga).toHaveBeenLastCalledWith('checkout_blocked', expect.objectContaining({
      value: 228,
      checkout_kind: 'guest',
      block_step: 'captcha',
      block_reason: 'captcha_error',
      error_code: '600010',
    }));

    trackCheckoutBlocked(items, { checkoutKind: 'member', step: 'create_cart', reason: 'request_failed' });
    expect(ph.mock.lastCall?.[1]).not.toHaveProperty('error_code');

    // 不讓 Email 或錯誤訊息文字混進事件
    trackCheckoutBlocked(items, { checkoutKind: 'guest', step: 'create_cart', reason: 'api_error', errorCode: 'guest@example.test' });
    expect(ph.mock.lastCall?.[1]).toMatchObject({ block_reason: 'api_error', error_code: 'unknown' });
    trackCheckoutBlocked(items, { checkoutKind: 'guest', step: 'create_cart', reason: '安全驗證失敗 請重試' });
    expect(ph.mock.lastCall?.[1]).toMatchObject({ block_reason: 'unknown' });
  });
});
