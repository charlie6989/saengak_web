import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import middleware, {
  SHELL_REQUEST_HEADER,
  canonicalRedirectPath,
  config,
  documentHeadFor,
  firstListingCardImages,
  handleRequest,
  productMainImage,
  RELATED_PRODUCT_LINKS,
  renderDocument,
} from '../middleware';
import { escapeHtml, injectHeadTags, injectPageFallback, toProductSeoRecord, type DocumentHead } from '../api/_lib/document-head';
import { seoForLocation } from '../src/lib/seo';
import { PRODUCT_CARD_IMAGE_WIDTH, PRODUCT_MAIN_IMAGE_SIZES, productMainImageSrc, productMainImageSrcSet } from '../src/lib/shopifyImage';
import { buildProductJsonLd } from '../src/lib/structuredData';
import { formatShopifyProduct, productsFromEdges } from '../src/lib/shopify';
import { LIST_PRODUCT_FRAGMENT, PRODUCT_LIST_DATA_ID, PRODUCT_LIST_VARIABLES, productsQuery } from '../src/lib/productListQuery';
import { readInlineProductList } from '../src/lib/productListPrefetch';
import { DEFAULT_FREE_SHIPPING_THRESHOLD, DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD, DEFAULT_SHIPPING_FEE } from '../src/domain/shipping';
import { HOME_HERO_PRELOAD_IMAGE, heroImageSrc, homeHero } from '../src/content/homeHero';
import { buildFaqItems } from '../src/content/faq';
import { freeShippingRule, resolveShippingMethods } from '../src/domain/shippingMethods';
import { siteContent } from '../src/content/site';
import { RETURN_POLICY_SECTIONS } from '../src/content/returnPolicy';
import { ABOUT_SELECTION_PRINCIPLES, ABOUT_STORY, ABOUT_TALK } from '../src/content/about';
import { CUSTOMER_SERVICE_INTRO } from '../src/content/customerService';
import { PROMOTION_FAQS } from '../src/content/promotionGuide';

const SHELL = readFileSync('index.html', 'utf8');
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36';
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

const productNode = (overrides: Record<string, unknown> = {}) => ({
  id: 'gid://shopify/Product/7819900551235',
  title: '冰絲無痕中腰三角褲',
  handle: 'ice-silk-brief',
  description: '涼感冰絲布料，\n無痕切邊。',
  vendor: 'LUCISSI',
  productType: '舒適內搭',
  tags: ['無痕'],
  availableForSale: true,
  seo: { title: null, description: null },
  featuredImage: { url: 'https://cdn.shopify.com/brief.jpg', width: 1200, height: 1500, altText: null },
  images: { nodes: [{ url: 'https://cdn.shopify.com/brief.jpg' }, { url: 'https://cdn.shopify.com/brief-2.jpg' }] },
  priceRange: { minVariantPrice: { amount: '680.0' } },
  variants: { nodes: [{ sku: 'BRIEF-M', availableForSale: true, price: { amount: '680.0' } }] },
  ...overrides,
});

type Answer = unknown | Error;
interface FakeShopify {
  product?: Answer;
  articles?: Answer;
  listing?: Answer;
  /** /products 內嵌用的列表查詢（GetProducts）回答的 products；沒給時回空列表。 */
  productList?: Answer;
}

/** 假的 fetch：/index.html 回殼層，Storefront 依查詢名稱回答；記錄 Storefront 查詢。 */
function fakeFetch(shopify: FakeShopify = {}, shell: { status?: number; contentType?: string } = {}) {
  const queries: Array<{ name: string; variables: Record<string, unknown> }> = [];
  const queryText = new Map<string, string>();
  const shellRequests: Headers[] = [];
  const answer = (value: Answer | undefined, key: string) => {
    if (value instanceof Error) throw value;
    return new Response(JSON.stringify({ data: { [key]: value ?? (key === 'product' ? null : { nodes: [] }) } }));
  };
  const impl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const target = String(input);
    if (target.endsWith('/index.html')) {
      shellRequests.push(new Headers(init?.headers));
      return new Response(SHELL, {
        status: shell.status ?? 200,
        headers: {
          'content-type': shell.contentType ?? 'text/html; charset=utf-8',
          'content-security-policy': "default-src 'self'",
          'content-length': '1',
          etag: '"shell"',
        },
      });
    }
    const body = JSON.parse(String(init?.body)) as { query: string; variables: Record<string, unknown> };
    const name = body.query.match(/query (\w+)/)?.[1] ?? '';
    queries.push({ name, variables: body.variables });
    queryText.set(name, body.query);
    if (name.startsWith('ProductSeo')) return answer(shopify.product, 'product');
    if (name === 'SeoArticles') return answer(shopify.articles, 'articles');
    if (name === 'SeoListing') return answer(shopify.listing, 'products');
    if (name === 'GetProducts') return answer(shopify.productList ?? { edges: [] }, 'products');
    throw new Error(`unexpected query ${name}`);
  }) as typeof fetch;
  return { impl, queries, queryText, shellRequests };
}

const request = (path: string, init: RequestInit & { ua?: string } = {}) =>
  new Request(`https://lucissicare.com${path}`, { ...init, headers: { 'user-agent': init.ua ?? CHROME, ...(init.headers as Record<string, string> | undefined) } });

const render = async (path: string, shopify: FakeShopify = {}, init: RequestInit & { ua?: string } = {}) => {
  const fake = fakeFetch(shopify);
  const response = await handleRequest(request(path, init), fake.impl);
  return { response, html: response.status === 200 || response.status === 404 ? await response.text() : '', ...fake };
};

const jsonLdBlocks = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json" data-seo-jsonld>([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]) as Record<string, any>);

describe('document head injection', () => {
  const head: DocumentHead = {
    title: '冰絲 "無痕" <內褲>｜LUCISSI CARE',
    description: 'Soft & cool',
    canonicalUrl: 'https://lucissicare.com/product/1',
    robots: 'index,follow',
    type: 'product',
    image: { url: 'https://cdn.shopify.com/a.jpg' },
    jsonLd: [{ '@type': 'Product', name: '</script><script>alert(1)</script>' }],
  };

  it('replaces the shell route tags once, escapes text and keeps unmanaged tags', () => {
    const html = injectHeadTags(SHELL, head);
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html.match(/name="description"/g)).toHaveLength(1);
    expect(html.match(/name="robots"/g)).toHaveLength(1);
    expect(html.match(/property="og:title"/g)).toHaveLength(1);
    expect(html.match(/property="og:image"/g)).toHaveLength(1);
    // 分享圖換成商品圖時，殼層品牌圖的尺寸不能留下
    expect(html).not.toContain('og:image:width');
    expect(html).toContain('<title>冰絲 &quot;無痕&quot; &lt;內褲&gt;｜LUCISSI CARE</title>');
    expect(html).toContain('<meta property="og:site_name" content="LUCISSI CARE" />');
    expect(html).toContain('<div id="root"></div>');
    expect(html).not.toContain('</script><script>alert(1)');
    expect(injectHeadTags(html, head)).toBe(html);
    expect(() => injectHeadTags('<html><body></body></html>', head)).toThrow();
  });

  it('fills only the empty root with escaped, visually hidden crawler text', () => {
    const html = '<body><div id="root"></div></body>';
    const filled = injectPageFallback(html, {
      heading: '<b>A&B</b>',
      price: 'NT$680',
      summary: '"$&" text',
      breadcrumbs: [{ name: '首頁', url: '/' }, { name: 'x"><script>', url: '/products?category=a&b=2' }, { name: 'A' }],
      links: [{ name: '商品', url: '/product/1' }],
    });
    expect(filled).toContain('<h1>&lt;b&gt;A&amp;B&lt;/b&gt;</h1>');
    expect(filled).toContain('<p>&quot;$&amp;&quot; text</p>');
    expect(filled).toContain('<a href="/products?category=a&amp;b=2">x&quot;&gt;&lt;script&gt;</a>');
    expect(filled).toContain('<li><a href="/product/1">商品</a></li>');
    expect(filled).toContain('clip:rect(0,0,0,0)');
    expect(filled).not.toContain('<script>');
    expect(injectPageFallback(filled, { heading: 'again', breadcrumbs: [] })).toBe(filled);
    expect(injectPageFallback(html)).toBe(html);
  });
});

