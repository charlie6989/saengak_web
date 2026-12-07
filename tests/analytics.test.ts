import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_GA4_MEASUREMENT_ID,
  INTERNAL_TRAFFIC_STORAGE_KEY,
  initAnalytics,
  isAnalyticsHost,
  isTrackedPath,
  markInternalTraffic,
  redactReferrer,
  resetAnalyticsForTest,
  resolveInternalTraffic,
  resolveMeasurementId,
  trackEvent,
  trackPageView,
} from '../src/lib/analytics';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

function fakeEnvironment(hostname: string, search = '', storage: ReturnType<typeof memoryStorage> | undefined = memoryStorage()) {
  const appended: Array<{ src: string; async: boolean }> = [];
  const doc = {
    title: '頁面標題｜LUCISSI CARE',
    createElement: () => ({ src: '', async: false }),
    head: { appendChild: (node: { src: string; async: boolean }) => appended.push(node) },
  } as unknown as Document;
  const win = { location: { hostname, origin: `https://${hostname}`, search }, localStorage: storage } as unknown as Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
  return { win, doc, appended };
}

const calls = (win: { dataLayer?: unknown[] }) => (win.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));

afterEach(() => resetAnalyticsForTest());

describe('GA4 analytics', () => {
  it('uses the CARE measurement ID unless overridden or switched off', () => {
    expect(resolveMeasurementId(undefined)).toBe(DEFAULT_GA4_MEASUREMENT_ID);
    expect(resolveMeasurementId('G-ABCDEF1234')).toBe('G-ABCDEF1234');
    expect(resolveMeasurementId('off')).toBeNull();
    expect(resolveMeasurementId('UA-123')).toBeNull();
  });

  it('only loads on the production domain', () => {
    expect(isAnalyticsHost('lucissicare.com')).toBe(true);
    expect(isAnalyticsHost('www.lucissicare.com')).toBe(true);
    expect(isAnalyticsHost('saengak-web-d2ux-abc.vercel.app')).toBe(false);
    expect(isAnalyticsHost('localhost')).toBe(false);

    const preview = fakeEnvironment('saengak-web-d2ux-abc.vercel.app');
    expect(initAnalytics(preview.win, preview.doc)).toBe(false);
    expect(preview.appended).toHaveLength(0);
  });

  it('skips admin and auth callback pages', () => {
    expect(isTrackedPath('/')).toBe(true);
    expect(isTrackedPath('/product/7810527723587')).toBe(true);
    expect(isTrackedPath('/admin')).toBe(false);
    expect(isTrackedPath('/admin/orders')).toBe(false);
    expect(isTrackedPath('/auth/confirm')).toBe(false);
    expect(isTrackedPath('/reset-password')).toBe(false);
  });

  it('loads gtag once with automatic page views off, then sends page_view itself', () => {
    const { win, doc, appended } = fakeEnvironment('lucissicare.com');
    expect(initAnalytics(win, doc)).toBe(true);
    expect(initAnalytics(win, doc)).toBe(true);
    expect(appended).toHaveLength(1);
    expect(appended[0]).toMatchObject({ async: true, src: `https://www.googletagmanager.com/gtag/js?id=${DEFAULT_GA4_MEASUREMENT_ID}` });
    expect(calls(win)[1]).toEqual(['set', { page_location: 'https://lucissicare.com/', page_referrer: '' }]);
    expect(calls(win)[2]).toEqual(['config', DEFAULT_GA4_MEASUREMENT_ID, { send_page_view: false }]);

    trackPageView('/products', '?category=x', win, doc);
    trackPageView('/admin', '', win, doc);
    const events = calls(win).filter((args) => args[0] === 'event');
    expect(events).toEqual([
      [
        'event',
        'page_view',
        { page_location: 'https://lucissicare.com/products?category=x', page_referrer: '', page_path: '/products?category=x', page_title: '頁面標題｜LUCISSI CARE' },
      ],
    ]);
  });

  it('strips query strings from page and referrer URLs sent to GA4', () => {
    const { win, doc } = fakeEnvironment('lucissicare.com', '?ga_internal=0&utm_source=line&foo=private');
    (doc as { referrer?: string }).referrer = 'https://www.google.com/search?q=lucissi+care';
    initAnalytics(win, doc);
    expect(calls(win)[1]).toEqual(['set', { page_location: 'https://lucissicare.com/?utm_source=line', page_referrer: 'https://www.google.com/search' }]);

    trackPageView('/order-status', '?order_id=1019&gclid=abc', win, doc);
    trackPageView('/search', '?q=private&category=x', win, doc);
    const sets = calls(win).filter((args) => args[0] === 'set').slice(1);
    expect(sets).toEqual([
      ['set', { page_location: 'https://lucissicare.com/order-status?gclid=abc', page_referrer: 'https://www.google.com/search' }],
      ['set', { page_location: 'https://lucissicare.com/search?category=x', page_referrer: 'https://lucissicare.com/order-status?gclid=abc' }],
    ]);
    expect(JSON.stringify(calls(win))).not.toMatch(/1019|private|ga_internal/);
  });

  it('redacts referrers: site URLs keep allowed params, other sites keep only host and path', () => {
    expect(redactReferrer('https://lucissicare.com/order-status?order_id=1019&utm_medium=email#x')).toBe('https://lucissicare.com/order-status?utm_medium=email');
    expect(redactReferrer('https://mail.example.com/inbox?token=abc')).toBe('https://mail.example.com/inbox');
    expect(redactReferrer('')).toBe('');
    expect(redactReferrer('not a url')).toBe('');
  });

  it('remembers the internal-traffic device flag until it is cleared', () => {
    const storage = memoryStorage();
    expect(resolveInternalTraffic('', storage)).toBe(false);
    expect(resolveInternalTraffic('?ga_internal=1', storage)).toBe(true);
    expect(storage.getItem(INTERNAL_TRAFFIC_STORAGE_KEY)).toBe('1');
    expect(resolveInternalTraffic('?category=x', storage)).toBe(true);
    expect(resolveInternalTraffic('?ga_internal=0', storage)).toBe(false);
    expect(resolveInternalTraffic('', storage)).toBe(false);
  });

  it('falls back to the URL flag when storage is unavailable', () => {
    const broken = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
      removeItem: () => { throw new Error('blocked'); },
    };
    expect(resolveInternalTraffic('?ga_internal=1', broken)).toBe(true);
    expect(resolveInternalTraffic('', broken)).toBe(false);
    expect(resolveInternalTraffic('?ga_internal=1', undefined)).toBe(true);
  });

  it('marks every hit as internal traffic on a flagged device', () => {
    const storage = memoryStorage();
    storage.setItem(INTERNAL_TRAFFIC_STORAGE_KEY, '1');
    const { win, doc } = fakeEnvironment('lucissicare.com', '', storage);
    expect(initAnalytics(win, doc)).toBe(true);
    expect(calls(win)[2]).toEqual(['config', DEFAULT_GA4_MEASUREMENT_ID, { send_page_view: false, traffic_type: 'internal' }]);
  });

  it('marks the browser as internal when one of our accounts signs in', () => {
    const storage = memoryStorage();
    const { win, doc } = fakeEnvironment('lucissicare.com', '', storage);
    initAnalytics(win, doc);
    trackPageView('/', '', win, doc);
    expect(calls(win).at(-1)?.[2]).not.toHaveProperty('traffic_type');

    expect(markInternalTraffic(win)).toBe(true);
    expect(storage.getItem(INTERNAL_TRAFFIC_STORAGE_KEY)).toBe('1');
    expect(calls(win).at(-1)).toEqual(['set', { traffic_type: 'internal' }]);
    trackPageView('/products', '', win, doc);
    expect(calls(win).at(-1)?.[2]).toMatchObject({ page_path: '/products', traffic_type: 'internal' });
    expect(markInternalTraffic(win)).toBe(false);

    // 封鎖儲存：記不住，但不拋錯
    const blocked = fakeEnvironment('lucissicare.com', '', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
      removeItem: () => { throw new Error('blocked'); },
    });
    expect(markInternalTraffic(blocked.win)).toBe(false);
  });

  it('sends custom events only after GA4 loads, tagging internal devices', () => {
    const { win, doc } = fakeEnvironment('lucissicare.com');
    expect(trackEvent('add_to_cart', { value: 590 }, win)).toBe(false);
    initAnalytics(win, doc);
    expect(trackEvent('add_to_cart', { value: 590 }, win)).toBe(true);
    expect(calls(win).at(-1)).toEqual(['event', 'add_to_cart', { value: 590, page_location: 'https://lucissicare.com/' }]);

    const storage = memoryStorage();
    storage.setItem(INTERNAL_TRAFFIC_STORAGE_KEY, '1');
    resetAnalyticsForTest();
    const internal = fakeEnvironment('lucissicare.com', '', storage);
    initAnalytics(internal.win, internal.doc);
    trackEvent('login', { method: 'email' }, internal.win);
    expect(calls(internal.win).at(-1)).toEqual(['event', 'login', { method: 'email', page_location: 'https://lucissicare.com/', traffic_type: 'internal' }]);

    // 站內換頁後、page_view 更新前送出的事件，帶的是目前頁面（去掉查詢字串）
    const moved = fakeEnvironment('lucissicare.com');
    resetAnalyticsForTest();
    initAnalytics(moved.win, moved.doc);
    Object.assign(moved.win.location, { pathname: '/product/123', search: '?ref=abc&utm_source=line' });
    trackEvent('view_item', {}, moved.win);
    expect(calls(moved.win).at(-1)).toEqual(['event', 'view_item', { page_location: 'https://lucissicare.com/product/123?utm_source=line' }]);
  });

  it('is allowed by the site CSP and disclosed on the privacy page', () => {
    const csp = (JSON.parse(readFileSync('vercel.json', 'utf8')).headers as Array<{ headers: Array<{ key: string; value: string }> }>)
      .flatMap((rule) => rule.headers)
      .find((header) => header.key === 'Content-Security-Policy')!.value;
    expect(csp).toMatch(/script-src [^;]*https:\/\/www\.googletagmanager\.com/);
    expect(csp).toMatch(/connect-src [^;]*https:\/\/\*\.google-analytics\.com/);
    expect(readFileSync('src/pages/privacy/page.tsx', 'utf8')).toContain('Google Analytics');
  });
});
