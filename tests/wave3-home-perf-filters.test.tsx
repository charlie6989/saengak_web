import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import HeroSection from '../src/pages/home/components/HeroSection';
import PillarSection from '../src/pages/home/components/PillarSection';
import ProductCard from '../src/components/feature/ProductCard';
import SearchOverlay, { POPULAR_SEARCH_TERMS } from '../src/components/feature/SearchOverlay';

const readSrc = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

describe('Wave 3: 首頁結構、商品卡片統一、篩選優化與效能瘦身', () => {
  describe('3-1 首頁 Hero 方案 B 與 6 區結構重整', () => {
    it('HeroSection 呈現 1 主 CTA（/products）與 3 個照護分類按鈕', () => {
      const html = renderToStaticMarkup(
        <MemoryRouter>
          <HeroSection />
        </MemoryRouter>,
      );

      expect(html).toContain('立即選購全部商品');
      expect(html).toContain('bg-brand');
      expect(html).toContain('href="/products?category=私密保養"');
      expect(html).toContain('href="/products?category=舒適內搭"');
      expect(html).toContain('href="/products?category=生理期照護"');
      expect(html).not.toContain('href="/best-rated"');
      expect(html).not.toContain('href="/promotion"');
    });

    it('PillarSection 標題改為「依日常情境挑選」且不重複 Hero H1', () => {
      const html = renderToStaticMarkup(
        <MemoryRouter>
          <PillarSection />
        </MemoryRouter>,
      );

      expect(html).toContain('依日常情境挑選');
      expect(html).not.toContain('貼近身體的，');
    });

    it('首頁將 ProductSection 前置至 Hero 後方、移除 BrandSection 且不使用整頁重載連結', () => {
      const homeCode = readSrc('src/pages/home/page.tsx');
      const productSectionCode = readSrc('src/pages/home/components/ProductSection.tsx');

      expect(homeCode).not.toContain('BrandSection');
      expect(homeCode).not.toContain('<a href="/community"');
      expect(homeCode.indexOf('<HeroSection')).toBeLessThan(homeCode.indexOf('<ProductSection'));
      expect(homeCode.indexOf('<ProductSection')).toBeLessThan(homeCode.indexOf('<FreeShippingBanner'));
      expect(homeCode.indexOf('<FreeShippingBanner')).toBeLessThan(homeCode.indexOf('<PillarSection'));
      expect(productSectionCode).toContain('grid-cols-2');
      expect(productSectionCode).toContain('查看全部商品');
    });
  });

  describe('3-2 商品卡片統一與 /best-rated', () => {
    it('ProductCard 支援組合特惠與單買合計標示，移除重複折扣百分比與舊式 cm 留白', () => {
      const html = renderToStaticMarkup(
        <MemoryRouter>
          <ProductCard
            product={{
              id: 'gid://shopify/Product/9901',
              name: 'SAENGAK｜私密日常保養超值組',
              price: 990,
              originalPrice: 1200,
              image: 'https://cdn.shopify.com/s/files/1/demo/bundle.jpg',
              description: '溫和潔淨慕斯搭配修護噴霧。',
              tags: ['超值組合'],
              availableForSale: true,
            }}
          />
        </MemoryRouter>,
      );

      expect(html).toContain('組合特惠');
      expect(html).toContain('單買合計 ');
      expect(html).toContain('查看特惠組合');
      expect(html).not.toContain('-18%');

      const cardCode = readSrc('src/components/feature/ProductCard.tsx');
      expect(cardCode).not.toContain('0.5cm');
      expect(cardCode).not.toContain('onMouseEnter={(e) =>');
    });

    it('SolutionSection 共用 ProductCard 且使用 SPA Link 導向 /community', () => {
      const solutionCode = readSrc('src/pages/home/components/SolutionSection.tsx');
      expect(solutionCode).toContain("import ProductCard from '../../../components/feature/ProductCard'");
      expect(solutionCode).toContain('<ProductCard');
      expect(solutionCode).not.toContain('0.5cm');
      expect(solutionCode).not.toContain('<a href="/community"');
      expect(solutionCode).toContain('<Link to="/community"');
    });

    it('/best-rated 使用 fields: list 與響應式 2/4 欄網格', () => {
      const bestRatedCode = readSrc('src/pages/best-rated/page.tsx');
      expect(bestRatedCode).toContain("fields: 'list'");
      expect(bestRatedCode).toContain('grid-cols-2');
      expect(bestRatedCode).toContain('xl:grid-cols-4');
    });
  });

  describe('3-3 搜尋彈窗與商品篩選頁優化', () => {
    it('SearchOverlay 明確標示商品搜尋並提供真實有貨熱門詞', () => {
      const html = renderToStaticMarkup(
        <MemoryRouter>
          <SearchOverlay isOpen onClose={() => {}} />
        </MemoryRouter>,
      );

      expect(html).toContain('搜尋商品名稱、材質或品項…');
      expect(html).toContain('商品搜尋');
      expect(html).not.toContain('全站搜尋（商品 / 文章）');
      expect(POPULAR_SEARCH_TERMS).not.toContain('敏感肌');
      expect(POPULAR_SEARCH_TERMS).toContain('無痕內褲');
      expect(POPULAR_SEARCH_TERMS).toContain('生理褲');
    });

    it('/products 篩選頁移除無效用途與回饋數排序、改為有貨篩選與 NT$ 價格區間，且手機顯示排序文字', () => {
      const searchPageCode = readSrc('src/pages/search/page.tsx');

      expect(searchPageCode).not.toContain('usageOptions');
      expect(searchPageCode).not.toContain("'回饋數'");
      expect(searchPageCode).not.toContain('200000');
      expect(searchPageCode).toContain('僅顯示有貨商品');
      expect(searchPageCode).toContain('價格區間');
      expect(searchPageCode).toContain('NT$500 以下');
      expect(searchPageCode).not.toContain('hidden sm:inline text-sm text-gray-700">{sortBy}');
    });
  });

  describe('3-4 移除 framer-motion 與清理 Header 舊資料', () => {
    it('全專案不再依賴 framer-motion', () => {
      const pkg = JSON.parse(readSrc('package.json')) as { dependencies?: Record<string, string> };
      expect(pkg.dependencies?.['framer-motion']).toBeUndefined();

      for (const rel of [
        'src/components/feature/SearchOverlay.tsx',
        'src/pages/search/page.tsx',
        'src/pages/community/page.tsx',
      ]) {
        expect(readSrc(rel)).not.toContain('framer-motion');
      }
    });

    it('Header 共用 AuthContext 且不再靜態引入 mocks/userData 或直接呼叫 supabase.auth', () => {
      const headerCode = readSrc('src/components/feature/Header.tsx');
      expect(headerCode).toContain('AuthContext');
      expect(headerCode).not.toContain('mocks/userData');
      expect(headerCode).not.toContain('supabase.auth');

      for (const rel of [
        'src/pages/login/page.tsx',
        'src/pages/register/page.tsx',
        'src/pages/profile/page.tsx',
      ]) {
        expect(readSrc(rel)).not.toMatch(/^import\s+.*from\s+['"]\.\.\/\.\.\/mocks\/userData['"]/m);
      }
    });
  });
});
