import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../api/share/product.js';
import { careSpecFields, productOptions, toProductSeoRecord, type ProductSeoRecord } from '../api/_lib/document-head.js';
import { colorFromOption, feedMaterial, feedTitle, formatFeedPrice, merchantFeedItem, merchantFeedItems, productColors, renderMerchantFeed } from '../api/_lib/merchant-feed.js';

afterEach(() => vi.unstubAllGlobals());

const mousseNode = {
  id: 'gid://shopify/Product/7819899994179',
  title: 'Saengak 平衡調理私密潔淨慕斯',
  handle: 'saengak-mousse',
  description: '弱酸配方，\n微米泡沫。',
  vendor: 'SAENGAK',
  productType: '每日清潔',
  tags: ['SAENGAK'],
  availableForSale: true,
  featuredImage: { url: 'https://cdn.shopify.com/mousse.jpg', width: 1200, height: 1500, altText: null },
  images: { nodes: [{ url: 'https://cdn.shopify.com/mousse.jpg' }, { url: 'https://cdn.shopify.com/mousse-2.jpg' }] },
  priceRange: { minVariantPrice: { amount: '321.0' } },
  variants: {
    nodes: [
      { sku: 'SG-DC-MOUSSE-160ML', availableForSale: false, price: { amount: '645.0' } },
      { sku: 'SG-DC-MOUSSE-30ML', availableForSale: true, price: { amount: '321.0' } },
    ],
  },
};

const record = (node: Record<string, unknown>): ProductSeoRecord => {
  const product = toProductSeoRecord(node);
  if (!product) throw new Error('fixture did not parse');
  return product;
};

describe('apparel color and material', () => {
  const pantiesNode = {
    ...mousseNode,
    id: 'gid://shopify/Product/7800000000001',
    title: '雲朵棉混紡中腰三角褲',
    description: '中腰三角剪裁。',
    vendor: 'LUCISSI CARE',
    productType: '舒適穿著',
    tags: ['內褲'],
    variants: {
      nodes: [
        { sku: 'A-BLUE-M', availableForSale: false, price: { amount: '290.0' }, selectedOptions: [{ name: '顏色', value: '霧光藍' }, { name: '尺寸', value: 'M' }] },
        { sku: 'A-WHITE-M', availableForSale: true, price: { amount: '290.0' }, selectedOptions: [{ name: '顏色', value: '奶油白' }, { name: '尺寸', value: 'M' }] },
      ],
    },
    options: [{ name: '顏色', optionValues: [{ name: '霧光藍' }, { name: '奶油白' }] }, { name: '尺寸', optionValues: [{ name: 'M' }, { name: 'L' }] }],
  };
  const apparel = (node: Record<string, unknown>, texture?: string): ProductSeoRecord => ({
    ...record(node),
    feedInfo: { highlights: [], careInstructions: [], options: productOptions(node) },
    careSpecs: texture ? { texture } : {},
  });

  it('reads colors from a color option or from 規格 values that combine color and size', () => {
    expect(colorFromOption('顏色', '霧光藍')).toBe('霧光藍');
    expect(colorFromOption('規格', '午夜藍,M (40~55kg)')).toBe('午夜藍');
    expect(colorFromOption('規格', '[款式一] 隱形中腰無痕內褲-翠綠幽夢,M（40-49kg）')).toBe('翠綠幽夢');
    expect(colorFromOption('規格', '杏仁白')).toBe('杏仁白');
    expect(colorFromOption('規格', 'M (40-50kg)')).toBeUndefined();
    expect(colorFromOption('尺寸', 'M')).toBeUndefined();
    expect(productColors([{ name: '規格', values: ['極雅黑,M（40-50kg）', '極雅黑,L（50-60kg）', '霧灰色,M（40-50kg）'] }])).toEqual(['極雅黑', '霧灰色']);
  });

  it('takes the main fabric from care_specs without percentages', () => {
    expect(feedMaterial('主布：棉 46.7%、嫘縈（再生纖維素纖維）46.3%、彈性纖維 7%；底襠：嫘縈 100%')).toBe('棉/嫘縈/彈性纖維');
    expect(feedMaterial('主布：尼龍 90%、彈性纖維 10%；底襠：嫘縈（再生纖維）95%、彈性纖維 5%')).toBe('尼龍/彈性纖維');
    expect(feedMaterial(undefined)).toBeUndefined();
  });

  it('marks the default variant color, the main fabric and the available colors for apparel only', () => {
    const item = merchantFeedItem(apparel(pantiesNode, '主布：棉 95%、彈性纖維 5%；底襠：棉 100%'))!;
    // 第一個有貨的規格（奶油白）是商品頁預設規格
    expect(item.color).toBe('奶油白');
    expect(item.material).toBe('棉/彈性纖維');
    expect(item.description).toContain('可選顏色：霧光藍、奶油白。');
    const xml = renderMerchantFeed([item]);
    expect(xml).toContain('<g:color>奶油白</g:color>');
    expect(xml).toContain('<g:material>棉/彈性纖維</g:material>');

    // 沒有填材質就不標，不另寫
    expect(merchantFeedItem(apparel(pantiesNode))!.material).toBeUndefined();
    // 非服飾不標顏色與材質
    const mousse = merchantFeedItem(apparel({ ...mousseNode, options: [{ name: '容量規格', optionValues: [{ name: '160ml' }] }] }, '泡沫潔淨露'))!;
    expect(mousse.color).toBeUndefined();
    expect(mousse.material).toBeUndefined();
    expect(mousse.description).not.toContain('可選顏色');
  });
});

