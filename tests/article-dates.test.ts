import { describe, expect, it, vi } from 'vitest';
import { articleModifiedAt } from '../src/domain/articleDates';
import { adminArticleSourceFromEnv, createArticleUpdatedAtCache, fetchArticleUpdatedAt, type AdminArticleSource } from '../api/_lib/article-updates';
import { buildArticleJsonLd } from '../src/lib/structuredData';
import { renderSitemap, sitemapArticles } from '../src/domain/sitemap';

const SOURCE: AdminArticleSource = { domain: 'shop.myshopify.com', apiVersion: '2026-07', clientId: 'id', clientSecret: 'secret' };

/** 假的 Admin API：換發 token 後回傳文章 handle 與 updatedAt；記錄呼叫的網址。 */
function adminFetch(nodes: unknown[] = [], { tokenStatus = 200 }: { tokenStatus?: number } = {}) {
  const calls: string[] = [];
  const impl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith('/admin/oauth/access_token')) {
      expect(JSON.parse(String(init?.body))).toEqual({ client_id: 'id', client_secret: 'secret', grant_type: 'client_credentials' });
      return new Response(JSON.stringify(tokenStatus === 200 ? { access_token: 'tok' } : {}), { status: tokenStatus });
    }
    expect(new Headers(init?.headers).get('X-Shopify-Access-Token')).toBe('tok');
    return new Response(JSON.stringify({ data: { articles: { nodes } } }));
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe('articleModifiedAt', () => {
  it('uses the later of the publish and update times', () => {
    expect(articleModifiedAt('2026-11-22T13:09:54Z', '2026-12-09T15:49:06Z')).toBe('2026-12-09T15:49:06Z');
    // 先建草稿才發布：更新時間早於發布時間
    expect(articleModifiedAt('2026-11-22T13:09:54Z', '2026-11-14T22:17:47Z')).toBe('2026-11-22T13:09:54Z');
    expect(articleModifiedAt('2026-11-22T13:09:54Z', undefined)).toBe('2026-11-22T13:09:54Z');
    expect(articleModifiedAt('2026-11-22T13:09:54Z', 'not a date')).toBe('2026-11-22T13:09:54Z');
    expect(articleModifiedAt(undefined, '2026-12-09T15:49:06Z')).toBe('2026-12-09T15:49:06Z');
    expect(articleModifiedAt(undefined, undefined)).toBeUndefined();
  });

  it('feeds BlogPosting dateModified while keeping datePublished', () => {
    const article = { title: '安全褲', handle: 'safety-shorts-underwear', publishedAt: '2026-11-22T13:09:54Z' };
    expect(buildArticleJsonLd({ ...article, updatedAt: '2026-12-09T15:49:06Z' })).toMatchObject({
      datePublished: '2026-11-22T13:09:54Z',
      dateModified: '2026-12-09T15:49:06Z',
    });
    expect(buildArticleJsonLd(article)).toMatchObject({ datePublished: '2026-11-22T13:09:54Z', dateModified: '2026-11-22T13:09:54Z' });
  });

  it('feeds the sitemap lastmod of Shopify articles', () => {
    const shopify = [
      { handle: 'safety-shorts-underwear', publishedAt: '2026-11-22T13:09:54Z', tags: ['公開'] },
      { handle: 'period-underwear-guide', publishedAt: '2026-11-22T10:23:11Z', tags: ['公開'] },
    ];
    const xml = renderSitemap([], sitemapArticles(shopify, new Map([['safety-shorts-underwear', '2026-12-09T15:49:06Z']])));
    expect(xml).toContain('<loc>https://lucissicare.com/blog/safety-shorts-underwear</loc><lastmod>2026-12-09T15:49:06Z</lastmod>');
    expect(xml).toContain('<loc>https://lucissicare.com/blog/period-underwear-guide</loc><lastmod>2026-11-22T10:23:11Z</lastmod>');
  });
});

