import { supabase } from './supabase';
import { DEFAULT_FREE_SHIPPING_THRESHOLD, DEFAULT_SHIPPING_FEE } from '../domain/shipping';
import { applyPromotionCopy, isPublicPromotionCode } from '../domain/promotionPresentation';
import { parseFirstOrderOffer, type FirstOrderOffer } from '../domain/firstOrderOffer';
import type { Promotion, UserCoupon, ClaimCouponResult } from '../types/promotions';

// 預設促銷活動（僅在 Shopify API 與 Supabase 皆無法讀取時使用之最後備援；
// 數值必須與 Shopify 後台實際設定同步，避免呈現與正式折扣邏輯不符的假資訊）
export const DEFAULT_PROMOTIONS: Promotion[] = [
  {
    id: 'promo-welcome-100',
    code: 'WELCOME100',
    title: '新會員見面禮',
    subtitle: '首次加入會員專享折抵',
    description: '全館消費滿 NT$ 1,500 現折 NT$ 100。',
    category: 'welcome',
    discount_type: 'fixed_amount',
    discount_value: 100,
    min_spend: 1500,
    starts_at: '2026-01-01T00:00:00Z',
    badge_text: '新客專享',
    image_url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=800',
    is_active: true,
    applies_once_per_customer: true,
    usage_limit: null,
    combines_with: { order_discounts: false, product_discounts: false, shipping_discounts: false },
  },
  {
    id: 'promo-free-ship',
    code: 'FREESHIP',
    title: '滿額免運',
    subtitle: '宅配與超商取貨滿額免運費',
    description: `消費滿 NT$ ${DEFAULT_FREE_SHIPPING_THRESHOLD.toLocaleString('en-US')} 即可享免運費優惠，結帳時直接折抵運費。`,
    category: 'shipping',
    discount_type: 'free_shipping',
    discount_value: 0,
    min_spend: DEFAULT_FREE_SHIPPING_THRESHOLD,
    starts_at: '2026-01-01T00:00:00Z',
    badge_text: '滿額免運',
    image_url: 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?auto=format&fit=crop&q=80&w=800',
    is_active: true,
    applies_once_per_customer: true,
    usage_limit: null,
    combines_with: { order_discounts: false, product_discounts: false, shipping_discounts: false },
  },
];

const LUCISSI_CARE_MOCK_COUPONS_KEY = 'lucissi_care_mock_user_coupons';
const LEGACY_MOCK_COUPONS_KEY = 'saengak_mock_user_coupons';

function readMockCouponsCache(userId: string): { key: string; value: string | null } {
  const key = `${LUCISSI_CARE_MOCK_COUPONS_KEY}_${userId}`;
  const value = localStorage.getItem(key);
  if (value !== null) return { key, value };

  // 一次性承接舊商店名稱的本機 mock 快取，之後只使用 LUCISSI CARE key。
  const legacyKey = `${LEGACY_MOCK_COUPONS_KEY}_${userId}`;
  const legacyValue = localStorage.getItem(legacyKey);
  if (legacyValue !== null) {
    localStorage.setItem(key, legacyValue);
  }
  return { key, value: legacyValue };
}

/**
 * 查詢所有有效進行中的促銷活動（優先自 Shopify Admin API 即時抓取最新折扣）
 */
export async function fetchActivePromotions(): Promise<Promotion[]> {
  // 1. 優先從 Shopify 折扣端點直讀官方後台折扣
  try {
    const res = await fetch('/api/shopify/discounts', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.promotions) && data.promotions.length > 0) {
        return toPublicPromotions(data.promotions as Promotion[]);
      }
    }
  } catch (apiErr) {
    console.warn('呼叫 /api/shopify/discounts 失敗，嘗試讀取 Supabase:', apiErr);
  }

  // 2. 次選從 Supabase promotions 表讀取
  try {
    const { data, error } = await supabase
      .from('promotions')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      return toPublicPromotions(data.map((p: any) => ({
        ...p,
        applies_once_per_customer: p.applies_once_per_customer ?? true,
        usage_limit: p.usage_limit ?? null,
        async_usage_count: p.async_usage_count ?? 0,
        is_exhausted: typeof p.usage_limit === 'number' && typeof p.async_usage_count === 'number' && p.async_usage_count >= p.usage_limit,
        combines_with: p.combines_with ?? { order_discounts: false, product_discounts: false, shipping_discounts: false },
      })) as Promotion[]);
    }
  } catch (dbErr) {
    console.warn('載入 Supabase 促銷活動失敗:', dbErr);
  }

  // 3. 退回預設促銷活動
  return toPublicPromotions(DEFAULT_PROMOTIONS);
}

/** 三個資料來源共用：隱藏未核准公開的折扣、已過期的活動，並套用網站端文案覆寫。 */
export function toPublicPromotions(promotions: Promotion[], now: Date = new Date()): Promotion[] {
  return promotions
    .filter((promotion) => isPublicPromotionCode(promotion.code))
    .filter((promotion) => !promotion.ends_at || new Date(promotion.ends_at) > now)
    .map(applyPromotionCopy);
}

