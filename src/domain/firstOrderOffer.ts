/**
 * 首單免運（店主 2026-12-20：不用註冊、滿 NT$199、訪客與會員都能用）。前台與 API 共用。
 *
 * - Shopify CARE 商店的一組公開免運折扣，代碼固定為 FIRST_ORDER_CODE，每位顧客限用一次。
 * - 是否開放與最低消費一律以 Shopify 折扣的實際設定為準（/api/shopify/discounts 的 firstOrderOffer）：
 *   在 Shopify 停用折扣，網站就不再顯示，也不會自動套用，不必改程式。
 * - 「首單」由 /api/create-shopify-cart 以結帳 Email 查詢 CARE 過去的訂單判斷。
 * 這個檔案也給伺服器使用，不可引用 React 或瀏覽器專用模組。
 */
export const FIRST_ORDER_CODE = 'FIRSTSHIP';

export interface FirstOrderOffer {
  code: string;
  minSpend: number;
}

export function isFirstOrderCode(code: string | null | undefined): boolean {
  return (code || '').trim().toUpperCase() === FIRST_ORDER_CODE;
}

/** 檢查 API 回傳的 firstOrderOffer；格式不符或代碼不同一律視為未開放。 */
export function parseFirstOrderOffer(value: unknown): FirstOrderOffer | null {
  if (!value || typeof value !== 'object') return null;
  const { code, minSpend } = value as { code?: unknown; minSpend?: unknown };
  if (typeof code !== 'string' || !isFirstOrderCode(code)) return null;
  if (typeof minSpend !== 'number' || !Number.isFinite(minSpend) || minSpend < 0) return null;
  return { code: FIRST_ORDER_CODE, minSpend };
}

export interface FirstOrderInput {
  offer: FirstOrderOffer | null;
  subtotal: number;
  /** 目前配送方式的滿額免運門檻；已達門檻就不必用掉首單免運 */
  freeShippingThreshold: number;
  /** 顧客自己選用的折扣碼；首單免運不能與其他折扣併用 */
  selectedCode: string;
  /** 已知不是首次購物（會員有訂單，或伺服器已拒絕這個 Email） */
  ineligible: boolean;
}

export type FirstOrderState =
  | { status: 'none' }
  | { status: 'short'; remaining: number; minSpend: number }
  | { status: 'applied'; code: string };

/** 購物車的首單免運狀態：未達最低消費時提示差額，達到後自動套用。 */
export function resolveFirstOrder({ offer, subtotal, freeShippingThreshold, selectedCode, ineligible }: FirstOrderInput): FirstOrderState {
  if (!offer || ineligible || selectedCode.trim() || subtotal <= 0) return { status: 'none' };
  if (subtotal >= freeShippingThreshold) return { status: 'none' };
  if (subtotal < offer.minSpend) return { status: 'short', remaining: offer.minSpend - subtotal, minSpend: offer.minSpend };
  return { status: 'applied', code: offer.code };
}
