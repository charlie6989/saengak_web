import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FIRST_ORDER_CODE, isFirstOrderCode, parseFirstOrderOffer, resolveFirstOrder } from '../src/domain/firstOrderOffer';

const perk = vi.hoisted(() => ({ adminGraphql: vi.fn() }));
vi.mock('../api/_lib/member-perk.js', () => ({ adminGraphql: perk.adminGraphql }));

import { emailHasPriorOrder } from '../api/_lib/first-order.js';
import { GET, readFirstOrderOffer } from '../api/shopify/discounts.js';
import { fetchFirstOrderOffer, fetchShippingSettings, toPublicPromotions } from '../src/lib/promotions';

const offer = { code: FIRST_ORDER_CODE, minSpend: 199 };
const base = { offer, subtotal: 250, freeShippingThreshold: 1500, selectedCode: '', ineligible: false };

describe('購物車的首單免運狀態', () => {
  it('滿最低消費自動套用，差一元則提示差額', () => {
    expect(resolveFirstOrder({ ...base, subtotal: 199 })).toEqual({ status: 'applied', code: 'FIRSTSHIP' });
    expect(resolveFirstOrder({ ...base, subtotal: 198 })).toEqual({ status: 'short', remaining: 1, minSpend: 199 });
  });

  it.each([
    ['Shopify 折扣未開放', { offer: null }],
    ['不是首次購物', { ineligible: true }],
    ['顧客選了其他折扣碼', { selectedCode: 'WELCOME100' }],
    ['已達滿額免運（不必用掉首單）', { subtotal: 1500 }],
    ['購物車是空的', { subtotal: 0 }],
  ])('%s時不套用', (_label, override) => {
    expect(resolveFirstOrder({ ...base, ...override })).toEqual({ status: 'none' });
  });

  it('只認得首單免運代碼與正確格式', () => {
    expect(isFirstOrderCode(' firstship ')).toBe(true);
    expect(isFirstOrderCode('WELCOME100')).toBe(false);
    expect(parseFirstOrderOffer({ code: 'FIRSTSHIP', minSpend: 199 })).toEqual(offer);
    for (const bad of [null, undefined, {}, { code: 'OTHER', minSpend: 199 }, { code: 'FIRSTSHIP', minSpend: '199' }, { code: 'FIRSTSHIP', minSpend: -1 }]) {
      expect(parseFirstOrderOffer(bad)).toBeNull();
    }
  });
});

describe('由 Shopify 折扣判斷是否開放', () => {
  const node = (codeDiscount: Record<string, unknown> = {}) => ({
    id: 'gid://shopify/DiscountCodeNode/9',
    codeDiscount: {
      status: 'ACTIVE',
      codes: { nodes: [{ code: 'FIRSTSHIP' }] },
      minimumRequirement: { greaterThanOrEqualToSubtotal: { amount: '199.0' } },
      usageLimit: null,
      ...codeDiscount,
    },
  }) as any;

  it('啟用的免運折扣回傳代碼與最低消費', () => {
    expect(readFirstOrderOffer(node())).toEqual(offer);
  });

  it.each([
    ['停用或過期', { status: 'EXPIRED' }],
    ['不是免運折扣', { customerGets: { value: { percentage: 0.1 } } }],
    ['門檻是件數', { minimumRequirement: { greaterThanOrEqualToQuantity: '2' } }],
    ['已達使用上限', { usageLimit: 5, asyncUsageCount: 5 }],
    ['代碼不同', { codes: { nodes: [{ code: 'FREESHIP' }] } }],
  ])('%s視為未開放', (_label, override) => {
    expect(readFirstOrderOffer(node(override))).toBeNull();
  });

  it('查無折扣視為未開放', () => {
    expect(readFirstOrderOffer(null)).toBeNull();
    expect(readFirstOrderOffer(undefined)).toBeNull();
  });

  it('API 直接以代碼查詢，不受折扣清單前 50 筆限制', async () => {
    vi.stubEnv('SHOPIFY_APP_CLIENT_ID', 'id');
    vi.stubEnv('SHOPIFY_APP_CLIENT_SECRET', 'secret');
    const queries: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).includes('/admin/oauth/')) return new Response(JSON.stringify({ access_token: 'token', expires_in: 3600 }));
      if (String(url).includes('/graphql.json')) {
        queries.push(JSON.parse(String(init?.body)).query);
        return new Response(JSON.stringify({ data: { codeDiscountNodes: { nodes: [] }, firstOrder: node() } }));
      }
      return new Response('[]');
    }));
    try {
      const response = await GET(new Request('https://lucissicare.com/api/shopify/discounts'));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ firstOrderOffer: offer });
      expect(queries).toHaveLength(1);
      expect(queries[0]).toContain('codeDiscountNodeByCode(code: "FIRSTSHIP")');
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });

  it('不列在優惠券卡片，也不能領取歸戶', () => {
    expect(toPublicPromotions([{ code: 'FIRSTSHIP', title: '首單免運', discount_type: 'free_shipping', discount_value: 0, min_spend: 199 } as any])).toEqual([]);
  });
});

