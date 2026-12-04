// 全站免運門檻的程式預設值（正式值存在 Supabase site_settings.free_shipping_threshold）。
// 2026-10-17 營運決定比照 LUCISSI 母站改為 NT$1,500（原 1,499），Shopify 運費規則與 FREESHIP 免運折扣須同步。
export const DEFAULT_FREE_SHIPPING_THRESHOLD = 1500;
// 超商取貨的免運門檻程式預設值（正式值存在 Supabase site_settings.pickup_free_shipping_threshold）。
// 2026-12-05 店主決定比照 lucissi.com：超商取貨單筆滿 NT$699、宅配單筆滿 NT$1,500 免運；Shopify 三個超商運費的免運條件須同步。
export const DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD = 699;
// 未達門檻的基本運費（正式值存在 Supabase site_settings.default_shipping_fee）。
// 2026-10-16 依 LUCISSI 同款黑貓宅急便常溫宅配統一為 NT$146，與 Shopify 結帳運費一致。
export const DEFAULT_SHIPPING_FEE = 146;

export type FreeShippingGap =
  | { status: 'already-free'; remaining: 0 }
  | { status: 'free-after-add'; remaining: 0 }
  | { status: 'short'; remaining: number };

/**
 * 商品頁價格下方的免運提示：購物車小計加上這次要加入的金額，還差多少達到免運門檻。
 * 實際運費仍以結帳頁計算為準。
 */
export function computeFreeShippingGap(cartSubtotal: number, addAmount: number, threshold: number): FreeShippingGap {
  if (cartSubtotal >= threshold) return { status: 'already-free', remaining: 0 };
  const remaining = threshold - cartSubtotal - Math.max(0, addAmount);
  if (remaining <= 0) return { status: 'free-after-add', remaining: 0 };
  return { status: 'short', remaining };
}

export interface CartTotalsInput {
  subtotal: number;
  discountAmount: number;
  freeShippingThreshold: number;
  shippingFee: number;
  /** 已選用且符合門檻的免運折扣碼 */
  hasFreeShippingCoupon?: boolean;
}

export interface CartTotalsEstimate {
  discountedSubtotal: number;
  shippingFee: number;
  isFreeShipping: boolean;
  /** 折扣後距離免運門檻還差多少；已免運時為 0 */
  amountToFreeShipping: number;
  estimatedTotal: number;
}

/**
 * 購物車的預估金額：免運資格以折扣後小計判斷，與結帳頁的運費規則一致。
 * 只是預估，最終運費與應付金額以結帳頁為準。
 */
export function estimateCartTotals({
  subtotal,
  discountAmount,
  freeShippingThreshold,
  shippingFee,
  hasFreeShippingCoupon = false,
}: CartTotalsInput): CartTotalsEstimate {
  const discountedSubtotal = Math.max(0, subtotal - Math.max(0, discountAmount));
  const reachedThreshold = discountedSubtotal >= freeShippingThreshold;
  const isFreeShipping = reachedThreshold || hasFreeShippingCoupon;
  const estimatedShipping = isFreeShipping ? 0 : Math.max(0, shippingFee);
  return {
    discountedSubtotal,
    shippingFee: estimatedShipping,
    isFreeShipping,
    amountToFreeShipping: isFreeShipping ? 0 : freeShippingThreshold - discountedSubtotal,
    estimatedTotal: discountedSubtotal + estimatedShipping,
  };
}
