import { isProductSoldOut, pickInitialVariant } from './algorithms';
import type { MemberPerk } from '../lib/memberPerk';

export interface CartItemRef {
  id: string;
}

export interface UpsellVariant {
  id: string;
  title: string;
  price: number;
  availableForSale?: boolean;
  quantityAvailable?: number;
}

export interface UpsellProductCandidate {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  availableForSale?: boolean;
  variants?: UpsellVariant[];
}

export interface CartUpsellItem {
  id: string;
  variantId: string;
  variantTitle: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
}

function normalizeId(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (trimmed.includes('gid://shopify/Product/')) {
    return trimmed.split('/').pop() || trimmed;
  }
  return trimmed;
}

/** 判斷目前選用的折扣碼是否為會員本人的可用首單免運碼（partner_member_perks）。 */
export function isMemberPerkFreeShippingCode(
  selectedCouponCode: string,
  memberPerk: MemberPerk | null | undefined,
): boolean {
  if (!memberPerk || memberPerk.status !== 'issued') return false;
  const code = selectedCouponCode.trim().toUpperCase();
  const perkCode = (memberPerk.coupon_code || '').trim().toUpperCase();
  return Boolean(code && perkCode && code === perkCode);
}

/**
 * 挑選購物車「湊免運推薦」商品：
 * - 排除購物車已有商品、已售完或沒有可售規格的商品
 * - 優先挑選價格能幫助跨過剩餘免運差額（且不致過高）的實用品項，最多 limit 件
 */
export function selectCartUpsellProducts(
  cartItems: CartItemRef[],
  catalog: UpsellProductCandidate[],
  remainingForFreeShipping: number,
  limit = 2,
): CartUpsellItem[] {
  if (!catalog || catalog.length === 0 || remainingForFreeShipping <= 0 || limit <= 0) {
    return [];
  }

  const inCart = new Set(cartItems.map((item) => normalizeId(item.id)).filter(Boolean));
  const candidates: Array<{ item: CartUpsellItem; distance: number; crossesThreshold: boolean; index: number }> = [];

  catalog.forEach((product, index) => {
    const id = normalizeId(product.id);
    if (!id || inCart.has(id) || isProductSoldOut(product)) return;

    const initialVariant = product.variants && product.variants.length > 0
      ? pickInitialVariant(product.variants)
      : undefined;
    if (product.variants && product.variants.length > 0 && !initialVariant) return;
    if (initialVariant && initialVariant.availableForSale === false) return;

    const price = Number(initialVariant?.price ?? product.price);
    if (!Number.isFinite(price) || price <= 0) return;

    const variantId = initialVariant?.id || product.id;
    const variantTitle = initialVariant?.title || 'Default Title';
    const crossesThreshold = price >= remainingForFreeShipping;
    // 優先選「剛好跨過差額且不超過太多」或「差額的一半左右方便小額加購」的商品
    const distance = crossesThreshold
      ? price - remainingForFreeShipping
      : (remainingForFreeShipping - price) + 150;

    candidates.push({
      item: {
        id: product.id,
        variantId,
        variantTitle,
        name: product.name,
        price,
        originalPrice: product.originalPrice,
        image: product.image,
      },
      distance,
      crossesThreshold,
      index,
    });
  });

  candidates.sort((a, b) => a.distance - b.distance || a.index - b.index);
  return candidates.slice(0, limit).map((c) => c.item);
}
