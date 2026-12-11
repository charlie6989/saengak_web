import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  isMemberPerkFreeShippingCode,
  isMemberPerkSpent,
  isMemberPerkUsable,
  selectCartUpsellProducts,
  type UpsellProductCandidate,
} from '../src/domain/cartUpsell';

const cartState = vi.hoisted(() => ({
  items: [] as Array<{ id: string; name: string; price: number; quantity: number; image: string }>,
}));

vi.mock('../src/contexts/CartContext', () => ({
  useCart: () => ({
    items: cartState.items,
    addToCart: () => undefined,
    removeFromCart: () => undefined,
    updateQuantity: () => undefined,
    clearCart: () => undefined,
    getTotalPrice: () => cartState.items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    isCartOpen: true,
    setIsCartOpen: () => undefined,
    validateAndPruneCart: async () => undefined,
    prunedNotice: null,
    setPrunedNotice: () => undefined,
  }),
}));

vi.mock('../src/contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, isLoading: false }),
}));

import CartSidebar from '../src/components/feature/CartSidebar';

describe('Wave 2 轉換流程優化回歸測試（購物車與商品頁；文章推薦由 src/domain/articleProducts.ts 處理）', () => {
  describe('2. 購物車湊免運推薦與首單免運識別 (cartUpsell)', () => {
    const upsellCatalog: UpsellProductCandidate[] = [
      {
        id: 'gid://shopify/Product/6',
        name: '濕巾',
        price: 20,
        image: '/wipes.jpg',
        availableForSale: true,
        variants: [{ id: 'v6', title: '單片', price: 20, availableForSale: true }],
      },
      {
        id: 'gid://shopify/Product/1',
        name: '私密潔淨慕斯',
        price: 645,
        image: '/mousse.jpg',
        availableForSale: true,
        variants: [{ id: 'v1', title: '150ml', price: 645, availableForSale: true }],
      },
      {
        id: 'gid://shopify/Product/3',
        name: '安全褲',
        price: 249,
        image: '/shorts.jpg',
        availableForSale: true,
        variants: [{ id: 'v3', title: 'M', price: 249, availableForSale: true }],
      },
      {
        id: 'gid://shopify/Product/7',
        name: '已售完商品',
        price: 660,
        image: '/out.jpg',
        availableForSale: false,
        variants: [{ id: 'v7', title: 'M', price: 660, availableForSale: false }],
      },
    ];

    it('排除購物車已有商品與已售完商品，並選出有助湊免運的項目', () => {
      const picked = selectCartUpsellProducts(
        [{ id: '6' }],
        upsellCatalog,
        659,
        2,
      );

      expect(picked.map((p) => p.name)).toEqual(['私密潔淨慕斯', '安全褲']);
      expect(picked.every((p) => p.id !== 'gid://shopify/Product/6' && p.name !== '已售完商品')).toBe(true);
    });

    it('有多個尺寸／顏色的商品不放進一鍵加入推薦（避免替顧客選錯尺寸）', () => {
      const withSizes: UpsellProductCandidate[] = [
        {
          id: 'gid://shopify/Product/8',
          name: '多尺寸內褲',
          price: 650,
          image: '/briefs.jpg',
          availableForSale: true,
          variants: [
            { id: 'v8m', title: 'M', price: 650, availableForSale: true },
            { id: 'v8xl', title: 'XL', price: 650, availableForSale: true },
          ],
        },
        ...upsellCatalog,
      ];
      const picked = selectCartUpsellProducts([{ id: '6' }], withSizes, 659, 2);
      expect(picked.map((p) => p.name)).not.toContain('多尺寸內褲');
    });

    it('已達免運（剩餘差額 <= 0）時不回傳推薦', () => {
      expect(selectCartUpsellProducts([], upsellCatalog, 0, 2)).toEqual([]);
    });

    it('只有 status === issued 且代碼相符時才視為首單免運生效', () => {
      expect(isMemberPerkFreeShippingCode('lc8x9k2m', { coupon_code: 'LC8X9K2M', status: 'issued' })).toBe(true);
      expect(isMemberPerkFreeShippingCode('LC8X9K2M', { coupon_code: 'LC8X9K2M', status: 'used' })).toBe(false);
      expect(isMemberPerkFreeShippingCode('LC8X9K2M', { coupon_code: 'LC8X9K2M', status: 'expired' })).toBe(false);
      expect(isMemberPerkFreeShippingCode('WELCOME100', { coupon_code: 'LC8X9K2M', status: 'issued' })).toBe(false);
    });

    it('狀態仍是 issued 但已過 expires_at 的首單免運碼不算有效（資料庫只在訂單結算時改成 expired）', () => {
      const now = Date.parse('2026-12-11T00:00:00Z');
      const expired = { coupon_code: 'LC8X9K2M', status: 'issued' as const, expires_at: '2026-12-10T00:00:00Z' };
      const valid = { coupon_code: 'LC8X9K2M', status: 'issued' as const, expires_at: '2027-01-10T00:00:00Z' };
      expect(isMemberPerkFreeShippingCode('LC8X9K2M', expired, now)).toBe(false);
      expect(isMemberPerkUsable(expired, now)).toBe(false);
      expect(isMemberPerkSpent(expired, now)).toBe(true);
      expect(isMemberPerkFreeShippingCode('LC8X9K2M', valid, now)).toBe(true);
      expect(isMemberPerkSpent(valid, now)).toBe(false);
      expect(isMemberPerkUsable({ coupon_code: 'LC8X9K2M', status: 'issued', expires_at: null }, now)).toBe(true);
    });

    it('為領取優惠而開的登入窗，登入後不會直接建立結帳', () => {
      const code = fs.readFileSync(path.resolve(process.cwd(), 'src/components/feature/CartSidebar.tsx'), 'utf8');
      expect(code).toContain("openAuthModal('claim')");
      expect(code).toContain("if (intent !== 'checkout') {");
      expect(code.indexOf("if (intent !== 'checkout') {")).toBeLessThan(code.indexOf('void submitCheckout();'));
      // 除了 openAuthModal 本身，不再有直接打開登入窗的地方（每個入口都要標明用途）
      expect(code.match(/setIsAuthModalOpen\(true\)/g)).toHaveLength(1);
    });
  });

  describe('3. 購物車空車 CTA 與 SPA 導頁檢查', () => {
    it('空購物車顯示「瀏覽全部商品」導引按鈕', () => {
      cartState.items = [];
      const html = renderToStaticMarkup(
        <MemoryRouter>
          <CartSidebar />
        </MemoryRouter>,
      );

      expect(html).toContain('data-testid="empty-cart-browse-button"');
      expect(html).toContain('瀏覽全部商品');
    });

    it('湊免運推薦的商品請求只發一次且不會被 effect 重跑丟棄（用 ref 而非 state 記錄）', () => {
      const code = fs.readFileSync(path.resolve(process.cwd(), 'src/components/feature/CartSidebar.tsx'), 'utf8');
      expect(code).toContain('upsellCatalogRequestedRef');
      expect(code).not.toContain('setHasLoadedUpsellCatalog');
      expect(code).toContain('}, [isCartOpen, items.length]);');
    });

    it('CartSidebar 不再使用整頁重載連結或 emoji 手機彈窗', () => {
      const code = fs.readFileSync(path.resolve(process.cwd(), 'src/components/feature/CartSidebar.tsx'), 'utf8');
      expect(code).not.toContain('window.location.href = `/product/');
      expect(code).not.toContain('<a href="/privacy"');
      expect(code).not.toContain('<a href="/return-policy"');
      expect(code).not.toContain('📱');
      expect(code).not.toContain('🚚');
      expect(code).toContain('handleClaimAndApplyMemberPerk');
    });
  });

  describe('4. 商品頁轉換結構回歸', () => {
    it('商品頁包含麵包屑、首單免運提示、3 頁籤 Calm Care 風格與常駐推薦區塊', () => {
      const productCode = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/product/page.tsx'), 'utf8');
      expect(productCode).toContain('data-testid="product-breadcrumb"');
      expect(productCode).toContain('data-testid="product-member-perk-hint"');
      expect(productCode).toContain('data-testid="product-related-section"');
      expect(productCode).toContain('useFavorites');
      expect(productCode).not.toContain('rgb(216, 214, 202)');
      expect(productCode).not.toContain('rgb(235, 243, 236)');
      expect(productCode).not.toContain('relatedWishlist');
    });

    it('商品頁的 productPillar hook 放在載入中／找不到商品的提早 return 之前（避免 hook 數量改變導致頁面崩潰）', () => {
      const productCode = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/product/page.tsx'), 'utf8');
      const hookAt = productCode.indexOf('const productPillar = useMemo(');
      const firstEarlyReturn = productCode.indexOf('  if (loading) {');
      expect(hookAt).toBeGreaterThan(-1);
      expect(firstEarlyReturn).toBeGreaterThan(-1);
      expect(hookAt).toBeLessThan(firstEarlyReturn);
    });
  });
});