describe('前台讀取', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('同時讀運費設定與首單免運只發一次請求，之後重新讀取', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      siteSettings: { freeShippingThreshold: 1500, defaultShippingFee: 146 },
      firstOrderOffer: offer,
    })));
    vi.stubGlobal('fetch', fetchMock);
    const [settings, current] = await Promise.all([fetchShippingSettings(), fetchFirstOrderOffer()]);
    expect(settings).toEqual({ freeShippingThreshold: 1500, defaultShippingFee: 146 });
    expect(current).toEqual(offer);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await fetchFirstOrderOffer();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('讀取失敗視為未開放', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    expect(await fetchFirstOrderOffer()).toBeNull();
  });
});

describe('emailHasPriorOrder', () => {
  beforeEach(() => perk.adminGraphql.mockReset());
  afterEach(() => vi.useRealTimers());

  it('以結帳 Email 查詢 CARE 的訂單數', async () => {
    perk.adminGraphql.mockResolvedValueOnce({ customerByIdentifier: { numberOfOrders: '1' } });
    expect(await emailHasPriorOrder(' Guest@Example.test ')).toBe(true);
    expect(perk.adminGraphql).toHaveBeenCalledWith(expect.any(String), { identifier: { emailAddress: 'guest@example.test' } });
    perk.adminGraphql.mockResolvedValueOnce({ customerByIdentifier: { numberOfOrders: '0' } });
    expect(await emailHasPriorOrder('guest@example.test')).toBe(false);
    perk.adminGraphql.mockResolvedValueOnce({ customerByIdentifier: null });
    expect(await emailHasPriorOrder('new@example.test')).toBe(false);
  });

  it('查詢失敗或逾時不擋結帳', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    perk.adminGraphql.mockResolvedValueOnce(undefined);
    expect(await emailHasPriorOrder('guest@example.test')).toBe(false);
    perk.adminGraphql.mockRejectedValueOnce(new Error('network'));
    expect(await emailHasPriorOrder('guest@example.test')).toBe(false);
    vi.useFakeTimers();
    perk.adminGraphql.mockReturnValueOnce(new Promise(() => undefined));
    const pending = emailHasPriorOrder('guest@example.test');
    await vi.advanceTimersByTimeAsync(4000);
    expect(await pending).toBe(false);
  });
});

describe('購物車送出', () => {
  it('首單免運被拒時改回一般運費，訪客要重新驗證', () => {
    const code = fs.readFileSync(path.resolve(process.cwd(), 'src/components/feature/CartSidebar.tsx'), 'utf8');
    const branch = code.slice(code.indexOf('invalidDiscountCodes.some(isFirstOrderCode)'), code.indexOf('if (result.invalidDiscountCodes.length > 0)'));
    expect(branch).toContain('setFirstOrderIneligible(true)');
    expect(branch).toContain('setGuestCaptchaResetKey');
    expect(branch).toContain('return;');
  });

  it('手動輸入首單免運代碼不會變成自選折扣碼（否則被拒後會一直重送）', () => {
    const code = fs.readFileSync(path.resolve(process.cwd(), 'src/components/feature/CartSidebar.tsx'), 'utf8');
    expect(code).toContain("setSelectedCouponCode(isFirstOrderCode(manualCouponInput) ? '' : manualCouponInput.trim())");
    expect(code).not.toContain('setSelectedCouponCode(manualCouponInput.trim())');
  });
});
