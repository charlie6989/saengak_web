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

  it('has one h1, one primary CTA, the 3 care pillar buttons and the free-shipping line', () => {
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain(`>${homeHero.title}</h1>`);
    expect(html).toContain(`href="${homeHero.primaryCta.href}"`);
    expect(html).toContain(homeHero.primaryCta.label);
    for (const href of ['/products?category=私密保養', '/products?category=舒適內搭', '/products?category=生理期照護']) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html).not.toContain('href="/best-rated"');
    expect(html).not.toContain('href="/promotion"');
    // 讀到 site_settings 前超商取貨視為未開放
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
  it('shows the new-member first-order perk like lucissi.com when the perk is on', () => {
    const html = render(<FreeShippingBannerView methods={resolveShippingMethods({ pickupEnabled: true })} memberPerk />);
    expect(html).toContain('Member Perk</p>');
    expect(html).toContain('首單免運</h2>');
    expect(html).toContain('加入會員即可領取');
    expect(html).not.toContain('LUCISSI 官網會員');
    expect(html).toContain('<span class="inline-block">限本人首次購物使用一次，</span><span class="inline-block">60 天內有效</span>');
    expect(html).toContain('href="/promotion"');
    expect(html).toContain('註冊／登入領取代碼');
  });

  it('shows first-order free shipping without sign-up when the Shopify discount is active', () => {
    const html = render(
      <FreeShippingBannerView methods={resolveShippingMethods({ pickupEnabled: true })} memberPerk firstOrderOffer={{ code: 'FIRSTSHIP', minSpend: 199 }} />,
    );
    expect(html).toContain('首單免運</h2>');
    expect(html).toContain('滿 NT$199 就免運，不用註冊');
    expect(html).toContain('href="/products"');
    expect(html).not.toContain('註冊／登入領取代碼');
    expect(html).not.toContain('不限金額');
  });

  it('falls back to the free-shipping thresholds when the perk is off', () => {
    const html = render(<FreeShippingBannerView methods={resolveShippingMethods({ pickupEnabled: true })} memberPerk={false} />);
    expect(html).toContain('滿額免運</h2>');
    expect(html).toContain('超商取貨單筆滿 NT$699、宅配單筆滿 NT$1,500 免運');
    expect(html).toContain('href="/products"');

    const homeOnly = render(<FreeShippingBannerView methods={resolveShippingMethods({ freeShippingThreshold: 1200 })} memberPerk={false} />);
    expect(homeOnly).toContain('單筆滿 NT$1,200 免運');
    expect(homeOnly).toContain('<span class="inline-block">黑貓宅配、</span><span class="inline-block">順豐宅配皆適用</span>');
  });

  it('renders without crashing from site settings', () => {
    expect(render(<FreeShippingBanner />)).toContain('id="free-shipping-title"');
  });
});
