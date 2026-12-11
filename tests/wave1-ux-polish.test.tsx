import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import AuthModal from '../src/components/feature/AuthModal';
import Header from '../src/components/feature/Header';
import { AuthContext, type AuthContextType } from '../src/contexts/AuthContext';
import { CartProvider } from '../src/contexts/CartContext';
import {
  GUEST_FAVORITES_STORAGE_KEY,
  normalizeFavoriteProductId,
  readGuestFavoriteIds,
  writeGuestFavoriteIds,
} from '../src/contexts/FavoritesContext';
import { WelcomeContent } from '../src/pages/welcome/page';

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function makeAuthValue(user: AuthContextType['user'] = null): AuthContextType {
  return {
    user,
    session: null,
    role: null,
    isAdmin: false,
    isLoading: false,
    isConfigured: true,
    signOut: async () => undefined,
    refreshSession: async () => undefined,
  };
}

describe('Wave 1 UX 止血修復回歸測試', () => {
  describe('1. Tailwind v4 遮罩透明度（禁止已移除的 bg-opacity-*）', () => {
    it('src/ 下不可殘留 bg-opacity-* 類別，避免遮罩變成 100% 純黑', () => {
      const files = collectSourceFiles(path.resolve(process.cwd(), 'src'));
      const offenders: string[] = [];
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf8');
        if (/\bbg-opacity-\d+/.test(content)) {
          offenders.push(path.relative(process.cwd(), file));
        }
      }
      expect(offenders).toEqual([]);
    });
  });

  describe('2. AuthModal 移除多餘藍色導頁框與修正遮罩', () => {
    it('default 模式直接呈現登入表單，不顯示「使用獨立頁面獲得更好的體驗」', () => {
      const html = renderToStaticMarkup(
        <MemoryRouter>
          <AuthModal isOpen mode="login" purpose="default" onClose={() => undefined} />
        </MemoryRouter>,
      );

      expect(html).toContain('bg-black/50');
      expect(html).not.toContain('bg-opacity-50');
      expect(html).not.toContain('使用獨立頁面獲得更好的體驗');
      expect(html).toContain('忘記密碼？');
    });
  });

  describe('3. Header 桌面導覽與購物車徽章', () => {
    it('桌面導覽列包含「優惠活動」，且購物車 0 件時不顯示桌面徽章', () => {
      const html = renderToStaticMarkup(
        <AuthContext.Provider value={makeAuthValue()}>
          <CartProvider>
            <MemoryRouter initialEntries={['/']}>
              <Header />
            </MemoryRouter>
          </CartProvider>
        </AuthContext.Provider>,
      );

      expect(html).toContain('href="/promotion"');
      expect(html).toContain('優惠活動');
      expect(html).not.toContain('data-testid="desktop-cart-badge"');
      expect(html).not.toContain('#EF4444');
    });
  });

  describe('4. /welcome 新會員歡迎頁改版', () => {
    it('新會員顯示歡迎加入與三個照護分類連結，不含過時「目前未公告新會員折扣」文字', () => {
      const now = '2026-12-09T01:00:00.000Z';
      const user = {
        id: 'user-1',
        email: 'member@example.com',
        created_at: now,
        last_sign_in_at: now,
        user_metadata: { name: '小語' },
      } as unknown as AuthContextType['user'];

      const html = renderToStaticMarkup(
        <AuthContext.Provider value={makeAuthValue(user)}>
          <MemoryRouter initialEntries={['/welcome']}>
            <WelcomeContent user={{ email: 'member@example.com', created_at: now, last_sign_in_at: now, user_metadata: { name: '小語' } }} />
          </MemoryRouter>
        </AuthContext.Provider>,
      );

      expect(html).toContain('歡迎加入 LUCISSI CARE！');
      expect(html).toContain('ph-no-capture');
      expect(html).toContain('私密保養');
      expect(html).toContain('舒適內搭');
      expect(html).toContain('生理期照護');
      expect(html).toContain('href="/products"');
      expect(html).toContain('href="/profile"');
      expect(html).not.toContain('目前未公告新會員折扣或免運門檻');
      expect(html).not.toContain('交易狀態透明');
    });

    it('回訪會員顯示「歡迎回來」', () => {
      const html = renderToStaticMarkup(
        <AuthContext.Provider value={makeAuthValue()}>
          <MemoryRouter initialEntries={['/welcome']}>
            <WelcomeContent
              user={{
                email: 'member@example.com',
                created_at: '2026-10-01T00:00:00.000Z',
                last_sign_in_at: '2026-12-09T01:00:00.000Z',
              }}
            />
          </MemoryRouter>
        </AuthContext.Provider>,
      );

      expect(html).toContain('歡迎回來');
    });
  });

  describe('5. 收藏功能接通與移除文章假書籤', () => {
    it('normalizeFavoriteProductId 統一去掉 Shopify Product GID 前綴', () => {
      expect(normalizeFavoriteProductId('gid://shopify/Product/7828435107907')).toBe('7828435107907');
      expect(normalizeFavoriteProductId('7828435107907')).toBe('7828435107907');
      expect(normalizeFavoriteProductId(7828435107907)).toBe('7828435107907');
      expect(normalizeFavoriteProductId('  ')).toBe('');
    });

    it('未登入訪客收藏可安全讀寫與去重', () => {
      const store = new Map<string, string>();
      const memoryStorage = {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      };

      writeGuestFavoriteIds(['gid://shopify/Product/101', '101', '202'], memoryStorage);
      expect(store.has(GUEST_FAVORITES_STORAGE_KEY)).toBe(true);
      expect(readGuestFavoriteIds(memoryStorage)).toEqual(['101', '202']);
    });

    it('ProductCard 使用 useFavorites，SolutionSection 共用 ProductCard，BlogArticle 不含假書籤 state', () => {
      const productCardCode = fs.readFileSync(path.resolve(process.cwd(), 'src/components/feature/ProductCard.tsx'), 'utf8');
      const solutionCode = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/home/components/SolutionSection.tsx'), 'utf8');
      const blogCode = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/blog/page.tsx'), 'utf8');

      expect(productCardCode).toContain('useFavorites');
      expect(solutionCode).toContain('ProductCard');
      expect(blogCode).not.toContain('isBookmarked');
    });
  });
});