/**
 * 查詢特定會員名下所有優惠券（含關聯促銷細節）
 */
export async function fetchUserCoupons(userId: string): Promise<UserCoupon[]> {
  if (!userId) return [];

  // 1. 檢查是否具備真實 Supabase Auth Session
  let hasRealSession = false;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    hasRealSession = Boolean(sessionData.session?.user?.id && sessionData.session.user.id === userId);
  } catch {}

  // 2. Mock 模式判定 (若非真實 Session 且存在 mockCurrentUser 或 useMockAuth)
  const isMockAuth = !hasRealSession && typeof window !== 'undefined' && (
    localStorage.getItem('useMockAuth') === 'true' ||
    Boolean(localStorage.getItem('mockCurrentUser'))
  );

  if (isMockAuth) {
    const { value: saved } = readMockCouponsCache(userId);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('user_coupons')
      .select(`
        *,
        promotion:promotions (*)
      `)
      .eq('user_id', userId)
      .order('claimed_at', { ascending: false });

    if (error) {
      // 若資料表尚未建立或查詢異常，退回本地快取
      const { value: saved } = readMockCouponsCache(userId);
      return saved ? JSON.parse(saved) : [];
    }

    // 隱藏的代碼（例如 FREESHIP）已領取的也不再出現在錢包與購物車，避免顧客用掉沒有效果的券
    return (data || []).filter((c: any) => isPublicPromotionCode(c.promotion?.code)).map((c: any) => ({
      ...c,
      promotion: c.promotion ? {
        ...c.promotion,
        applies_once_per_customer: c.promotion.applies_once_per_customer ?? true,
        usage_limit: c.promotion.usage_limit ?? null,
        async_usage_count: c.promotion.async_usage_count ?? 0,
        is_exhausted: typeof c.promotion.usage_limit === 'number' && typeof c.promotion.async_usage_count === 'number' && c.promotion.async_usage_count >= c.promotion.usage_limit,
        combines_with: c.promotion.combines_with ?? { order_discounts: false, product_discounts: false, shipping_discounts: false },
      } : undefined,
    })) as UserCoupon[];
  } catch (err) {
    console.warn('載入會員優惠券失敗:', err);
    return [];
  }
}

/**
 * 會員領取優惠券並歸戶
 */
export async function claimPromotionCoupon(
  userId: string,
  promotion: Promotion,
): Promise<ClaimCouponResult> {
  // API 拒絕後下方會走 Supabase 直接歸戶，隱藏代碼要在所有路徑之前擋下
  if (!isPublicPromotionCode(promotion.code)) {
    return { success: false, message: '這張優惠券目前無法領取' };
  }

  if (!userId) {
    return { success: false, message: '請先登入會員以領取優惠券' };
  }

  // 1. 取得 Supabase 認證 Token（若過期則嘗試刷新）
  let token: string | undefined;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    token = sessionData.session?.access_token;
    if (!token) {
      const { data: refreshData } = await supabase.auth.refreshSession();
      token = refreshData.session?.access_token;
    }
  } catch (authErr) {
    console.warn('獲取 Supabase Session 異常:', authErr);
  }

  // 2. Mock 模式判定 (若無真實 Session 且具備 mockCurrentUser 或 useMockAuth)
  const isMockAuth = !token && typeof window !== 'undefined' && (
    localStorage.getItem('useMockAuth') === 'true' ||
    Boolean(localStorage.getItem('mockCurrentUser'))
  );

  if (isMockAuth) {
    const { key, value: raw } = readMockCouponsCache(userId);
    const list: UserCoupon[] = raw ? JSON.parse(raw) : [];

    const existing = list.find((c) => c.promotion_id === promotion.id || c.coupon_code === promotion.code);
    if (existing) {
      return { success: false, message: '您已領取過此張優惠券', alreadyClaimed: true, coupon: existing };
    }

    const newCoupon: UserCoupon = {
      id: `mock-coupon-${Date.now()}`,
      user_id: userId,
      promotion_id: promotion.id,
      coupon_code: promotion.code,
      status: 'available',
      claimed_at: new Date().toISOString(),
      promotion,
    };

    list.unshift(newCoupon);
    localStorage.setItem(key, JSON.stringify(list));
    return { success: true, message: '優惠券已成功歸戶至會員中心！', coupon: newCoupon };
  }

  if (!token) {
    return { success: false, message: '登入狀態已逾期，請重新登入後再試' };
  }

  // 3. 優先交由後端權威 API 處理：查證 Shopify 折扣並將優惠券寫入 user_coupons
  try {
    const response = await fetch('/api/promotions/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code: promotion.code }),
    });

    const data = await response.json().catch(() => null) as ClaimCouponResult | null;
    if (data && typeof data.success === 'boolean') {
      if (data.success || data.alreadyClaimed) {
        return data;
      }
    }
  } catch (apiErr) {
    console.warn('呼叫領券 API 失敗，嘗試由前端透過 Supabase RLS 進行備援歸戶:', apiErr);
  }

  // 4. 前端直接透過 Supabase 進行 RLS 歸戶備援 (避免後端網路異常或本機未設定環境變數造成阻擋)
  try {
    const { data: promoRow } = await supabase
      .from('promotions')
      .select('id')
      .eq('code', promotion.code)
      .maybeSingle();

    if (promoRow?.id) {
      const { data: couponRow, error: insertError } = await supabase
        .from('user_coupons')
        .insert({
          user_id: userId,
          promotion_id: promoRow.id,
          coupon_code: promotion.code,
          status: 'available',
        })
        .select('*, promotion:promotions (*)')
        .single();

      if (insertError) {
        if (insertError.code === '23505') {
          const { data: existingRow } = await supabase
            .from('user_coupons')
            .select('*, promotion:promotions (*)')
            .eq('user_id', userId)
            .eq('promotion_id', promoRow.id)
            .maybeSingle();

          return {
            success: false,
            message: '您已領取過此張優惠券',
            alreadyClaimed: true,
            coupon: (existingRow as UserCoupon) ?? undefined,
          };
        }
      } else if (couponRow) {
        return {
          success: true,
          message: '優惠券已成功歸戶至會員中心！',
          coupon: couponRow as UserCoupon,
        };
      }
    }
  } catch (dbErr) {
    console.warn('前端 Supabase 備援歸戶異常:', dbErr);
  }

  return { success: false, message: '領取失敗，請稍後再試' };
}

