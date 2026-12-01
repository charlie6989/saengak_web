import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ isCartOpen: false, sidebarImported: false }));

vi.mock('../src/contexts/CartContext', () => ({
  useCart: () => ({ isCartOpen: state.isCartOpen, setIsCartOpen: () => undefined }),
}));

// 真正的側欄只有在第一次打開時才會被動態載入
vi.mock('../src/components/feature/CartSidebar', () => {
  state.sidebarImported = true;
  return { default: () => <div data-testid="cart-sidebar">購物車內容</div> };
});

import LazyCartSidebar from '../src/components/feature/LazyCartSidebar';

describe('購物車側欄按需載入', () => {
  it('沒打開過時不輸出任何東西，也不載入側欄程式', () => {
    state.isCartOpen = false;
    expect(renderToStaticMarkup(<LazyCartSidebar />)).toBe('');
    expect(state.sidebarImported).toBe(false);
  });

  it('打開時先顯示遮罩與側欄外框，讓點擊立即有反應', () => {
    state.isCartOpen = true;
    const html = renderToStaticMarkup(<LazyCartSidebar />);
    expect(html).toContain('購物車載入中');
    expect(html).toContain('aria-label="關閉購物車"');
  });

  it('主程式不再直接引用側欄與 i18next', () => {
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app).not.toMatch(/from ['"]\.\/components\/feature\/CartSidebar['"]/);
    expect(app).not.toMatch(/from ['"][^'"]*i18n/);
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    for (const name of ['i18next', 'react-i18next', 'i18next-browser-languagedetector']) {
      expect(pkg.dependencies?.[name]).toBeUndefined();
    }
  });
});