describe('route table', () => {
  it('gives every router path a page head, and only unknown paths are not found', () => {
    const router = readFileSync('src/router/config.tsx', 'utf8');
    const paths = [...router.matchAll(/path:\s*'([^']+)'/g)]
      .map((match) => match[1])
      .filter((path) => path.startsWith('/') && path !== '/product-preview')
      .map((path) => path.replace('/*', '/gid:/shopify/Product/1').replace(':id', '7819900551235').replace(':handle', 'daily-feminine-care-guide'));
    expect(paths.length).toBeGreaterThan(30);
    for (const path of paths) expect(seoForLocation(path).notFound, path).not.toBe(true);
    for (const child of ['dashboard', 'products', 'orders', 'settings']) expect(seoForLocation(`/admin/${child}`).robots).toBe('noindex,nofollow');
    // 示範商品頁只在本機開發環境存在
    expect(seoForLocation('/product-preview').notFound).toBe(true);
    expect(seoForLocation('/no-such-page').notFound).toBe(true);
    expect(seoForLocation('/blog/Bad_Handle').notFound).toBe(true);
    expect(seoForLocation('/product/a/b').notFound).toBe(true);
  });

  it('gives each indexable page its own title and description', () => {
    const indexable = ['/', '/products', '/best-rated', '/promotion', '/about', '/community', '/faq', '/customer-service', '/return-policy', '/privacy', '/terms', '/adchoices', '/sitemap'];
    const heads = indexable.map((path) => seoForLocation(path));
    for (const head of heads) expect(head.robots, head.canonicalPath).toBe('index,follow');
    expect(new Set(heads.map((head) => head.title)).size).toBe(indexable.length);
    expect(new Set(heads.map((head) => head.description)).size).toBe(indexable.length);
    expect(seoForLocation('/').title).toBe('LUCISSI CARE｜私密處清潔保養・無痕內褲・生理褲');
    expect(seoForLocation('/faq').title).toBe('常見問題｜訂購、付款、配送與退換貨｜LUCISSI CARE');
    // Bing 建議：標題與說明不要太短（中文標題 20 字、說明 50 字以上）
    for (const head of heads) {
      expect(head.title.length, head.canonicalPath).toBeGreaterThanOrEqual(20);
      expect(head.description.length, head.canonicalPath).toBeGreaterThanOrEqual(50);
    }
  });

  it('gives noindex pages their own description instead of the home description', () => {
    const home = seoForLocation('/').description;
    expect(seoForLocation('/order-status').description).not.toBe(home);
    expect(seoForLocation('/order-status').description).toContain('訂單查詢');
  });

  it('keeps member, login, order lookup and admin pages out of the index', () => {
    for (const path of ['/login', '/register', '/profile', '/welcome', '/forgot-password', '/reset-password', '/auth/confirm', '/auth/callback', '/auth/v1/callback', '/admin', '/admin/orders', '/order-status']) {
      expect(seoForLocation(path).robots, path).toBe('noindex,nofollow');
    }
  });

  it('canonicalises product listings to the apex domain and keeps only category and collection', () => {
    expect(seoForLocation('/products', '?utm_source=line&sort=price').canonicalPath).toBe('/products');
    const category = seoForLocation('/products', '?category=私密保養&utm_source=line');
    expect(category.canonicalPath).toBe(`/products?category=${encodeURIComponent('私密保養')}`);
    expect(category.title).toBe('私密處清潔與保養｜慕斯、凝膠、噴霧、濕巾｜LUCISSI CARE');
    expect(seoForLocation('/products', '?category=舒適內搭').title).toBe('女生內褲｜無痕內褲、棉質內褲、安全褲｜LUCISSI CARE');
    expect(seoForLocation('/products', '?category=貼身穿著').title).toBe('女生內褲｜無痕內褲、棉質內褲、安全褲｜LUCISSI CARE');
    expect(seoForLocation('/products').title).toBe('全部商品｜私密處清潔保養、女生內褲與生理褲｜LUCISSI CARE');
    expect(seoForLocation('/products', '?q=凝膠').title).toBe('搜尋: 凝膠｜LUCISSI CARE');
    expect(seoForLocation('/community').title).toBe('LUCISSI Talk｜私密處保養與女性健康知識｜LUCISSI CARE');
    expect(seoForLocation('/community').heading).toBe('LUCISSI Talk 私密對話');
    expect(category.robots).toBe('index,follow');
    expect(seoForLocation('/products', '?category=all').canonicalPath).toBe('/products');
    expect(seoForLocation('/products', '?collection=summer').canonicalPath).toBe('/products?collection=summer');
    for (const search of ['?q=凝膠', '?query=濕巾', '?keyword=x', '?search=x', '?tag=無痕']) {
      expect(seoForLocation('/products', search).robots, search).toBe('noindex,follow');
    }
    expect(seoForLocation('/products', '?query=all').robots).toBe('index,follow');
    expect(seoForLocation('/FAQ').canonicalPath).toBe('/faq');
  });

  it('points redirect-only paths at their destination', () => {
    expect(seoForLocation('/search', '?q=x')).toMatchObject({ redirectTo: '/products', robots: 'noindex,follow' });
    expect(seoForLocation('/blog').redirectTo).toBe('/community');
    expect(seoForLocation('/brand-story').redirectTo).toBe('/about');
    expect(seoForLocation('/terms-of-service').redirectTo).toBe('/terms');
    expect(seoForLocation('/product').redirectTo).toBe('/products');
  });
});

describe('canonical redirects', () => {
  const get = (path: string, headers: Record<string, string> = {}) => new Request(`https://lucissicare.com${path}`, { headers });

  it('removes index.html, trailing and doubled slashes, keeping the query', () => {
    const at = (path: string) => canonicalRedirectPath(get(path), new URL(`https://lucissicare.com${path}`));
    expect(at('/index.html')).toBe('/');
    expect(at('/index.html?a=1')).toBe('/?a=1');
    expect(at('/faq/')).toBe('/faq');
    expect(at('//products//?category=x')).toBe('/products?category=x');
    expect(at('/faq')).toBeNull();
    expect(at('/')).toBeNull();
    expect(at('/favicon.ico')).toBeNull();
    // 殼層請求不能被轉址，否則會形成迴圈
    expect(canonicalRedirectPath(get('/index.html', { [SHELL_REQUEST_HEADER]: '1' }), new URL('https://lucissicare.com/index.html'))).toBeNull();
    expect(canonicalRedirectPath(new Request('https://lucissicare.com/faq/', { method: 'POST' }), new URL('https://lucissicare.com/faq/'))).toBeNull();
  });

  it('answers with 308 from the middleware', async () => {
    const { response } = await render('/faq/?a=1');
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('https://lucissicare.com/faq?a=1');
    const legacy = await render('/search?q=凝膠');
    expect(legacy.response.status).toBe(308);
    expect(legacy.response.headers.get('location')).toBe(`https://lucissicare.com/products?q=${encodeURIComponent('凝膠')}`);
    expect((await render('/blog')).response.headers.get('location')).toBe('https://lucissicare.com/community');
    // 舊網址帶結尾斜線也一次轉到最終網址，不先 308 到沒有斜線的舊網址
    expect((await render('/blog/')).response.headers.get('location')).toBe('https://lucissicare.com/community');
    expect((await render('/brand-story/?a=1')).response.headers.get('location')).toBe('https://lucissicare.com/about?a=1');
    expect((await render('//search//?q=x')).response.headers.get('location')).toBe('https://lucissicare.com/products?q=x');
    const gid = await render('/product/gid:/shopify/Product/7819900551235');
    expect(gid.response.status).toBe(308);
    expect(gid.response.headers.get('location')).toBe('https://lucissicare.com/product/7819900551235');
  });

  it('matches vercel.json, which keeps the legacy domain and API rewrites', () => {
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
      redirects: Array<{ source: string; destination: string; permanent: boolean; has?: unknown }>;
      rewrites: Array<{ source: string; destination: string }>;
    };
    const plain = vercel.redirects.filter((redirect) => !redirect.has);
    for (const [source, destination] of Object.entries({ '/blog': '/community', '/brand-story': '/about', '/terms-of-service': '/terms', '/product': '/products', '/search': '/products' })) {
      expect(plain).toContainEqual({ source, destination, permanent: true });
      expect(seoForLocation(source).redirectTo).toBe(destination);
    }
    expect(vercel.redirects.filter((redirect) => redirect.has)).toHaveLength(2);
    expect(vercel.rewrites[0]).toEqual({ source: '/api/pickup-points', destination: '/api/shopify/discounts?resource=pickup-points' });
    const spa = new RegExp(`^${vercel.rewrites.at(-1)?.source}$`);
    for (const path of ['/', '/product/1', '/blog/a']) expect(spa.test(path)).toBe(true);
    for (const path of ['/assets/x.js', '/api/share/product']) expect(spa.test(path)).toBe(false);
    // 不存在的檔案（有副檔名）回 404，不再拿到 SPA 殼層的 200（2026-12-01：/llms.txt、/random-file.txt 原本都回 200 HTML）
    for (const path of ['/missing.txt', '/llms.txt', '/old-page.html', '/feed.xml']) expect(spa.test(path)).toBe(false);
    for (const path of ['/products', '/blog/period-underwear-guide', '/product/7828435107907']) expect(spa.test(path)).toBe(true);
  });
});

