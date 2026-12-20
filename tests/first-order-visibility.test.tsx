import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ArticleProductCard from '../src/components/feature/ArticleProductCard';
import AnnouncementText from '../src/components/feature/AnnouncementText';
import FirstOrderNote from '../src/components/feature/FirstOrderNote';
import { buildFaqItems } from '../src/content/faq';
import { firstOrderSummary, promotionFirstOrderText } from '../src/content/promotionGuide';
import { fetchLiveFirstOrderOffer, renderLlmsTxt } from '../src/domain/llmsTxt';
import { resolveShippingMethods } from '../src/domain/shippingMethods';

const offer = { code: 'FIRSTSHIP', minSpend: 199 };
const shipping = resolveShippingMethods({ pickupEnabled: true });
const product = { id: 'gid://shopify/Product/1', name: '測試商品', title: '測試商品', price: 57, image: 'https://cdn.shopify.com/a.jpg' } as any;

describe('首單免運露出：折扣開放才顯示，停用就消失', () => {
  it('金額依折扣設定，沒有最低消費時不寫滿 NT$0', () => {
    expect(firstOrderSummary(199)).toBe('首次購物滿 NT$199 免運，不用註冊');
    expect(firstOrderSummary(0)).toBe('首次購物免運，不用註冊');
    expect(promotionFirstOrderText(250)).toContain('首次購物滿 NT$250 免運，不用註冊，購物車自動套用；');
  });

  it('頂部公告列：開放時手機一句、桌機加滿額免運；停用時換回原本的滿額免運', () => {
    const text = (current: typeof offer | null) => renderToStaticMarkup(<AnnouncementText offer={current} />);
    expect(text(offer)).toContain('<span class="sm:hidden">LUCISSI 的日常照護系列｜首次購物滿 NT$199 免運</span>');
    expect(text(offer)).toContain('首次購物滿 NT$199 免運，不用註冊<span class="hidden lg:inline">｜超商取貨滿 NT$699、宅配滿 NT$1,500 免運</span>');
    expect(text(null)).toBe('<span class="sm:hidden">LUCISSI 的日常照護系列｜超商取貨滿 NT$699 免運</span><span class="hidden sm:inline">LUCISSI 的日常照護系列｜超商取貨滿 NT$699、宅配滿 NT$1,500 免運</span>');
    expect(readFileSync('src/components/feature/Header.tsx', 'utf8')).toContain('<AnnouncementText offer={announcedOffer} />');
  });

  it('文章頁商品區', () => {
    const card = (current: typeof offer | null) => renderToStaticMarkup(
      <MemoryRouter><ArticleProductCard products={[product]} articleHandle="a" firstOrderOffer={current} /></MemoryRouter>,
    );
    expect(card(offer)).toContain('首次購物滿 NT$199 免運，不用註冊');
    expect(card(null)).toContain('測試商品');
    expect(card(null)).not.toContain('首次購物');
    expect(renderToStaticMarkup(<FirstOrderNote offer={null} />)).toBe('');
    // 手機的正文商品卡與桌機右側欄都要有
    const page = readFileSync('src/pages/blog/page.tsx', 'utf8');
    expect(page).toContain('firstOrderOffer={firstOrderOffer}');
    expect(page).toContain('<FirstOrderNote offer={firstOrderOffer}');
  });

  it('常見問題多一題，接在運費計算之後；其他題不變', () => {
    const closed = buildFaqItems(shipping);
    const open = buildFaqItems(shipping, offer);
    expect(closed.some((item) => item.id === 'first-order')).toBe(false);
    expect(open.filter((item) => item.id !== 'first-order')).toEqual(closed);
    const at = open.findIndex((item) => item.id === 'first-order');
    expect(open[at - 1].question).toBe('配送費用如何計算？');
    expect(open[at]).toMatchObject({ category: 'shipping', answer: expect.stringContaining('首次購物滿 NT$199 免運') });
  });

  it('llms.txt 在購物說明列出', () => {
    const text = renderLlmsTxt([], [], offer);
    expect(text.slice(text.indexOf('## 購物說明'), text.indexOf('## 關於'))).toContain('- 首單免運：首次購物滿 NT$199 免運');
    expect(renderLlmsTxt([], [])).not.toContain('首單免運：');
  });

  it('建置時讀正式站的優惠狀態；未開放回傳 null，讀取失敗丟出錯誤', async () => {
    const reply = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as any;
    const open = reply({ firstOrderOffer: offer });
    expect(await fetchLiveFirstOrderOffer(open)).toEqual(offer);
    expect(open.mock.calls[0][0]).toBe('https://lucissicare.com/api/shopify/discounts');
    expect(await fetchLiveFirstOrderOffer(reply({ firstOrderOffer: null }))).toBeNull();
    await expect(fetchLiveFirstOrderOffer(reply({}, 502))).rejects.toThrow('HTTP 502');
  });
});
