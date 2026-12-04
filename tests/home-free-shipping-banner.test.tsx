import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import HeroSection from '../src/pages/home/components/HeroSection';
import FreeShippingBanner, { FreeShippingBannerView } from '../src/pages/home/components/FreeShippingBanner';
import { homeHero } from '../src/content/homeHero';
import { resolveShippingMethods } from '../src/domain/shippingMethods';

const render = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

describe('home hero (LUCISSI-style split banner)', () => {
  const html = render(<HeroSection />);

  it('has one h1, the category buttons and the free-shipping line', () => {
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain(`>${homeHero.title}</h1>`);
    for (const href of ['/products?category=私密保養', '/products?category=舒適內搭', '/products?category=生理期照護', '/products', '/best-rated', '/promotion']) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html).toContain('台灣宅配單筆滿 NT$1,500 免運');
  });

  it('is a single static slide, not a carousel', () => {
    expect(html).not.toContain('輪播');
    expect(html.match(/<img/g)).toHaveLength(1);
  });

  it('only lets the description wrap after 「：」 and 「，」', () => {
    expect(html).toContain('<span class="inline-block">LUCISSI 的日常照護系列：</span>');
    expect(html).toContain('<span class="inline-block">與生理期的每一天。</span>');
  });
});

describe('home free-shipping banner', () => {
  it('shows the default threshold and home delivery methods before settings load', () => {
    const html = render(<FreeShippingBanner />);
    expect(html).toContain('滿額免運</h2>');
    expect(html).toContain('單筆滿 NT$1,500 即享免運');
    expect(html).toContain('黑貓宅配、順豐宅配皆適用');
    expect(html).toContain('href="/products"');
  });

  it('uses the site_settings threshold and mentions pickup when it is enabled', () => {
    const html = render(<FreeShippingBannerView methods={resolveShippingMethods({ freeShippingThreshold: 1200, pickupEnabled: true })} />);
    expect(html).toContain('單筆滿 NT$1,200 即享免運');
    expect(html).toContain('宅配與超商取貨皆適用');
  });
});
