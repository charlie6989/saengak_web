import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

const cart = vi.hoisted(() => ({ price: 680 }));

vi.mock('../src/contexts/CartContext', () => ({
  useCart: () => ({
    items: [{ id: 'gid://shopify/Product/1', name: '測試商品', price: cart.price, quantity: 1, image: '/a.webp' }],
    removeFromCart: () => undefined,
    updateQuantity: () => undefined,
    clearCart: () => undefined,
    getTotalPrice: () => cart.price,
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

function renderCart(price: number) {
  cart.price = price;
  return renderToStaticMarkup(
    <MemoryRouter>
      <CartSidebar />
    </MemoryRouter>,
  );
}

describe('cart estimated total', () => {
  it('adds the cheapest home rate (順豐宅配 NT$130) below the free-shipping threshold', () => {
    const html = renderCart(680);
    expect(html).toContain('預估運費');
    expect(html).toMatch(/cart-estimated-shipping.*130/);
    expect(html).toContain('預估總計');
    expect(html).toMatch(/cart-estimated-total[^>]*>NT\$810/);
    expect(html).toContain('運費與最終金額以結帳頁為準');
    expect(html).not.toContain('總結帳金額');
  });

  it('shows free shipping at NT$1,500 and leaves it out of the total', () => {
    const html = renderCart(1500);
    expect(html).toMatch(/cart-estimated-shipping.*免運/);
    expect(html).toMatch(/cart-estimated-total[^>]*>NT\$1,500/);
    expect(html).toContain('已達成免運門檻');
  });

  it('keeps one scroll area on mobile with the total and checkout button pinned at the bottom', () => {
    const html = renderCart(680);
    const body = html.slice(html.indexOf('data-testid="cart-scroll-body"'), html.indexOf('data-testid="cart-checkout-bar"'));
    const bar = html.slice(html.indexOf('data-testid="cart-checkout-bar"'));
    expect(body).toContain('測試商品');
    expect(body).toContain('cart-footer');
    expect(body).not.toContain('cart-estimated-total');
    expect(bar).toMatch(/cart-estimated-total[^>]*>NT\$810/);
    expect(bar).toContain('登入會員後結帳');
    expect(html).not.toContain('max-h-[65dvh]');
    expect(html).not.toContain('cart-shipping-fee-summary');
  });
});
