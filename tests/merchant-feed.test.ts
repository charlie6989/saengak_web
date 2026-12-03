import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../api/share/product.js';
import { toProductSeoRecord, type ProductSeoRecord } from '../api/_lib/document-head.js';
import { formatFeedPrice, merchantFeedItem, merchantFeedItems, renderMerchantFeed } from '../api/_lib/merchant-feed.js';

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
