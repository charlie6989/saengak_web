import { supabase, isSupabaseConfigured } from './supabase';
import {
  DEFAULT_PICKUP_SHIPPING_FEE,
  isStorePickupPreviewOverride,
  isVercelPreviewHostname,
  parsePickupPoint,
  type DeliveryMethod,
  type PickupCarrier,
  type PickupPoint,
} from '../domain/pickupPoints';
import { isHomeMethodId, type HomeMethodId } from '../domain/shippingMethods';

export interface StorePickupSettings {
  enabled: boolean;
  shippingFee: number;
  /** 順豐宅配運費（site_settings.sf_home_shipping_fee）；沒有設定時用程式預設值 */
  sfHomeShippingFee?: number;
  /** 超商取貨免運門檻（site_settings.pickup_free_shipping_threshold）；沒有設定時用程式預設值 */
  pickupFreeShippingThreshold?: number;
}

const DISABLED: StorePickupSettings = { enabled: false, shippingFee: DEFAULT_PICKUP_SHIPPING_FEE };
const validFee = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

/** 預覽部署（*.vercel.app）且建置時設定 VITE_STORE_PICKUP_PREVIEW_ENABLED=true 才為 true；正式網域永遠 false。 */
export function isStorePickupPreviewEnabled(
  flag: string | undefined = import.meta.env.VITE_STORE_PICKUP_PREVIEW_ENABLED,
  hostname: string = typeof window === 'undefined' ? '' : window.location.hostname,
): boolean {
  return isStorePickupPreviewOverride(flag, isVercelPreviewHostname(hostname));
}

/**
 * 讀取公開設定 site_settings.store_pickup_enabled、pickup_shipping_fee、sf_home_shipping_fee、pickup_free_shipping_threshold；讀取失敗一律視為關閉。
 * 預覽部署可用 isStorePickupPreviewEnabled 開啟（見 src/domain/pickupPoints.ts）。
 * 建立結帳時伺服器會再檢查一次開關並以門市清單確認門市。
 */
export async function fetchStorePickupSettings(previewEnabled: boolean = isStorePickupPreviewEnabled()): Promise<StorePickupSettings> {
  if (!isSupabaseConfigured) return previewEnabled ? { ...DISABLED, enabled: true } : DISABLED;
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('key, value')
      .in('key', ['store_pickup_enabled', 'pickup_shipping_fee', 'sf_home_shipping_fee', 'pickup_free_shipping_threshold']);
    if (error || !Array.isArray(data)) return previewEnabled ? { ...DISABLED, enabled: true } : DISABLED;
    const values = Object.fromEntries(data.map((row: { key: string; value: unknown }) => [row.key, row.value]));
    const fee = values.pickup_shipping_fee;
    const sfFee = values.sf_home_shipping_fee;
    const pickupThreshold = values.pickup_free_shipping_threshold;
    return {
      enabled: previewEnabled || values.store_pickup_enabled === true,
      shippingFee: validFee(fee) ? fee : DEFAULT_PICKUP_SHIPPING_FEE,
      ...(validFee(sfFee) ? { sfHomeShippingFee: sfFee } : {}),
      ...(validFee(pickupThreshold) && pickupThreshold > 0 ? { pickupFreeShippingThreshold: pickupThreshold } : {}),
    };
  } catch {
    return previewEnabled ? { ...DISABLED, enabled: true } : DISABLED;
  }
}

export class PickupSearchError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
    this.name = 'PickupSearchError';
  }
}

export async function searchPickupPoints(carrier: PickupCarrier, query: string, signal?: AbortSignal): Promise<PickupPoint[]> {
  const params = new URLSearchParams({ carrier, q: query.trim() });
  let response: Response;
  try {
    response = await fetch(`/api/pickup-points?${params}`, { method: 'GET', signal });
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') throw error;
    throw new PickupSearchError('無法連線到門市查詢服務，請檢查網路後再試。');
  }
  const data = (await response.json().catch(() => ({}))) as { points?: unknown; code?: string };
  if (!response.ok) {
    if (data.code === 'STORE_PICKUP_DISABLED') throw new PickupSearchError('超商取貨目前暫停服務，請改選宅配。', data.code);
    if (data.code === 'PICKUP_SEARCH_INVALID') throw new PickupSearchError('請輸入門市名稱、路名或區域。', data.code);
    throw new PickupSearchError('門市清單暫時無法讀取，請稍後再試，或改選宅配。', data.code);
  }
  return Array.isArray(data.points)
    ? data.points.map(parsePickupPoint).filter((point): point is PickupPoint => Boolean(point))
    : [];
}

const STORAGE_KEY = 'cart.deliverySelection';

export interface DeliverySelection {
  method: DeliveryMethod;
  pickupPoint: PickupPoint | null;
  /** 宅配選黑貓宅配或順豐宅配；沒選過時為 null（預設最便宜的宅配） */
  homeMethod: HomeMethodId | null;
}

/**
 * 沒選過配送方式時的預設：超商取貨（2026-12-22 起，原本是宅配）。
 * 商品頁寫的是「超商取貨運費 NT$69」，購物車卻預設宅配估 NT$130，新客打開購物車會覺得突然變貴。
 * 後台關閉超商取貨時，購物車的 isPickupSelected 會是 false，照常顯示宅配。
 */
export const DEFAULT_DELIVERY_METHOD: DeliveryMethod = 'pickup';

/** 記住上次選的配送方式與門市，方便回頭結帳；沒有紀錄或讀取失敗就用 DEFAULT_DELIVERY_METHOD。 */
export function loadDeliverySelection(): DeliverySelection {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { method: DEFAULT_DELIVERY_METHOD, pickupPoint: null, homeMethod: null };
    const parsed = JSON.parse(raw) as { method?: unknown; pickupPoint?: unknown; homeMethod?: unknown };
    const pickupPoint = parsePickupPoint(parsed.pickupPoint) ?? null;
    return {
      method: parsed.method === 'pickup' ? 'pickup' : 'home',
      pickupPoint,
      homeMethod: isHomeMethodId(parsed.homeMethod) ? parsed.homeMethod : null,
    };
  } catch {
    return { method: DEFAULT_DELIVERY_METHOD, pickupPoint: null, homeMethod: null };
  }
}

export function saveDeliverySelection(selection: DeliverySelection): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  } catch {
    // 無痕模式或儲存空間不可用：不影響結帳
  }
}