describe('merchant feed item', () => {
  it('uses the product page default variant price, canonical url, brand and all distinct images', () => {
    const item = merchantFeedItem(record(mousseNode));

    expect(item).toEqual({
      id: '7819899994179',
      title: 'Saengak 平衡調理私密潔淨慕斯',
      description: '弱酸配方， 微米泡沫。',
      link: 'https://lucissicare.com/product/7819899994179',
      imageLink: 'https://cdn.shopify.com/mousse.jpg',
      additionalImageLinks: ['https://cdn.shopify.com/mousse-2.jpg'],
      availability: 'in_stock',
      // 第一個有貨的規格（30 ml）是商品頁預設選取的規格
      price: '321 TWD',
      brand: 'SAENGAK',
      productType: '每日清潔',
      mpn: undefined,
    });
  });

  it('marks sold-out products and gives single-variant products their SKU as mpn', () => {
    const item = merchantFeedItem(record({
      ...mousseNode,
      availableForSale: false,
      variants: { nodes: [{ sku: 'SG-WH-SPRAY-30ML', availableForSale: false, price: { amount: '689.0' } }] },
    }));

    expect(item?.availability).toBe('out_of_stock');
    expect(item?.price).toBe('689 TWD');
    expect(item?.mpn).toBe('SG-WH-SPRAY-30ML');
  });

  it('skips products Google would reject: no image or no price', () => {
    expect(merchantFeedItem(record({ ...mousseNode, featuredImage: null, images: { nodes: [] } }))).toBeNull();
    expect(merchantFeedItem(record({ ...mousseNode, priceRange: { minVariantPrice: { amount: '0' } }, variants: { nodes: [] } }))).toBeNull();
  });

  it('formats whole and fractional TWD prices', () => {
    expect(formatFeedPrice(99)).toBe('99 TWD');
    expect(formatFeedPrice(99.5)).toBe('99.50 TWD');
  });
});

describe('merchant feed title and description from Shopify details', () => {
  const detailed: ProductSeoRecord = {
    ...record(mousseNode),
    feedInfo: {
      subtitle: '韓國製造｜弱酸性 pH 5.5｜無香料泡沫潔淨',
      highlights: ['弱酸配方', '細緻綿密泡沫：溫和清潔外部。', '無香料配方'],
      careInstructions: ['使用前請充分搖勻。', '以清水徹底沖淨。'],
    },
    careSpecs: { volume: '160 ml／30 ml', origin: '韓國', ingredients: '水、丁二醇' },
  };

  it('appends subtitle words the name does not already have', () => {
    expect(merchantFeedItem(detailed)?.title).toBe('Saengak 平衡調理私密潔淨慕斯 韓國製造 弱酸性 pH 5.5 無香料泡沫潔淨');
    expect(feedTitle('純棉高腰舒適內褲', '高腰｜純棉無縫｜素色與印花')).toBe('純棉高腰舒適內褲 純棉無縫 素色與印花');
    expect(feedTitle('雲朵純棉中腰三角褲', undefined)).toBe('雲朵純棉中腰三角褲');
    expect(feedTitle('A'.repeat(140), '一二三四五六七八九十十一')).toHaveLength(150);
  });

  it('adds highlights not already in the description, specs and usage notes', () => {
    expect(merchantFeedItem(detailed)?.description).toBe(
      '弱酸配方， 微米泡沫。 產品特點：細緻綿密泡沫：溫和清潔外部；無香料配方。'
      + ' 規格：160 ml／30 ml。產地：韓國。成分：水、丁二醇。'
      + ' 使用與保養：使用前請充分搖勻；以清水徹底沖淨。',
    );
  });

  it('reads care_specs JSON and ignores invalid or unknown values', () => {
    expect(careSpecFields({ careSpecs: { value: '{"volume":" 30 ml ","origin":"韓國","other":"x","texture":1}' } }))
      .toEqual({ volume: '30 ml', origin: '韓國' });
    expect(careSpecFields({ careSpecs: { value: 'not json' } })).toEqual({});
    expect(careSpecFields({})).toEqual({});
  });
});