describe('server-rendered documents', () => {
  it('serves the shell with the route head, keeping the shell security headers', async () => {
    const { response, html, shellRequests } = await render('/faq', {}, { headers: { cookie: '_vercel_jwt=x' } });
    expect(response.status).toBe(200);
    expect(response.headers.get('content-security-policy')).toBe("default-src 'self'");
    expect(response.headers.get('content-length')).toBeNull();
    expect(response.headers.get('etag')).toBeNull();
    expect(response.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate');
    expect(shellRequests[0].get(SHELL_REQUEST_HEADER)).toBe('1');
    expect(shellRequests[0].get('cookie')).toBe('_vercel_jwt=x');
    expect(html).toContain('<title>常見問題｜訂購、付款、配送與退換貨｜LUCISSI CARE</title>');
    expect(html).toContain('<a href="/return-policy">退換貨說明</a>');
    expect(html).not.toContain('<a href="/faq">常見問題</a></li>');
    expect(html).toContain('<link rel="canonical" href="https://lucissicare.com/faq" />');
    expect(html).toContain('<meta property="og:url" content="https://lucissicare.com/faq" />');
    expect(html).toContain('<meta name="robots" content="index,follow" />');
    expect(html).toContain('<h1>常見問題</h1>');
  });

  it('preloads the home hero image (the LCP element) on the home page only, once', async () => {
    const tag = `<link rel="preload" as="image" href="${HOME_HERO_PRELOAD_IMAGE}" data-route-preload />`;
    const home = await render('/');
    expect(home.html.split(tag)).toHaveLength(2);
    expect(home.html.indexOf(tag)).toBeLessThan(home.html.indexOf('</head>'));
    // 主視覺照片與預載的是同一張
    expect(HOME_HERO_PRELOAD_IMAGE).toBe(heroImageSrc(homeHero.image));
    expect(readFileSync(`public${HOME_HERO_PRELOAD_IMAGE}`).length).toBeGreaterThan(0);

    // 高優先會與主程式搶 HTTP/2 頻寬，正式部署實測反而變慢
    expect(home.html).not.toMatch(/data-route-preload[^>]*fetchpriority|fetchpriority[^>]*data-route-preload/);
    for (const path of ['/products', '/faq']) {
      const { html } = await render(path);
      expect(html).not.toContain('data-route-preload');
    }
  });

  it('preloads the product main image with the same srcset and sizes the page uses (2026-12-13)', async () => {
    const { html } = await render('/product/7819900551235', { product: productNode() });
    const main = 'https://cdn.shopify.com/brief.jpg';
    const srcset = productMainImageSrcSet(main);
    expect(srcset).toBe(
      'https://cdn.shopify.com/brief.jpg?width=600 600w, https://cdn.shopify.com/brief.jpg?width=900 900w, https://cdn.shopify.com/brief.jpg?width=1200 1200w',
    );
    const tag = `<link rel="preload" as="image" href="${productMainImageSrc(main)}" imagesrcset="${srcset}" imagesizes="${PRODUCT_MAIN_IMAGE_SIZES}" data-route-preload />`;
    expect(html.split(tag)).toHaveLength(2);
    expect(html.indexOf(tag)).toBeLessThan(html.indexOf('</head>'));
    expect(html).not.toMatch(/data-route-preload[^>]*fetchpriority|fetchpriority[^>]*data-route-preload/);
    // 頁面主圖用同一組 helper，預載與實際下載的網址相同
    const page = readFileSync('src/pages/product/page.tsx', 'utf8');
    expect(page).toContain('src={productMainImageSrc(activeImage)}');
    expect(page).toContain('srcSet={productMainImageSrcSet(activeImage)}');
    expect(page).toContain('sizes={PRODUCT_MAIN_IMAGE_SIZES}');
  });

  it('uses the first gallery image (the page shows images[0]) and skips the preload without images', () => {
    expect(productMainImage({ image: 'https://cdn.shopify.com/a.jpg', featuredImage: { url: 'https://cdn.shopify.com/b.jpg' } })).toMatchObject({
      href: 'https://cdn.shopify.com/a.jpg?width=1200',
    });
    expect(productMainImage({ featuredImage: { url: 'https://cdn.shopify.com/b.jpg' } })).toMatchObject({ href: 'https://cdn.shopify.com/b.jpg?width=1200' });
    expect(productMainImage({})).toBeUndefined();
  });

  it('preloads the first row of in-stock card images on the unfiltered /products only (2026-12-13)', async () => {
    const listing = {
      nodes: [
        { id: 'gid://shopify/Product/1', title: '售完商品', handle: 'sold', vendor: 'LUCISSI', productType: '', tags: [], availableForSale: false, images: { nodes: [{ url: 'https://cdn.shopify.com/sold.jpg' }] } },
        { id: 'gid://shopify/Product/2', title: '暢銷有貨', handle: 'best', vendor: 'LUCISSI', productType: '', tags: [], availableForSale: true, images: { nodes: [{ url: 'https://cdn.shopify.com/best.jpg' }] } },
        { id: 'gid://shopify/Product/3', title: '第二名', handle: 'second', vendor: 'LUCISSI', productType: '', tags: [], availableForSale: true, images: { nodes: [{ url: 'https://cdn.shopify.com/second.jpg' }] } },
      ],
    };
    const tag = `<link rel="preload" as="image" href="https://cdn.shopify.com/best.jpg?width=${PRODUCT_CARD_IMAGE_WIDTH}" data-route-preload />`;
    const second = `<link rel="preload" as="image" href="https://cdn.shopify.com/second.jpg?width=${PRODUCT_CARD_IMAGE_WIDTH}" data-route-preload />`;
    const plain = await render('/products', { listing });
    expect(plain.html.split(tag)).toHaveLength(2);
    expect(plain.html.split(second)).toHaveLength(2);
    // 售完商品排在後面，不預載
    expect(plain.html).not.toContain('sold.jpg');
    expect(plain.html.match(/data-route-preload/g)).toHaveLength(2);
    // 列表只查一次，且查了第一張圖與可售狀態
    const listingQueries = plain.queries.filter((query) => query.name === 'SeoListing');
    expect(listingQueries).toHaveLength(1);
    expect((await render('/products?utm_source=line&fbclid=x', { listing })).html).toContain(tag);

    for (const path of ['/products?category=私密保養', '/products?q=安全褲', '/products?tag=new', '/search?q=x']) {
      expect((await render(path, { listing })).html).not.toContain('data-route-preload');
    }
    // 讀不到商品、或第一名沒有圖片時不預載
    expect((await render('/products')).html).not.toContain('data-route-preload');
    expect(firstListingCardImages([{ numericId: '9', name: 'x', tags: [], availableForSale: true }])).toEqual([]);
  });

  describe('/products inline product list (2026-12-14)', () => {
    const listNode = (id: number, title: string, overrides: Record<string, unknown> = {}) => ({
      id: `gid://shopify/Product/${id}`,
      title,
      description: `${title}的說明`,
      handle: `item-${id}`,
      availableForSale: true,
      productType: '舒適內搭',
      vendor: 'LUCISSI',
      tags: [],
      metafields: [],
      priceRange: { minVariantPrice: { amount: '680.0', currencyCode: 'TWD' } },
      compareAtPriceRange: { minVariantPrice: { amount: '0.0', currencyCode: 'TWD' } },
      images: { edges: [{ node: { url: `https://cdn.shopify.com/${id}.jpg`, altText: null } }] },
      variants: { edges: [{ node: {
        id: `gid://shopify/ProductVariant/${id}1`, title: 'M', availableForSale: true, quantityAvailable: 5,
        price: { amount: '680.0', currencyCode: 'TWD' }, compareAtPrice: null, selectedOptions: [{ name: '尺寸', value: 'M' }],
      } }] },
      ...overrides,
    });
    const edges = [{ node: listNode(1, '冰絲無痕中腰三角褲') }, { node: listNode(2, '益生菌私密舒緩凝膠') }];
    const inlineScript = (html: string) =>
      html.match(new RegExp(`<script type="application/json" id="${PRODUCT_LIST_DATA_ID}">([\\s\\S]*?)</script>`))?.[1];
    const fakeDocument = (html: string) => {
      const text = inlineScript(html);
      let removed = false;
      const element = { textContent: text ?? '', remove: () => { removed = true; } };
      return { doc: { getElementById: (id: string) => (id === PRODUCT_LIST_DATA_ID && text !== undefined && !removed ? element : null) } as unknown as Document, wasRemoved: () => removed };
    };

    it('inlines the same Storefront query the page would send, and the page reads it back as the same products', async () => {
      const { html, queries, queryText } = await render('/products', { productList: { edges } });
      expect(queries.filter((query) => query.name === 'GetProducts')).toEqual([{ name: 'GetProducts', variables: { ...PRODUCT_LIST_VARIABLES } }]);
      expect(queryText.get('GetProducts')).toBe(productsQuery(LIST_PRODUCT_FRAGMENT));
      expect(JSON.parse(inlineScript(html) ?? 'null')).toEqual(edges);

      const { doc, wasRemoved } = fakeDocument(html);
      // 列表查詢不取 createdAt，轉換時會補上「現在時間」；固定時間才能逐欄比對。
      vi.useFakeTimers({ now: new Date('2026-12-14T00:00:00Z'), toFake: ['Date'] });
      let products: ReturnType<typeof readInlineProductList>;
      try {
        products = readInlineProductList(doc);
        expect(products).toEqual(productsFromEdges(edges));
      } finally {
        vi.useRealTimers();
      }
      expect(products?.map((product) => product.name)).toEqual(['冰絲無痕中腰三角褲', '益生菌私密舒緩凝膠']);
      // 只用一次
      expect(wasRemoved()).toBe(true);
      expect(readInlineProductList(doc)).toBeNull();
    });

    it('inlines on filtered listings too (the page loads the same list and filters it), but not on other pages', async () => {
      for (const path of ['/products?category=私密保養', '/products?q=安全褲', '/products?tag=new']) {
        expect(inlineScript((await render(path, { productList: { edges } })).html)).toBeDefined();
      }
      for (const path of ['/', '/faq', '/community']) {
        expect((await render(path, { productList: { edges } })).html).not.toContain(PRODUCT_LIST_DATA_ID);
      }
    });

    it('leaves the data out when Shopify fails or answers in an unexpected shape; the page then fetches as before', async () => {
      for (const productList of [new Error('timeout'), { edges: 'oops' }, { edges: [{ nope: true }] }, {}]) {
        const { response, html } = await render('/products', { productList });
        expect(response.status).toBe(200);
        expect(html).not.toContain(PRODUCT_LIST_DATA_ID);
      }
      // 前端讀到壞掉的內嵌資料時回傳 null，改向 Shopify 抓
      const broken = { getElementById: () => ({ textContent: '{not json', remove: () => undefined }) } as unknown as Document;
      expect(readInlineProductList(broken)).toBeNull();
    });

    it('cannot break out of the script element', async () => {
      const hostile = [{ node: listNode(3, '</script><script>alert(1)</script><!--', { description: '\u2028 & <b>' }) }];
      const { html } = await render('/products', { productList: { edges: hostile } });
      expect(html).not.toContain('<script>alert(1)');
      expect(html).not.toContain('<!--"');
      expect(JSON.parse(inlineScript(html) ?? 'null')).toEqual(hostile);
    });
  });

  it('keeps the card image width shared with the product card', () => {
    const card = readFileSync('src/components/feature/ProductCard.tsx', 'utf8');
    expect(card).toContain('useState(shopifyImageUrl(product.image, PRODUCT_CARD_IMAGE_WIDTH))');
  });

  it('gives every user agent the same HTML; only link-preview bots go to the share function', async () => {
    const shopify = { product: productNode() };
    const browser = await render('/product/7819900551235', shopify);
    const google = await render('/product/7819900551235', shopify, { ua: GOOGLEBOT });
    expect(google.html).toBe(browser.html);
    expect(google.response.headers.get('x-middleware-rewrite')).toBeNull();

    const line = await handleRequest(request('/product/7819900551235', { ua: 'facebookexternalhit/1.1;line-poker/1.0' }), fakeFetch().impl);
    expect(line.headers.get('x-middleware-rewrite')).toBe('https://lucissicare.com/api/share/product?id=7819900551235');
    const article = await handleRequest(request('/blog/daily-feminine-care-guide', { ua: 'facebookexternalhit/1.1' }), fakeFetch().impl);
    expect(article.headers.get('x-middleware-rewrite')).toBe('https://lucissicare.com/api/share/product?article=daily-feminine-care-guide');
    // LINE 內建瀏覽器是一般訪客
    const inApp = await render('/product/7819900551235', shopify, { ua: `${CHROME} Line/14.10.0` });
    expect(inApp.response.headers.get('x-middleware-rewrite')).toBeNull();
    expect(inApp.html).toBe(browser.html);
  });

  it('leaves API routes, build assets, images, files and the legacy domain alone', async () => {
    for (const url of [
      'https://lucissicare.com/api/share/product?id=1',
      'https://lucissicare.com/assets/index-abc123.js',
      'https://lucissicare.com/images/brand/og-image.png',
      'https://lucissicare.com/robots.txt',
      'https://lucissicare.com/sitemap.xml',
      'https://lucissicare.com/.well-known/security',
      'https://saengak.com.tw/faq',
    ]) {
      const fake = fakeFetch();
      const response = await handleRequest(new Request(url), fake.impl);
      expect(response.headers.get('x-middleware-next'), url).toBe('1');
      expect(fake.shellRequests).toHaveLength(0);
    }
    expect(config.matcher).toEqual(['/((?!api/|assets/|images/|_vercel/).*)']);
    expect(config.runtime).toBe('nodejs');
  });

  it('answers unknown routes with 404 and the SPA shell', async () => {
    const { response, html } = await render('/no-such-page');
    expect(response.status).toBe(404);
    expect(html).toContain('<meta name="robots" content="noindex,nofollow" />');
    expect(html).toContain('<title>找不到頁面｜LUCISSI CARE</title>');
    expect(html).toContain('<script type="module"');
    const head = await handleRequest(request('/no-such-page', { method: 'HEAD' }), fakeFetch().impl);
    expect(head.status).toBe(404);
    expect(await head.text()).toBe('');
  });

  it('falls back to the plain shell when the shell cannot be read', async () => {
    for (const shell of [{ status: 401 }, { contentType: 'application/json' }]) {
      const response = await renderDocument(request('/faq'), new URL('https://lucissicare.com/faq'), fakeFetch({}, shell).impl);
      expect(response.headers.get('x-middleware-next')).toBe('1');
    }
    const broken = (async () => { throw new Error('offline'); }) as typeof fetch;
    expect((await renderDocument(request('/faq'), new URL('https://lucissicare.com/faq'), broken)).headers.get('x-middleware-next')).toBe('1');
  });

  it('is what Vercel calls by default', () => {
    expect(typeof middleware).toBe('function');
    expect(middleware.length).toBe(1);
  });
});

describe('product pages', () => {
  it('renders the product head, structured data and crawler text from Shopify', async () => {
    const { response, html, queries } = await render('/product/7819900551235', { product: productNode() });
    expect(response.status).toBe(200);
    expect(queries[0]).toEqual({ name: 'ProductSeo', variables: { id: 'gid://shopify/Product/7819900551235' } });
    expect(html).toContain('<title>冰絲無痕中腰三角褲｜LUCISSI CARE</title>');
    expect(html).toContain('<meta name="description" content="涼感冰絲布料， 無痕切邊。" />');
    expect(html).toContain('<link rel="canonical" href="https://lucissicare.com/product/7819900551235" />');
    expect(html).toContain('<meta property="og:type" content="product" />');
    expect(html).toContain('<meta property="og:image" content="https://cdn.shopify.com/brief.jpg" />');
    expect(html).toContain('<h1>冰絲無痕中腰三角褲</h1>');
    expect(html).toContain('<p>NT$680</p>');
    expect(html).toContain(`<a href="/products?category=${new URLSearchParams({ c: '舒適內搭' }).toString().slice(2)}">舒適內搭</a>`);
    const [product, breadcrumbs] = jsonLdBlocks(html);
    expect(product['@type']).toBe('Product');
    expect(product.offers).toMatchObject({ '@type': 'Offer', price: 680, priceCurrency: 'TWD', availability: 'https://schema.org/InStock' });
    expect(breadcrumbs.itemListElement.map((item: { name: string }) => item.name)).toEqual(['首頁', '舒適內搭', '冰絲無痕中腰三角褲']);
    expect(breadcrumbs.itemListElement[1].item).toBe(`https://lucissicare.com/products?category=${encodeURIComponent('舒適內搭')}`);
  });

  it('links to other products in the same care category, so Google and AI crawlers can find every product page', async () => {
    const wear = (id: number, title: string) => ({ id: `gid://shopify/Product/${id}`, title, handle: `h${id}`, vendor: 'LUCISSI', productType: '舒適內搭', tags: [] });
    const listing = {
      nodes: [
        wear(7819900551235, '冰絲無痕中腰三角褲'), // 自己不列
        { id: 'gid://shopify/Product/2', title: '私密清潔慕斯', handle: 'mousse', vendor: 'Saengak', productType: '私密保養', tags: [] }, // 其他分類不列
        ...Array.from({ length: 10 }, (_, index) => wear(100 + index, `純棉內褲 ${index + 1}`)),
      ],
    };
    const { html, queries } = await render('/product/7819900551235', { product: productNode(), listing });
    expect(queries.map((query) => query.name)).toEqual(['ProductSeo', 'SeoListing']);
    const fallback = html.match(/<div data-seo-fallback[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
    const links = [...fallback.matchAll(/<li><a href="([^"]+)">([^<]+)<\/a><\/li>/g)].map((match) => [match[1], match[2]]);
    const category = `/products?${new URLSearchParams({ category: '舒適內搭' })}`;
    expect(links).toEqual([
      ...Array.from({ length: RELATED_PRODUCT_LINKS }, (_, index) => [`/product/${100 + index}`, `純棉內褲 ${index + 1}`]),
      [category, '舒適內搭全部商品'],
      ['/products', '全部商品'],
    ]);

    // 商品清單讀取失敗：商品頁照常，只剩分類與全部商品連結
    const offline = await render('/product/7819900551235', { product: productNode(), listing: new Error('offline') });
    expect(offline.response.status).toBe(200);
    expect(offline.html).toContain('<li><a href="/products">全部商品</a></li>');
    expect(offline.html).not.toContain('/product/100"');
  });

  it('puts the product details tab text into the crawler fallback, in the same order as the product page', async () => {
    const metafield = (value: unknown) => ({ value: typeof value === 'string' ? value : JSON.stringify(value) });
    const product = productNode({
      subtitle: metafield('立體袋身｜拉鍊保護套'),
      highlights: metafield(['立體袋身：分開放置內衣。', '拉鍊保護套：<收進>保護套。']),
      lifestyleShowcase: metafield([
        { kind: 'usage', title: '貼身衣物，分袋清洗', description: '依衣物洗標選擇洗程。', image: 'https://cdn.shopify.com/u.jpg' },
        { kind: 'feature', title: '拉鍊封口', description: '以網布袋身容納衣物。' },
        { title: '洗後通風晾乾', description: '' }, // 沒有 kind 的列在使用情境（與商品頁相同）
      ]),
      craftDetails: metafield([{ title: '拉鍊與網布接合處', description: '使用前請確認已妥善閉合。' }, { image: 'x.jpg' }]),
      careInstructions: metafield(['拉上拉鍊。', '懸掛晾乾。']),
    });
    const { html } = await render('/product/7819900551235', { product });
    const fallback = html.match(/<div data-seo-fallback[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
    const section = fallback.match(/<section>([\s\S]*?)<\/section>/)?.[1];
    expect(section).toBe([
      '<p>立體袋身｜拉鍊保護套</p>',
      '<h2>產品特點</h2><ul><li>立體袋身：分開放置內衣。</li><li>拉鍊保護套：&lt;收進&gt;保護套。</li></ul>',
      '<h2>產品特色</h2><h3>拉鍊封口</h3><p>以網布袋身容納衣物。</p>',
      '<h3>拉鍊與網布接合處</h3><p>使用前請確認已妥善閉合。</p>',
      '<h2>使用情境</h2><h3>貼身衣物，分袋清洗</h3><p>依衣物洗標選擇洗程。</p><h3>洗後通風晾乾</h3>',
      '<h2>使用方式與保存</h2><ul><li>拉上拉鍊。</li><li>懸掛晾乾。</li></ul>',
    ].join(''));
    // 商品描述仍在前面，站內連結在後面
    expect(fallback.indexOf('涼感冰絲布料')).toBeLessThan(fallback.indexOf('<section>'));
    expect(fallback.indexOf('</section>')).toBeLessThan(fallback.indexOf('<li><a href="/products">全部商品</a></li>'));

    // 舊格式的特點（以「|」分隔的文字）與壞掉的 JSON 欄位
    const legacy = toProductSeoRecord(productNode({ highlights: { value: '透氣 | 無痕' }, lifestyleShowcase: { value: '{broken' }, careInstructions: null }))!;
    expect(legacy.details).toEqual([
      { kind: 'h2', inlines: [{ text: '產品特點' }] },
      { kind: 'li', inlines: [{ text: '透氣' }] },
      { kind: 'li', inlines: [{ text: '無痕' }] },
    ]);

    // 沒有填寫任何詳情：不放空的區塊
    const bare = await render('/product/7819900551235', { product: productNode() });
    expect(bare.html).not.toContain('<section>');
  });

  it('puts the care_specs rows the product page shows into the crawler fallback', async () => {
    const specs = (value: Record<string, string>) => ({ careSpecs: { value: JSON.stringify(value) } });
    const sectionOf = async (overrides: Record<string, unknown>) => {
      const { html } = await render('/product/7819900551235', { product: productNode(overrides) });
      return html.match(/<div data-seo-fallback[^>]*>[\s\S]*?<section>([\s\S]*?)<\/section>/)?.[1] ?? '';
    };

    // 服飾：商品頁不顯示規格卡，材質與產地列在「商品資訊」；其他欄位不列
    expect(await sectionOf({ title: '雲朵純棉中腰內褲', ...specs({ texture: '棉 95%、彈性纖維 5%', origin: '中國', volume: '1 件' }) })).toBe(
      '<h2>商品資訊</h2><ul><li>材質：棉 95%、彈性纖維 5%</li><li>產地：中國</li></ul>',
    );

    // 保養品：規格卡，順序與商品頁相同
    expect(await sectionOf({
      title: 'Saengak 平衡調理私密潔淨慕斯', productType: '女性護理', vendor: 'SAENGAK', tags: [],
      ...specs({ ingredients: 'Water, Glycerin', volume: '150ml', origin: '韓國' }),
    })).toBe(
      '<h2>規格與成分</h2><ul><li>容量／規格：150ml</li><li>產地：韓國</li><li>主要成分：Water, Glycerin</li></ul>',
    );

    // 配件：通用商品規格卡，包含商品頁顯示的品牌
    expect(await sectionOf({ title: '內衣洗衣袋', productType: '生活配件', tags: [], ...specs({ texture: '聚酯纖維網布' }) })).toBe(
      '<h2>商品規格</h2><ul><li>材質／款式：聚酯纖維網布</li><li>品牌：LUCISSI</li></ul>',
    );

    // 規格之後的洗滌說明有自己的標題，不會接在規格清單裡
    expect(await sectionOf({
      title: '雲朵純棉中腰內褲', ...specs({ texture: '棉 95%' }),
      careInstructions: { value: JSON.stringify(['冷水手洗。']) },
    })).toBe(
      '<h2>商品資訊</h2><ul><li>材質：棉 95%</li></ul><h2>洗滌與保養說明</h2><ul><li>冷水手洗。</li></ul>',
    );

    // care_specs 沒填或不是 JSON：不輸出規格
    expect(await sectionOf({ careSpecs: { value: '{broken' } })).toBe('');
  });

  it('prefers the Shopify SEO title and description, like the product page', async () => {
    const { html } = await render('/product/7819900551235', { product: productNode({ seo: { title: '冰絲三角褲 涼感', description: '中腰冰絲女三角褲。' } }) });
    expect(html).toContain('<title>冰絲三角褲 涼感｜LUCISSI CARE</title>');
    expect(html).toContain('<meta name="description" content="中腰冰絲女三角褲。" />');
  });

  it('answers missing and internal test products with 404, but not Shopify failures', async () => {
    const missing = await render('/product/1', { product: null });
    expect(missing.response.status).toBe(404);
    expect(missing.html).toContain('<meta name="robots" content="noindex,nofollow" />');
    expect(missing.html).toContain('<title>找不到商品｜LUCISSI CARE</title>');
    expect(jsonLdBlocks(missing.html)).toHaveLength(0);

    const test = await render('/product/1', { product: productNode({ title: '金流驗收測試－請勿購買' }) });
    expect(test.response.status).toBe(404);

    const offline = await render('/product/7819900551235', { product: new Error('timeout') });
    expect(offline.response.status).toBe(200);
    expect(offline.html).toContain('<title>商品｜LUCISSI CARE</title>');
    expect(offline.html).toContain('<meta name="robots" content="index,follow" />');
  });

  it('sends handle URLs to the numeric product URL', async () => {
    const found = await render('/product/ice-silk-brief', { product: productNode() });
    expect(found.queries[0]).toEqual({ name: 'ProductSeoByHandle', variables: { handle: 'ice-silk-brief' } });
    expect(found.response.status).toBe(308);
    expect(found.response.headers.get('location')).toBe('https://lucissicare.com/product/7819900551235');
    expect((await render('/product/gone', { product: null })).response.status).toBe(404);
    expect((await render('/product/a/b')).response.status).toBe(404);
  });

  it('builds the same Product JSON-LD on the server and in the browser', () => {
    const node = productNode({
      variants: { nodes: [{ sku: 'A', availableForSale: true, price: { amount: '645.0' } }, { sku: 'B', availableForSale: false, price: { amount: '321.0' } }] },
      priceRange: { minVariantPrice: { amount: '321.0' } },
    });
    const server = toProductSeoRecord(node)!;
    // 網站的 Storefront 查詢回傳 edges，伺服器的查詢回傳 nodes
    const edges = (list: { nodes: unknown[] }) => ({ edges: list.nodes.map((item) => ({ node: item })) });
    const browser = formatShopifyProduct({ ...node, images: edges(node.images as { nodes: unknown[] }), variants: edges(node.variants as { nodes: unknown[] }) });
    expect(buildProductJsonLd(server)).toEqual(buildProductJsonLd({ ...browser, name: browser.name || browser.title }));
    expect(buildProductJsonLd(server)?.offers).toMatchObject({ '@type': 'AggregateOffer', lowPrice: 321, highPrice: 645, offerCount: 2 });
  });
});

describe('product structured data', () => {
  const base = {
    id: 'gid://shopify/Product/1',
    name: '冰絲無痕中腰三角褲',
    price: 680,
    images: [{ url: 'https://cdn.shopify.com/a.jpg' }],
    vendor: '',
    productType: '舒適內搭',
    availableForSale: true,
  };
  type ShippingDetail = {
    hasShippingService: { '@id': string; name: string; fulfillmentType: string; shippingConditions: Record<string, any>[] };
    shippingRate: { value: number; currency: string };
    shippingDestination: { addressCountry: string };
    deliveryTime: Record<string, any>;
  };
  type Offers = { shippingDetails: ShippingDetail[]; hasMerchantReturnPolicy?: Record<string, unknown> };
  const offersAt = (price: number) => buildProductJsonLd({ ...base, price })!.offers as Offers;

  it('states both ways to ship within Taiwan: home delivery NT$130 and convenience-store pickup NT$69', () => {
    const details = offersAt(57).shippingDetails;
    expect(details.map(({ hasShippingService: service, shippingRate }) => [service['@id'], service.name, service.fulfillmentType, shippingRate])).toEqual([
      ['https://lucissicare.com/#shipping-home', '宅配', 'https://schema.org/FulfillmentTypeDelivery', { '@type': 'MonetaryAmount', value: 130, currency: 'TWD' }],
      ['https://lucissicare.com/#shipping-pickup', '超商取貨', 'https://schema.org/FulfillmentTypeCollectionPoint', { '@type': 'MonetaryAmount', value: 69, currency: 'TWD' }],
    ]);
    for (const item of details) expect(item.shippingDestination.addressCountry).toBe('TW');
  });

  // Google 把 ShippingService 當成運送政策，shippingConditions 必填（2026-12-21 複合式搜尋結果測試）
  it('gives each shipping service the conditions Google requires, the same on every product page', () => {
    const policies = (price: number) => offersAt(price).shippingDetails.map((item) => item.hasShippingService.shippingConditions);
    const summary = policies(57).map((conditions) => conditions.map((c) => {
      expect(c['@type']).toBe('ShippingConditions');
      expect(c.shippingDestination).toEqual({ '@type': 'DefinedRegion', addressCountry: 'TW' });
      return [c.orderValue.minValue, c.orderValue.maxValue, c.orderValue.currency, c.shippingRate.value, c.shippingRate.currency];
    }));
    expect(summary).toEqual([
      [[0, DEFAULT_FREE_SHIPPING_THRESHOLD - 1, 'TWD', 130, 'TWD'], [DEFAULT_FREE_SHIPPING_THRESHOLD, undefined, 'TWD', 0, 'TWD']],
      [[0, DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD - 1, 'TWD', 69, 'TWD'], [DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD, undefined, 'TWD', 0, 'TWD']],
    ]);
    expect(policies(DEFAULT_FREE_SHIPPING_THRESHOLD)).toEqual(policies(57));
  });

  it.each([
    [DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD - 1, 130, 69],
    [DEFAULT_PICKUP_FREE_SHIPPING_THRESHOLD, 130, 0],
    [DEFAULT_FREE_SHIPPING_THRESHOLD - 1, 130, 0],
    [DEFAULT_FREE_SHIPPING_THRESHOLD, 0, 0],
  ])('applies each free-shipping threshold separately: a NT$%i product ships for %i (home) and %i (pickup)', (price, home, pickup) => {
    expect(offersAt(price).shippingDetails.map((item) => item.shippingRate.value)).toEqual([home, pickup]);
  });

  it('states the delivery time from the shipping page: ships within 1 working day, arrives 1–2 working days later', () => {
    const times = offersAt(57).shippingDetails.map((item) => item.deliveryTime);
    expect(times[1]).toEqual(times[0]);
    const time = times[0];
    expect(time['@type']).toBe('ShippingDeliveryTime');
    expect(time.handlingTime).toEqual({ '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' });
    expect(time.transitTime).toEqual({ '@type': 'QuantitativeValue', minValue: 1, maxValue: 2, unitCode: 'DAY' });
    expect(time.businessDays.dayOfWeek).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => `https://schema.org/${day}`));
  });

  it('states the 7-day free return; sealed personal-care goods only while still new (unopened)', () => {
    const policy = {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'TW',
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 7,
      returnFees: 'https://schema.org/FreeReturn',
      returnMethod: 'https://schema.org/ReturnByMail',
    };
    const apparel = buildProductJsonLd(base)!.offers as Offers;
    expect(apparel.hasMerchantReturnPolicy).toEqual(policy);
    for (const name of ['Saengak 益生菌私密養膚濕巾', 'Saengak 私密舒緩凝膠', '平衡調理私密潔淨慕斯']) {
      const sealed = buildProductJsonLd({ ...base, name, productType: '女性護理' })!;
      expect((sealed.offers as Offers).hasMerchantReturnPolicy, name).toEqual({ ...policy, itemCondition: 'https://schema.org/NewCondition' });
    }
  });

  it('names the brand, falling back to LUCISSI CARE, and never adds ratings', () => {
    expect(buildProductJsonLd(base)!.brand).toEqual({ '@type': 'Brand', name: 'LUCISSI CARE' });
    expect(buildProductJsonLd({ ...base, vendor: 'My Store 7' })!.brand).toEqual({ '@type': 'Brand', name: 'LUCISSI CARE' });
    expect(buildProductJsonLd({ ...base, name: '私密潔淨慕斯', productType: '女性護理', vendor: 'SAENGAK' })!.brand).toEqual({ '@type': 'Brand', name: 'SAENGAK' });
    expect(buildProductJsonLd(base)!.aggregateRating).toBeUndefined();
  });
});

describe('home, listing and article pages', () => {
  it('describes the store on the home page', async () => {
    const { html } = await render('/', { listing: { nodes: [{ id: 'gid://shopify/Product/2', title: '純棉內褲', handle: 'cotton', tags: [] }, { id: 'gid://shopify/Product/3', title: '金流驗收測試－請勿購買', tags: [] }] } });
    expect(html).toContain('<title>LUCISSI CARE｜私密處清潔保養・無痕內褲・生理褲</title>');
    const [organization, website] = jsonLdBlocks(html);
    expect(organization).toMatchObject({
      '@type': 'Organization',
      name: 'LUCISSI CARE',
      legalName: '拜悠衣品有限公司',
      url: 'https://lucissicare.com/',
      email: 'service@lucissi.com',
      sameAs: ['https://line.me/R/ti/p/@lucissi'],
      taxID: '90014835',
      address: { '@type': 'PostalAddress', streetAddress: '長興街1段14號', addressLocality: '汐止區', addressRegion: '新北市', postalCode: '221', addressCountry: 'TW' },
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', email: 'service@lucissi.com', url: 'https://lucissicare.com/customer-service' },
      parentOrganization: { '@id': 'https://lucissi.com/#organization', url: 'https://lucissi.com/' },
    });
    // 分欄地址合起來與頁面顯示的登記地址相同
    const { region, locality, street } = siteContent.postalAddress;
    expect(`${region}${locality}${street}`).toBe(siteContent.registeredAddress);
    expect(organization.logo).toMatch(/\.png$/);
    expect(readFileSync(`public${new URL(organization.logo).pathname}`).length).toBeGreaterThan(0);
    expect(website).toMatchObject({ '@type': 'WebSite', inLanguage: 'zh-TW' });
    expect(html).toContain('<a href="/product/2">純棉內褲</a>');
    expect(html).not.toContain('/product/3');
  });

  it('links a category listing to the products in that category', async () => {
    const listing = { nodes: [
      { id: 'gid://shopify/Product/2', title: '純棉內褲', productType: '舒適內搭', tags: [] },
      { id: 'gid://shopify/Product/4', title: 'Saengak 私密潔淨慕斯', productType: '每日清潔', tags: [] },
    ] };
    const { html } = await render(`/products?category=${encodeURIComponent('私密保養')}&utm_source=x`, { listing });
    expect(html).toContain(`<link rel="canonical" href="https://lucissicare.com/products?category=${encodeURIComponent('私密保養')}" />`);
    expect(html).toContain('<a href="/product/4">Saengak 私密潔淨慕斯</a>');
    expect(html).not.toContain('/product/2"');
    const search = await render('/products?q=凝膠', { listing });
    expect(search.html).toContain('<meta name="robots" content="noindex,follow" />');
    expect(search.html).toContain('<link rel="canonical" href="https://lucissicare.com/products" />');
    const offline = await render('/products', { listing: new Error('timeout') });
    expect(offline.response.status).toBe(200);
    expect(offline.html).toContain('<h1>全部商品</h1>');
  });

  it('lists the same related articles as the category page, after its products', async () => {
    const listing = { nodes: [{ id: 'gid://shopify/Product/2', title: '純棉內褲', productType: '舒適內搭', tags: [] }] };
    const article = (handle: string, title: string, tags: string[]) => ({ handle, title, excerpt: `${title}的摘要`, tags: ['公開', ...tags] });
    const articles = { nodes: [
      article('vaginal-discharge-normal-changes', '白帶變化', ['健康知識', '私密護理']),
      article('seamless-underwear-pros-cons', '無痕內褲優缺點', ['生活美學', '選購指南']),
      article('safety-shorts-underwear', '安全褲怎麼選', ['生活美學', '選購指南']),
      article('cotton-vs-ice-silk-underwear', '純棉與冰絲', ['生活美學', '選購指南']),
      { handle: 'private-draft', title: '未公開', excerpt: '未公開的摘要', tags: [] },
    ] };
    const comfort = `/products?category=${encodeURIComponent('舒適內搭')}`;
    const { html } = await render(comfort, { listing, articles });
    const section = html.slice(html.indexOf('<section>'), html.indexOf('</section>'));
    expect(section).toContain('<h2>更多舒適內搭的日常</h2><p>挑選之前，先從這幾篇文章認識怎麼選、怎麼照顧。</p>');
    // 依 carePillars 指定順序，不是 Shopify 回傳順序
    expect(section).toContain([
      '<h3><a href="/blog/cotton-vs-ice-silk-underwear">純棉與冰絲</a></h3><p>純棉與冰絲的摘要</p>',
      '<h3><a href="/blog/seamless-underwear-pros-cons">無痕內褲優缺點</a></h3><p>無痕內褲優缺點的摘要</p>',
      '<h3><a href="/blog/safety-shorts-underwear">安全褲怎麼選</a></h3><p>安全褲怎麼選的摘要</p>',
    ].join(''));
    expect(section).toContain('<p><a href="/community">閱讀更多 LUCISSI Talk</a></p>');
    expect(section).not.toContain('vaginal-discharge');
    expect(html).not.toContain('private-draft');
    expect(html.indexOf('<section>')).toBeLessThan(html.indexOf('<a href="/product/2">'));

    // 文章讀取失敗：與頁面相同改用站內精選文章；商品讀不到：頁面不顯示文章，這裡也不列
    const curated = await render(comfort, { listing, articles: new Error('offline') });
    expect(curated.html).toContain('<a href="/blog/how-to-choose-seamless-underwear">');
    const noProducts = await render(comfort, { listing: new Error('timeout'), articles });
    expect(noProducts.html).not.toContain('<section>');
    const all = await render('/products', { listing, articles });
    expect(all.html).not.toContain('<section>');
  });

  it('renders curated articles with BlogPosting data when Shopify has no public article', async () => {
    for (const articles of [{ nodes: [] }, new Error('offline')]) {
      const { response, html } = await render('/blog/daily-feminine-care-guide', { articles });
      expect(response.status).toBe(200);
      expect(html).toContain('<title>日常私密護理：先理解身體，再選擇產品｜LUCISSI CARE</title>');
      expect(html).toContain('<link rel="canonical" href="https://lucissicare.com/blog/daily-feminine-care-guide" />');
      expect(html).toContain('<meta property="og:type" content="article" />');
      expect(html).toContain('<meta property="og:image" content="https://lucissicare.com/images/lucissi-v5/share-care.jpg" />');
      const [posting, breadcrumbs] = jsonLdBlocks(html);
      expect(posting).toMatchObject({
        '@type': 'BlogPosting',
        headline: '日常私密護理：先理解身體，再選擇產品',
        datePublished: '2026-09-01T10:37:30Z',
        dateModified: '2026-09-01T10:37:30Z',
        author: { '@type': 'Organization', name: 'LUCISSI CARE 編輯團隊' },
        publisher: { '@type': 'Organization', name: 'LUCISSI CARE' },
        mainEntityOfPage: { '@type': 'WebPage', '@id': 'https://lucissicare.com/blog/daily-feminine-care-guide' },
      });
      expect(posting.image).toEqual(['https://lucissicare.com/images/lucissi-v5/share-care.jpg']);
      expect(breadcrumbs.itemListElement.map((item: { name: string }) => item.name)).toEqual(['首頁', 'LUCISSI Talk', '日常私密護理：先理解身體，再選擇產品']);
    }
  });

  it('serves every FAQ question and answer as crawler text and FAQPage data, the same text the page shows first', async () => {
    const items = buildFaqItems(resolveShippingMethods({ pickupEnabled: true }));
    expect(items.length).toBeGreaterThanOrEqual(10);
    const { html } = await render('/faq');
    const fallback = html.match(/<div data-seo-fallback[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
    const faq = jsonLdBlocks(html).find((block) => block['@type'] === 'FAQPage');
    expect(faq?.mainEntity).toHaveLength(items.length);
    for (const [index, item] of items.entries()) {
      expect(fallback).toContain(`<h2>${escapeHtml(item.question)}</h2><p>${escapeHtml(item.answer)}</p>`);
      expect(faq?.mainEntity[index]).toEqual({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } });
    }
    expect(jsonLdBlocks(html).map((block) => block['@type'])).toContain('BreadcrumbList');
    // 頁面用同一個函式產生問答，伺服器 HTML 與畫面文字才會一致
    const page = readFileSync('src/pages/faq/page.tsx', 'utf8');
    expect(page).toContain('buildFaqItems(shipping, firstOrderOffer)');
    // 伺服器不查折扣狀態，首單免運那題只在頁面讀到折扣啟用時列出
    expect(fallback).not.toContain('首次購物');
    expect(page).toContain('useShippingMethods(true)');
    // 其他固定頁不帶 FAQ
    expect(jsonLdBlocks((await render('/about')).html).map((block) => block['@type'])).not.toContain('FAQPage');
  });

  it('serves the body text of the return policy, about, customer service and promotion pages to crawlers', async () => {
    const fallbackOf = async (path: string) => (await render(path)).html.match(/<div data-seo-fallback[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
    const returns = await fallbackOf('/return-policy');
    for (const section of RETURN_POLICY_SECTIONS) {
      expect(returns).toContain(`<h2>${escapeHtml(section.heading)}</h2>`);
      for (const text of [...section.paragraphs, ...(section.after ?? [])]) expect(returns).toContain(`<p>${escapeHtml(text)}</p>`);
    }
    expect(returns).toContain(escapeHtml(siteContent.registeredAddress));

    const about = await fallbackOf('/about');
    for (const text of [...ABOUT_STORY.paragraphs, ...ABOUT_TALK.paragraphs, ...ABOUT_SELECTION_PRINCIPLES.map((item) => item.description)]) {
      expect(about).toContain(`<p>${escapeHtml(text)}</p>`);
    }
    expect(about).toContain(`統一編號：${siteContent.taxId}`);

    const service = await fallbackOf('/customer-service');
    expect(service).toContain(`<p>${escapeHtml(CUSTOMER_SERVICE_INTRO)}</p>`);
    expect(service).toContain(`<p>${escapeHtml(siteContent.supportContact)}</p>`);

    const promotion = await fallbackOf('/promotion');
    for (const faq of PROMOTION_FAQS) expect(promotion).toContain(`<h3>${escapeHtml(faq.q)}</h3><p>${escapeHtml(faq.a)}</p>`);
    expect(promotion).toContain(escapeHtml(freeShippingRule(resolveShippingMethods({ pickupEnabled: true }))));

    // 頁面讀同一份文字，伺服器 HTML 與畫面才會一致
    expect(readFileSync('src/pages/return-policy/page.tsx', 'utf8')).toContain('RETURN_POLICY_SECTIONS.map(');
    expect(readFileSync('src/pages/about/page.tsx', 'utf8')).toContain('ABOUT_STORY.paragraphs.map(');
    expect(readFileSync('src/pages/customer-service/page.tsx', 'utf8')).toContain('{CUSTOMER_SERVICE_INTRO}');
    const promotionPage = readFileSync('src/pages/promotion/page.tsx', 'utf8');
    expect(promotionPage).toContain('PROMOTION_FAQS.map(');
    expect(promotionPage).toContain('PROMOTION_STEPS.map(');
  });

  it('puts the Shopify article body into the crawler text, so AI crawlers that do not run JavaScript can read it', async () => {
    const shopifyArticle = {
      title: '生理褲怎麼選', handle: 'period-underwear-guide', excerpt: '摘要', publishedAt: '2026-11-22T00:00:00Z',
      seo: { title: null, description: null }, image: null, tags: ['公開'],
      contentHtml: '<p>兩種說法都對。</p><h2>同樣叫生理褲</h2><ul><li>防漏<a href="#source-1">[1]</a></li></ul><h2>查核來源</h2><ul><li><a href="https://health.clevelandclinic.org/x">Cleveland Clinic</a></li></ul><script>bad()</script>',
    };
    const { html, queries } = await render('/blog/period-underwear-guide', { articles: { nodes: [shopifyArticle] } });
    expect(queries.find((query) => query.name === 'SeoArticles')).toBeDefined();
    const fallback = html.match(/<div data-seo-fallback[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
    expect(fallback).toContain('<section><p>兩種說法都對。</p><h2>同樣叫生理褲</h2><ul><li>防漏<a href="#source-1">[1]</a></li></ul><h2>查核來源</h2><ul><li><a href="https://health.clevelandclinic.org/x">Cleveland Clinic</a></li></ul></section>');
    expect(fallback).not.toContain('bad()');

    // 列表頁與其他頁不需要本文，不多取
    const list = await render('/community', { articles: { nodes: [shopifyArticle] } });
    expect(list.html).not.toContain('兩種說法都對');
  });

  it('prefers a public Shopify article and answers unknown articles with 404', async () => {
    const shopifyArticle = { title: 'SAENGAK 編輯團隊的新文章', handle: 'new-article', excerpt: '摘要', publishedAt: '2026-11-01T00:00:00Z', seo: { title: null, description: null }, image: null, tags: ['公開'] };
    const found = await render('/blog/new-article', { articles: { nodes: [shopifyArticle] } });
    expect(found.response.status).toBe(200);
    expect(found.html).toContain('<title>LUCISSI CARE 編輯團隊的新文章｜LUCISSI CARE</title>');

    const hidden = await render('/blog/new-article', { articles: { nodes: [{ ...shopifyArticle, tags: ['草稿'] }] } });
    expect(hidden.response.status).toBe(404);
    expect(hidden.html).toContain('<meta name="robots" content="noindex,nofollow" />');

    // Shopify 沒有回應時不能斷定文章不存在
    const offline = await render('/blog/new-article', { articles: new Error('offline') });
    expect(offline.response.status).toBe(200);

    const list = await render('/community', { articles: { nodes: [shopifyArticle] } });
    expect(list.html).toContain('<a href="/blog/new-article">LUCISSI CARE 編輯團隊的新文章</a>');
    expect(list.html).not.toContain('/blog/daily-feminine-care-guide');

    // 有公開的 Shopify 文章時，網站只用 Shopify 文章，精選文章的網址視同不存在（與文章頁相同）
    const curated = await render('/blog/daily-feminine-care-guide', { articles: { nodes: [shopifyArticle] } });
    expect(curated.response.status).toBe(404);
  });

  it('computes the head without waiting on the shell', async () => {
    const head = await documentHeadFor(new URL('https://lucissicare.com/login'), fakeFetch().impl);
    expect(head).toMatchObject({ title: '會員登入｜LUCISSI CARE', robots: 'noindex,nofollow', status: 200 });
    expect(head.fallback).toBeUndefined();
  });
});

describe('listing structured data and article update times (2026-12-10)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const listingNode = (id: number, title: string, overrides: Record<string, unknown> = {}) => ({
    id: `gid://shopify/Product/${id}`, title, handle: `p${id}`, productType: '每日清潔', tags: [] as string[], ...overrides,
  });

  it('marks product listings as a CollectionPage of the same products, in page order', async () => {
    const listing = { nodes: [listingNode(4, 'Saengak 私密潔淨慕斯'), listingNode(5, 'Saengak 益生菌私密濕巾'), listingNode(2, '純棉內褲', { productType: '舒適內搭' })] };
    const category = await render(`/products?category=${encodeURIComponent('私密保養')}`, { listing });
    const [collection, breadcrumbs] = jsonLdBlocks(category.html);
    expect(collection).toMatchObject({
      '@type': 'CollectionPage',
      url: `https://lucissicare.com/products?category=${encodeURIComponent('私密保養')}`,
      isPartOf: { '@id': 'https://lucissicare.com/#website' },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: 2,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Saengak 私密潔淨慕斯', url: 'https://lucissicare.com/product/4' },
          { '@type': 'ListItem', position: 2, name: 'Saengak 益生菌私密濕巾', url: 'https://lucissicare.com/product/5' },
        ],
      },
    });
    expect(breadcrumbs['@type']).toBe('BreadcrumbList');

    const all = await render('/products', { listing });
    expect(jsonLdBlocks(all.html)[0].mainEntity.numberOfItems).toBe(3);
    // 讀不到商品時不放空的清單
    expect(jsonLdBlocks((await render('/products', { listing: new Error('timeout') })).html)).toEqual([]);
  });

  it('gives the featured page the same picks as the page, with price and a short description', async () => {
    const listing = { nodes: [
      listingNode(1, '純棉內褲', { availableForSale: true, priceRange: { minVariantPrice: { amount: '390.0' } }, description: '純棉、透氣。雙層底襠\n第二行' }),
      listingNode(2, '益生菌私密舒緩凝膠', { availableForSale: true, priceRange: { minVariantPrice: { amount: '650.0' } }, description: '舒緩凝膠' }),
      listingNode(3, '精選慕斯', { tags: ['精選'], availableForSale: false, priceRange: { minVariantPrice: { amount: '480.0' } }, description: '' }),
      listingNode(6, '洗衣袋', { availableForSale: true, priceRange: { minVariantPrice: { amount: '199.0' } }, description: '洗衣袋' }),
      listingNode(7, '除毛刀', { availableForSale: true, priceRange: { minVariantPrice: { amount: '150.0' } }, description: '除毛刀說明', subtitle: { value: '比基尼線修整｜安全護網刀頭' } }),
    ] };
    const { html, queries } = await render('/best-rated', { listing });
    expect(queries.find((query) => query.name === 'SeoListing')).toBeDefined();
    const fallback = html.match(/<div data-seo-fallback[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
    // 核心商品先、其他有貨商品補滿 4 格；售完的標籤精選不放
    expect(fallback).toContain('<h2><a href="/product/2">益生菌私密舒緩凝膠</a></h2><p>NT$650｜舒緩凝膠</p>');
    expect(fallback).toContain('<h2><a href="/product/1">純棉內褲</a></h2><p>NT$390｜純棉 透氣</p>');
    expect(fallback).not.toContain('/product/3"');
    // 說明與商品卡相同，只有第一句
    expect(fallback).not.toContain('雙層底襠');
    // 有副標時和商品卡一樣用副標，不放說明（2026-12-22）
    expect(fallback).toContain('<p>NT$150｜比基尼線修整｜安全護網刀頭</p>');
    expect(fallback).not.toContain('除毛刀說明');
    const [collection] = jsonLdBlocks(html);
    expect(collection.mainEntity.itemListElement.map((item: { url: string }) => item.url)).toEqual([
      'https://lucissicare.com/product/2', 'https://lucissicare.com/product/1', 'https://lucissicare.com/product/6', 'https://lucissicare.com/product/7',
    ]);
    expect(fallback).toContain('<a href="/products">全部商品</a>');

    const offline = await render('/best-rated', { listing: new Error('timeout') });
    expect(offline.response.status).toBe(200);
    expect(jsonLdBlocks(offline.html)).toEqual([]);
  });

  it('uses the Admin API update time for an article dateModified when app credentials are set', async () => {
    const shopifyArticle = { title: '安全褲', handle: 'safety-shorts-underwear', excerpt: '摘要', publishedAt: '2026-11-22T13:09:54Z', seo: { title: null, description: null }, image: null, tags: ['公開'] };
    // 沒有金鑰（本機、測試、預覽）：dateModified 用發布時間，也不呼叫 Admin API
    const plain = await render('/blog/safety-shorts-underwear', { articles: { nodes: [shopifyArticle] } });
    expect(jsonLdBlocks(plain.html)[0]).toMatchObject({ datePublished: '2026-11-22T13:09:54Z', dateModified: '2026-11-22T13:09:54Z' });

    vi.stubEnv('SHOPIFY_APP_CLIENT_ID', 'id');
    vi.stubEnv('SHOPIFY_APP_CLIENT_SECRET', 'secret');
    const storefront = fakeFetch({ articles: { nodes: [shopifyArticle] } });
    const adminCalls: string[] = [];
    const impl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/admin/')) {
        adminCalls.push(url);
        if (url.endsWith('/access_token')) return new Response(JSON.stringify({ access_token: 'tok' }));
        return new Response(JSON.stringify({ data: { articles: { nodes: [{ handle: 'safety-shorts-underwear', updatedAt: '2026-12-09T15:49:06Z' }] } } }));
      }
      return storefront.impl(input, init);
    }) as typeof fetch;
    const response = await handleRequest(request('/blog/safety-shorts-underwear'), impl);
    const [posting] = jsonLdBlocks(await response.text());
    expect(posting).toMatchObject({ datePublished: '2026-11-22T13:09:54Z', dateModified: '2026-12-09T15:49:06Z' });
    expect(adminCalls).toHaveLength(2);
  });
});
