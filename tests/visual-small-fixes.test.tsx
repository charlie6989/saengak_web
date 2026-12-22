import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import ProductCard from '../src/components/feature/ProductCard';
import { cardSummary } from '../src/domain/productCardText';

// 2026-12-22 整體視覺審視後的小調整：首頁免運連結、商品卡一行重點、文章非醫療聲明。
const baseProduct = {
  id: 'gid://shopify/Product/1',
  name: 'Saengak 益生菌私密養膚濕巾',
  image: '',
  price: 20,
  description: '如水般溫和的濕巾，隨身擦拭私密部位外部，維持清爽。',
  productType: '每日清潔',
  vendor: 'SAENGAK',
  availableForSale: true,
};

function renderCard(product: Record<string, unknown>) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <ProductCard product={product as never} />
    </MemoryRouter>,
  );
}

describe('商品卡的一行重點', () => {
  it('有副標時顯示副標、不再顯示描述第一句', () => {
    const html = renderCard({ ...baseProduct, subtitle: '韓國製造｜弱酸性 pH 5.5｜可沖散濕巾' });
    expect(html).toContain('韓國製造｜弱酸性 pH 5.5｜可沖散濕巾');
    expect(html).not.toContain('如水般溫和的濕巾');
    expect(html).toContain('line-clamp-2');
  });

  it('沒有副標時才用描述第一句', () => {
    const html = renderCard(baseProduct);
    expect(html).toContain('如水般溫和的濕巾');
  });

  it('cardSummary：副標優先，空白副標時用描述第一句', () => {
    expect(cardSummary('  中腰｜雙層底襠 ', '描述。第二句')).toBe('中腰｜雙層底襠');
    expect(cardSummary('  ', '描述，第一句。第二句')).toBe('描述 第一句');
    expect(cardSummary(undefined, '')).toBe('');
  });

  it('列表、首頁、熱銷頁都把副標傳給卡片', () => {
    for (const file of ['src/pages/search/page.tsx', 'src/pages/home/components/ProductSection.tsx', 'src/pages/best-rated/page.tsx']) {
      expect(readFileSync(file, 'utf8')).toMatch(/subtitle: (p|product)\.subtitle/);
    }
  });
});

describe('首頁主視覺的免運連結', () => {
  it('首單免運啟用時寫首單門檻並連到優惠頁，否則維持一般門檻', () => {
    const code = readFileSync('src/pages/home/components/HeroSection.tsx', 'utf8');
    expect(code).toContain("firstOrderOffer ? firstOrderSummary(firstOrderOffer.minSpend) : shippingHeadline(shipping)");
    expect(code).toContain("to={firstOrderOffer ? '/promotion' : '/faq'}");
  });
});

describe('文章非醫療聲明', () => {
  it('縮成一行小字，保留不能取代診斷與就醫提醒', () => {
    const code = readFileSync('src/pages/blog/page.tsx', 'utf8');
    expect(code).toContain('data-testid="article-medical-notice"');
    expect(code).toContain('不能取代醫師診斷；身體不適請諮詢婦產科醫師');
    expect(code).not.toContain('日常衛教與生活保養說明</strong>');
  });
});