/**
 * 計算特定折價券在當前購物車總金額下的折抵金額
 */
export function calculateDiscountAmount(
  promotion: Promotion,
  cartTotal: number,
): { amount: number; isEligible: boolean; shortfall: number } {
  if (cartTotal < promotion.min_spend) {
    return {
      amount: 0,
      isEligible: false,
      shortfall: promotion.min_spend - cartTotal,
    };
  }

  if (promotion.discount_type === 'fixed_amount') {
    return {
      amount: Math.min(promotion.discount_value, cartTotal),
      isEligible: true,
      shortfall: 0,
    };
  }

  if (promotion.discount_type === 'percentage') {
    const discounted = Math.round(cartTotal * (promotion.discount_value / 100));
    return {
      amount: discounted,
      isEligible: true,
      shortfall: 0,
    };
  }

  // free_shipping 不直接扣減商品小計，由運費計算處折抵
  return {
    amount: 0,
    isEligible: true,
    shortfall: 0,
  };
}

/** 同時發出的設定讀取共用同一個請求（首頁有三處會讀）；完成後即清除，之後重新讀最新值。 */
let siteConfigRequest: Promise<any> | null = null;

function fetchSiteConfig(): Promise<any> {
  siteConfigRequest ??= fetch('/api/shopify/discounts', {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  })
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null)
    .finally(() => { siteConfigRequest = null; });
  return siteConfigRequest;
}

/** 首單免運是否開放與最低消費，以 Shopify 折扣的實際狀態為準；讀取失敗視為未開放。 */
export async function fetchFirstOrderOffer(): Promise<FirstOrderOffer | null> {
  try {
    return parseFirstOrderOffer((await fetchSiteConfig())?.firstOrderOffer);
  } catch {
    return null;
  }
}

/**
 * 查詢免運門檻與預設運費設定（來源為 Supabase site_settings，經 /api/shopify/discounts 回應帶出）。
 * 讀取失敗時退回與後端相同的預設值，避免前後端門檻顯示不同步。
 */
export async function fetchShippingSettings(): Promise<{ freeShippingThreshold: number; defaultShippingFee: number }> {
  const FALLBACK = { freeShippingThreshold: DEFAULT_FREE_SHIPPING_THRESHOLD, defaultShippingFee: DEFAULT_SHIPPING_FEE };
  try {
    const s = (await fetchSiteConfig())?.siteSettings;
    if (s && typeof s.freeShippingThreshold === 'number' && typeof s.defaultShippingFee === 'number') {
      return { freeShippingThreshold: s.freeShippingThreshold, defaultShippingFee: s.defaultShippingFee };
    }
    return FALLBACK;
  } catch {
    return FALLBACK;
  }
}

/**
 * 判斷套用折扣碼後，購物車小計是否會從「符合免運」跌落至「不符合免運」，
 * 避免顧客誤以為原本達標的免運資格在套用折扣後依然有效。
 */
export function computePostDiscountShippingWarning(
  subtotal: number,
  discountAmount: number,
  freeShippingThreshold: number,
): { willLoseFreeShipping: boolean; amountStillNeeded: number } {
  const postDiscountSubtotal = subtotal - discountAmount;
  const wasEligibleBefore = subtotal >= freeShippingThreshold;
  const eligibleAfter = postDiscountSubtotal >= freeShippingThreshold;
  return {
    willLoseFreeShipping: wasEligibleBefore && !eligibleAfter,
    amountStillNeeded: Math.max(0, freeShippingThreshold - postDiscountSubtotal),
  };
}