describe('Admin API article update times', () => {
  it('needs both app credentials', () => {
    expect(adminArticleSourceFromEnv('shop.myshopify.com', '2026-07', { SHOPIFY_APP_CLIENT_ID: 'id', SHOPIFY_APP_CLIENT_SECRET: 'secret' }))
      .toEqual(SOURCE);
    expect(adminArticleSourceFromEnv('shop.myshopify.com', '2026-07', { SHOPIFY_APP_CLIENT_ID: 'id' })).toBeNull();
    expect(adminArticleSourceFromEnv('shop.myshopify.com', '2026-07', { SHOPIFY_APP_CLIENT_ID: ' ', SHOPIFY_APP_CLIENT_SECRET: 'secret' })).toBeNull();
    expect(adminArticleSourceFromEnv('', '2026-07', { SHOPIFY_APP_CLIENT_ID: 'id', SHOPIFY_APP_CLIENT_SECRET: 'secret' })).toBeNull();
  });

  it('maps handles to updatedAt, keeping the latest when a handle repeats', async () => {
    const { impl, calls } = adminFetch([
      { handle: 'safety-shorts-underwear', updatedAt: '2026-12-09T15:49:06Z' },
      { handle: 'dup', updatedAt: '2026-11-01T00:00:00Z' },
      { handle: 'dup', updatedAt: '2026-12-01T00:00:00Z' },
      { handle: 'dup', updatedAt: '2026-10-01T00:00:00Z' },
      { handle: 42, updatedAt: '2026-12-01T00:00:00Z' },
    ]);
    const updates = await fetchArticleUpdatedAt({ ...SOURCE, fetchImpl: impl });
    expect(Object.fromEntries(updates)).toEqual({ 'safety-shorts-underwear': '2026-12-09T15:49:06Z', dup: '2026-12-01T00:00:00Z' });
    expect(calls).toEqual(['https://shop.myshopify.com/admin/oauth/access_token', 'https://shop.myshopify.com/admin/api/2026-07/graphql.json']);
  });

  it('returns an empty map instead of throwing', async () => {
    expect((await fetchArticleUpdatedAt({ ...SOURCE, fetchImpl: adminFetch([], { tokenStatus: 401 }).impl })).size).toBe(0);
    const offline = vi.fn(async () => { throw new Error('offline'); }) as unknown as typeof fetch;
    expect((await fetchArticleUpdatedAt({ ...SOURCE, fetchImpl: offline })).size).toBe(0);
  });

  it('caches per instance, retrying failures sooner', async () => {
    let clock = 0;
    const cache = createArticleUpdatedAtCache({ ttlMs: 1000, failureTtlMs: 100, now: () => clock });
    const { impl } = adminFetch([{ handle: 'a', updatedAt: '2026-12-09T00:00:00Z' }]);
    expect((await cache({ ...SOURCE, fetchImpl: impl })).get('a')).toBe('2026-12-09T00:00:00Z');
    await cache({ ...SOURCE, fetchImpl: impl });
    expect(impl).toHaveBeenCalledTimes(2); // token + query, once
    clock = 1001;
    await cache({ ...SOURCE, fetchImpl: impl });
    expect(impl).toHaveBeenCalledTimes(4);

    const failing = createArticleUpdatedAtCache({ ttlMs: 1000, failureTtlMs: 100, now: () => clock });
    const broken = adminFetch([], { tokenStatus: 500 });
    await failing({ ...SOURCE, fetchImpl: broken.impl });
    clock += 50;
    await failing({ ...SOURCE, fetchImpl: broken.impl });
    expect(broken.impl).toHaveBeenCalledTimes(1);
    clock += 100;
    await failing({ ...SOURCE, fetchImpl: broken.impl });
    expect(broken.impl).toHaveBeenCalledTimes(2);

    // 沒有金鑰：不呼叫任何 API
    expect((await cache(null)).size).toBe(0);
  });
});
