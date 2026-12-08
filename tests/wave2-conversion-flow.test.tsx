import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  matchArticleTopic,
  selectArticleRecommendedProducts,
  type ArticleProductCandidate,
} from '../src/domain/articleRecommendations';
import {
  isMemberPerkFreeShippingCode,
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

const SAMPLE_CATALOG: ArticleProductCandidate[] = [
  {
    id: 'gid://shopify/Product/1',
    name: 'Saengak 平衡調理私密潔淨慕斯',
    productType: '每日清潔',
    tags: ['私密清潔', '慕斯'],
    price: 645,
    image: 'https://cdn.shopify.com/mousse.jpg',
    availableForSale: true,
  },
  {
    id: 'gid://shopify/Product/2',
    name: '親膚安全私密除毛刀',
    productType: '女性護理',
    tags: ['除毛刀'],
    price: 299,
    image: 'https://cdn.shopify.com/razor.jpg',
    availableForSale: true,
  },
  {
    id: 'gid://shopify/Product/3',
    name: '冰絲無痕平口安全褲',
    productType: '舒適穿著',
    tags: ['安全褲', '無痕內褲', '冰絲'],
    price: 249,
    image: 'https://cdn.shopify.com/safety-shorts.jpg',
    availableForSale: true,
  },
  {
    id: 'gid://shopify/Product/4',
    name: '冰絲無痕中腰三角褲',
    productType: '舒適穿著',
    tags: ['無痕內褲', '冰絲'],
    price: 199,
    image: 'https://cdn.shopify.com/seamless.jpg',
    availableForSale: true,
  },
  {
    id: 'gid://shopify/Product/5',
    name: '棉質高腰防漏生理褲',
    productType: '舒適穿著',
    tags: ['生理褲', '防漏'],
    price: 299,
    image: 'https://cdn.shopify.com/period.jpg',
    availableForSale: true,
  },
  {
    id: 'gid://shopify/Product/6',
    name: 'Saengak 益生菌私密養膚濕巾',
    productType: '女性護理',
    tags: ['濕巾', '生理期'],
    price: 20,
    image: 'https://cdn.shopify.com/wipes.jpg',
    availableForSale: true,
  },
  {
    id: 'gid://shopify/Product/7',
    name: '已售完冰絲安全褲',
    productType: '舒適穿著',
    tags: ['安全褲', '冰絲'],
    price: 199,
    image: 'https://cdn.shopify.com/soldout.jpg',
    availableForSale: false,
  },
];

describe('Wave 2 轉換流程優化回歸測試', () => {
  describe('1. 專欄文章對題推薦商品 (articleRecommendations)', () => {
    it('安全褲文章優先推薦安全褲與無痕內褲，分類 CTA 指向「舒適內搭」且售完排後', () => {
      const plan = selectArticleRecommendedProducts(
        { handle: 'safety-shorts-underwear', title: '安全褲還要穿內褲嗎？' },
        SAMPLE_CATALOG,
        2,
      );

      expect(plan.pillar.name).toBe('舒適內搭');
      expect(plan.ctaHref).toBe(`/products?category=${encodeURIComponent('舒適內搭')}`);
      expect(plan.products[0]?.name).toBe('冰絲無痕平口安全褲');
      expect(plan.products.map((p) => p.name)).not.toContain('已售完冰絲安全褲');
    });

    it('生理褲文章對應「生理期照護」並優先推薦生理褲與濕巾', () => {
      const plan = selectArticleRecommendedProducts(
        { handle: 'period-underwear-guide', title: '生理褲是什麼？' },
        SAMPLE_CATALOG,
        2,
      );

      expect(plan.pillar.name).toBe('生理期照護');
      expect(plan.products[0]?.name).toBe('棉質高腰防漏生理褲');
    });

    it('除毛文章對應「私密保養」並優先推薦除毛刀', () => {
      const topic = matchArticleTopic({ handle: 'intimate-shaving-razor-guide', title: '私密處除毛可以自己來嗎' });
      expect(topic.pillar.name).toBe('私密保養');

      const plan = selectArticleRecommendedProducts(
        { handle: 'intimate-shaving-razor-guide', title: '私密處除毛可以自己來嗎' },
        SAMPLE_CATALOG,
        2,
      );
      expect(plan.products[0]?.name).toBe('親膚安全私密除毛刀');
    });
  });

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

    it('已達免運（剩餘差額 <= 0）時不回傳推薦', () => {
      expect(selectCartUpsellProducts([], upsellCatalog, 0, 2)).toEqual([]);
    });

    it('只有 status === issued 且代碼相符時才視為首單免運生效', () => {
      expect(isMemberPerkFreeShippingCode('lc8x9k2m', { coupon_code: 'LC8X9K2M', status: 'issued' })).toBe(true);
      expect(isMemberPerkFreeShippingCode('LC8X9K2M', { coupon_code: 'LC8X9K2M', status: 'used' })).toBe(false);
      expect(isMemberPerkFreeShippingCode('LC8X9K2M', { coupon_code: 'LC8X9K2M', status: 'expired' })).toBe(false);
      expect(isMemberPerkFreeShippingCode('WELCOME100', { coupon_code: 'LC8X9K2M', status: 'issued' })).toBe(false);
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

  describe('4. 文章頁與商品頁轉換結構回歸', () => {
    it('文章頁包含手機文首折疊目錄、文末對題選品與精簡商品查詢', () => {
      const blogCode = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/blog/page.tsx'), 'utf8');
      expect(blogCode).toContain('data-testid="mobile-article-toc"');
      expect(blogCode).toContain('data-testid="article-contextual-products"');
      expect(blogCode).toContain("fields: 'list'");
      expect(blogCode).toContain("calc(var(--marquee-height) + 64px)");
    });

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
  });
});