describe('merchant feed xml', () => {
  it('escapes text and strips characters XML does not allow', () => {
    const xml = renderMerchantFeed(merchantFeedItems([record({ ...mousseNode, title: 'A & B <慕斯>\u0007' })]));

    expect(xml).toContain('<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">');
    expect(xml).toContain('<g:title>A &amp; B &lt;慕斯&gt;</g:title>');
    expect(xml).toContain('<g:condition>new</g:condition>');
    expect(xml).toContain('<g:identifier_exists>no</g:identifier_exists>');
    expect(xml).not.toContain('\u0007');
  });
});

describe('GET /merchant-feed.xml (?feed=merchant)', () => {
  const page = (nodes: unknown[], hasNextPage = false, endCursor: string | null = null) =>
    new Response(JSON.stringify({ data: { products: { nodes, pageInfo: { hasNextPage, endCursor } } } }));

  it('reads every page from Shopify, hides test products and serves cacheable xml', async () => {
    const testProduct = { ...mousseNode, id: 'gid://shopify/Product/1', title: '金流驗收測試商品（請勿購買）' };
    const second = { ...mousseNode, id: 'gid://shopify/Product/2', title: '第二頁商品' };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(page([mousseNode, testProduct], true, 'cursor-1'))
      .mockResolvedValueOnce(page([second]));
    vi.stubGlobal('fetch', fetchMock);

    const response = await GET(new Request('https://lucissicare.com/api/share/product?feed=merchant'));
    const xml = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/xml; charset=utf-8');
    expect(response.headers.get('cache-control')).toContain('s-maxage=3600');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).variables).toEqual({ first: 100, after: 'cursor-1' });
    expect(xml).toContain('<g:id>7819899994179</g:id>');
    expect(xml).toContain('<g:id>2</g:id>');
    expect(xml).not.toContain('請勿購買');
  });

  it('asks Shopify for the detail metafields and puts them in title and description', async () => {
    const fetchMock = vi.fn().mockResolvedValue(page([{
      ...mousseNode,
      subtitle: { value: '韓國製造｜無香料' },
      highlights: { value: '["無香料配方"]' },
      careInstructions: { value: '["使用前請充分搖勻。"]' },
      careSpecs: { value: '{"origin":"韓國"}' },
    }]));
    vi.stubGlobal('fetch', fetchMock);

    const xml = await (await GET(new Request('https://lucissicare.com/api/share/product?feed=merchant'))).text();

    const query: string = JSON.parse(fetchMock.mock.calls[0][1].body).query;
    expect(query).toContain('key: "care_specs"');
    expect(query).not.toContain('lifestyle_showcase');
    expect(xml).toContain('<g:title>Saengak 平衡調理私密潔淨慕斯 韓國製造 無香料</g:title>');
    expect(xml).toContain('產品特點：無香料配方。 產地：韓國。 使用與保養：使用前請充分搖勻。</g:description>');
  });

  it('returns 503 instead of an empty feed when Shopify fails or has no products', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('error', { status: 500 })));
    const failed = await GET(new Request('https://lucissicare.com/api/share/product?feed=merchant'));
    expect(failed.status).toBe(503);
    expect(failed.headers.get('cache-control')).toBe('no-store');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(page([])));
    const empty = await GET(new Request('https://lucissicare.com/api/share/product?feed=merchant'));
    expect(empty.status).toBe(503);
  });

  it('returns 503 when every product is filtered out for missing images or prices', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(page([{ ...mousseNode, featuredImage: null, images: { nodes: [] } }])));
    const response = await GET(new Request('https://lucissicare.com/api/share/product?feed=merchant'));
    expect(response.status).toBe(503);
  });

  it('returns 503 instead of a truncated feed when the catalog exceeds the page limit', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(page([mousseNode], true, 'next')));
    vi.stubGlobal('fetch', fetchMock);
    const response = await GET(new Request('https://lucissicare.com/api/share/product?feed=merchant'));
    expect(response.status).toBe(503);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
