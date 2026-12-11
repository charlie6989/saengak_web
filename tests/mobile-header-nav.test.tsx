import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ga = vi.fn();
const ph = vi.fn();
vi.mock('../src/lib/analytics', () => ({ trackEvent: (...args: unknown[]) => ga(...args) }));
vi.mock('../src/lib/posthog', () => ({ capturePosthogEvent: (...args: unknown[]) => ph(...args) }));

import Header from '../src/components/feature/Header';
import { AuthContext, type AuthContextType } from '../src/contexts/AuthContext';
import { CartProvider } from '../src/contexts/CartContext';
import { trackNavClick } from '../src/lib/funnelEvents';

const readSrc = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

function makeAuthValue(): AuthContextType {
  return {
    user: null,
    session: null,
    role: null,
    isAdmin: false,
    isLoading: false,
    isConfigured: true,
    signOut: async () => undefined,
    refreshSession: async () => undefined,
  };
}

function renderHeader(pathname = '/') {
  return renderToStaticMarkup(
    <AuthContext.Provider value={makeAuthValue()}>
      <CartProvider>
        <MemoryRouter initialEntries={[pathname]}>
          <Header />
        </MemoryRouter>
      </CartProvider>
    </AuthContext.Provider>,
  );
}

describe('手機導覽移到頂部列（2026-12-11）', () => {
  beforeEach(() => {
    ga.mockClear();
    ph.mockClear();
  });

  it('手機頂部列有選單、Logo、搜尋與購物車', () => {
    const html = renderHeader();
    const start = html.indexOf('data-testid="mobile-header"');
    expect(start).toBeGreaterThan(-1);
    const mobileHeader = html.slice(start, html.indexOf('</header>', start));
    expect(mobileHeader).toContain('data-testid="mobile-menu-button"');
    expect(mobileHeader).toContain('aria-label="開啟主選單"');
    expect(mobileHeader).toContain('aria-expanded="false"');
    expect(mobileHeader).toContain('href="/"');
    expect(mobileHeader).toContain('data-testid="mobile-search-button"');
    expect(mobileHeader).toContain('data-testid="mobile-cart-button"');
    // 0 件時不顯示數量
    expect(mobileHeader).not.toContain('data-testid="mobile-cart-badge"');
  });

  it('底部懸浮導覽列已移除，不再有底部漸層或膠囊按鈕', () => {
    const header = readSrc('src/components/feature/Header.tsx');
    expect(header).not.toContain('hideMobileBottomNav');
    expect(header).not.toContain('fixed bottom-0 left-0 right-0');
    expect(header).not.toContain('slideUp');
    const html = renderHeader();
    expect(html).not.toContain('>選單</span>');
    expect(html).not.toContain('>購物車</span>');
  });

  it('商品頁也顯示同一個頂部列，購買列保留在底部', () => {
    const product = readSrc('src/pages/product/page.tsx');
    expect(product).toContain('<Header />');
    expect(product).not.toContain('hideMobileBottomNav');
    expect(product).toContain('data-testid="mobile-buy-bar"');
  });

  it('手機選單從頂部列下方展開，不再為底部列預留留白', () => {
    const header = readSrc('src/components/feature/Header.tsx');
    expect(header).toContain("top: 'calc(var(--marquee-height) + 64px)'");
    expect(header).not.toContain('pb-[calc(8rem+env(safe-area-inset-bottom))]');
    const footer = readSrc('src/components/feature/Footer.tsx');
    expect(footer).not.toMatch(/\bpb-32\b/);
    expect(footer).toContain('env(safe-area-inset-bottom)');
  });

  it('手機選單蓋過商品頁購買列，開搜尋或購物車時先收起選單', () => {
    const header = readSrc('src/components/feature/Header.tsx');
    const product = readSrc('src/pages/product/page.tsx');
    expect(product).toMatch(/fixed inset-x-0 bottom-0 z-50[^"]*"?[\s\S]{0,400}data-testid="mobile-buy-bar"/);
    expect(header).toContain('className="fixed inset-x-0 bottom-0 z-[55] lg:hidden"');
    const search = header.slice(header.indexOf('const handleSearchIconClick'), header.indexOf('const handleMobileMenuToggle'));
    expect(search).toContain('setIsMobileMenuOpen(false)');
    const cart = header.slice(header.indexOf('const handleCartClick'), header.indexOf('const handleSearchIconClick'));
    expect(cart).toContain('setIsMobileMenuOpen(false)');
  });

  it('導覽按鈕點擊同時送 GA4 與 PostHog，只帶按鈕、裝置與路徑', () => {
    trackNavClick('cart', 'mobile', '/products');
    const props = { nav_target: 'cart', nav_device: 'mobile', page_path: '/products' };
    expect(ga).toHaveBeenCalledWith('nav_click', props);
    expect(ph).toHaveBeenCalledWith('nav_click', props);
  });

  it('分析工具出錯不影響導覽', () => {
    ga.mockImplementationOnce(() => {
      throw new Error('ga down');
    });
    expect(() => trackNavClick('search', 'desktop', '/')).not.toThrow();
    expect(ph).toHaveBeenCalledTimes(1);
  });

  it('Header 的四個導覽按鈕都有記錄點擊', () => {
    const header = readSrc('src/components/feature/Header.tsx');
    expect(header).toContain("handleSearchIconClick('mobile')");
    expect(header).toContain("handleSearchIconClick('desktop')");
    expect(header).toContain("handleCartClick('mobile')");
    expect(header).toContain("handleCartClick('desktop')");
    expect(header).toContain("trackNav('menu', 'mobile')");
    expect(header).toContain("trackNav('account', 'desktop')");
  });
});
