import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { sentryVitePlugin } from '@sentry/vite-plugin'
import { SHOPIFY_ADMIN_API_VERSION, SHOPIFY_API_VERSION, SHOPIFY_STOREFRONT_PUBLIC_TOKEN, SHOPIFY_STORE_DOMAIN } from './api/_lib/shopify-config'
import { adminArticleSourceFromEnv, fetchArticleUpdatedAt } from './api/_lib/article-updates'
import { fetchSitemapArticles, fetchSitemapProducts, renderSitemap, sitemapArticles } from './src/domain/sitemap'
import { fetchLiveFirstOrderOffer, llmsArticles, renderLlmsTxt } from './src/domain/llmsTxt'

/** 建置時產生 sitemap.xml 與 llms.txt。讀不到 Shopify 時只列固定頁面並警告，不讓部署失敗。 */
function sitemapPlugin(): Plugin {
  return {
    name: 'product-sitemap',
    apply: 'build',
    async generateBundle() {
      const storefront = {
        domain: SHOPIFY_STORE_DOMAIN,
        apiVersion: SHOPIFY_API_VERSION,
        token: SHOPIFY_STOREFRONT_PUBLIC_TOKEN,
      };
      // 文章 lastmod 用實際更新時間；建置環境沒有 Admin 金鑰（本機、預覽）時是空的，退回發布時間
      const adminSource = adminArticleSourceFromEnv(SHOPIFY_STORE_DOMAIN, SHOPIFY_ADMIN_API_VERSION);
      const [products, shopifyArticles, articleUpdates, firstOrderOffer] = await Promise.all([
        fetchSitemapProducts(storefront).catch((error: unknown) => {
          this.warn(`sitemap.xml 只列固定頁面，讀取商品失敗：${error instanceof Error ? error.message : 'unknown error'}`);
          return [];
        }),
        fetchSitemapArticles(storefront).catch((error: unknown) => {
          this.warn(`sitemap.xml 只列站內精選文章，讀取文章失敗：${error instanceof Error ? error.message : 'unknown error'}`);
          return null;
        }),
        adminSource ? fetchArticleUpdatedAt(adminSource) : Promise.resolve(new Map<string, string>()),
        fetchLiveFirstOrderOffer().catch((error: unknown) => {
          this.warn(`llms.txt 不列首單免運，讀取優惠狀態失敗：${error instanceof Error ? error.message : 'unknown error'}`);
          return null;
        }),
      ]);
      if (adminSource && articleUpdates.size === 0) this.warn('sitemap.xml 文章 lastmod 用發布時間：讀不到 Admin API 的文章更新時間');
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: renderSitemap(products, sitemapArticles(shopifyArticles, articleUpdates)) });
      // AI 搜尋用的網站導覽，與 sitemap 同一份商品與文章資料（src/domain/llmsTxt.ts）
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: renderLlmsTxt(products, llmsArticles(shopifyArticles), firstOrderOffer) });
    },
  };
}

function devApiPlugin(): Plugin {
  return {
    name: 'dev-api-server',
    configureServer(server) {
      server.middlewares.use('/api/create-shopify-cart', async (req, res) => {
        try {
          const method = req.method || 'GET';
          const headers = new Headers();
          Object.entries(req.headers).forEach(([name, value]) => {
            if (Array.isArray(value)) {
              value.forEach((item) => headers.append(name, item));
            } else if (value) {
              headers.set(name, value);
            }
          });

          const body = method === 'POST'
            ? await new Promise<string>((resolve, reject) => {
                let value = '';
                req.on('data', (chunk) => { value += chunk; });
                req.on('end', () => resolve(value));
                req.on('error', reject);
              })
            : undefined;

          const host = req.headers.host || 'localhost:3000';
          const webRequest = new Request(`http://${host}/api/create-shopify-cart`, {
            method,
            headers,
            body,
          });
          const api = await import('./api/create-shopify-cart.js');
          const response = method === 'OPTIONS'
            ? await api.OPTIONS(webRequest)
            : method === 'POST'
              ? await api.POST(webRequest)
              : new Response(JSON.stringify({ error: 'Method not allowed' }), {
                  status: 405,
                  headers: { 'Content-Type': 'application/json', Allow: 'POST, OPTIONS' },
                });

          res.statusCode = response.status;
          response.headers.forEach((value, name) => res.setHeader(name, value));
          res.end(await response.text());
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unable to create checkout';
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: message }));
        }
      });

      server.middlewares.use('/api/shopify/discounts', async (req, res) => {
        try {
          const method = req.method || 'GET';
          const headers = new Headers();
          Object.entries(req.headers).forEach(([name, value]) => {
            if (Array.isArray(value)) {
              value.forEach((item) => headers.append(name, item));
            } else if (value) {
              headers.set(name, value);
            }
          });

          const host = req.headers.host || 'localhost:3000';
          const webRequest = new Request(`http://${host}/api/shopify/discounts`, {
            method,
            headers,
          });
          const api = await import('./api/shopify/discounts.js');
          const response = method === 'OPTIONS'
            ? await api.OPTIONS(webRequest)
            : await api.GET(webRequest);

          res.statusCode = response.status;
          response.headers.forEach((value, name) => res.setHeader(name, value));
          res.end(await response.text());
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unable to fetch discounts';
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: message }));
        }
      });

      server.middlewares.use('/api/promotions/claim', async (req, res) => {
        try {
          const method = req.method || 'POST';
          const headers = new Headers();
          Object.entries(req.headers).forEach(([name, value]) => {
            if (Array.isArray(value)) {
              value.forEach((item) => headers.append(name, item));
            } else if (value) {
              headers.set(name, value);
            }
          });

          const body = method === 'POST'
            ? await new Promise<string>((resolve, reject) => {
                let value = '';
                req.on('data', (chunk) => { value += chunk; });
                req.on('end', () => resolve(value));
                req.on('error', reject);
              })
            : undefined;

          const host = req.headers.host || 'localhost:3000';
          const webRequest = new Request(`http://${host}/api/promotions/claim`, {
            method,
            headers,
            body,
          });
          const api = await import('./api/promotions/claim.js');
          const response = method === 'OPTIONS'
            ? await api.OPTIONS(webRequest)
            : method === 'POST'
              ? await api.POST(webRequest)
              : new Response(JSON.stringify({ error: 'Method not allowed' }), {
                  status: 405,
                  headers: { 'Content-Type': 'application/json', Allow: 'POST, OPTIONS' },
                });

          res.statusCode = response.status;
          response.headers.forEach((value, name) => res.setHeader(name, value));
          res.end(await response.text());
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unable to claim promotion coupon';
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: message }));
        }
      });

      server.middlewares.use('/api/admin-users', async (req, res) => {
        try {
          const method = req.method || 'GET';
          const headers = new Headers();
          Object.entries(req.headers).forEach(([name, value]) => {
            if (Array.isArray(value)) {
              value.forEach((item) => headers.append(name, item));
            } else if (value) {
              headers.set(name, value);
            }
          });

          const body = method === 'POST'
            ? await new Promise<string>((resolve, reject) => {
                let value = '';
                req.on('data', (chunk) => { value += chunk; });
                req.on('end', () => resolve(value));
                req.on('error', reject);
              })
            : undefined;

          const host = req.headers.host || 'localhost:3000';
          const webRequest = new Request(`http://${host}${req.url}`, {
            method,
            headers,
            body,
          });
          const api = await import('./api/admin-users.js');
          const response = await api.handler(webRequest, null);

          res.statusCode = response.status;
          response.headers.forEach((value, name) => res.setHeader(name, value));
          res.end(await response.text());
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unable to query admin users';
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: message }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  Object.assign(process.env, env);

  return {
    appType: 'spa',
    base: process.env.VITE_BASE || '/',
    test: {
      exclude: ['**/node_modules/**', '**/.claude/**', '**/dist/**'],
    },
    plugins: [
      react(),
      devApiPlugin(),
      sitemapPlugin(),
      ...(process.env.SENTRY_AUTH_TOKEN
        ? [sentryVitePlugin({
            org: process.env.SENTRY_ORG,
            project: process.env.SENTRY_PROJECT,
            authToken: process.env.SENTRY_AUTH_TOKEN,
            telemetry: false,
            sourcemaps: {
              filesToDeleteAfterUpload: ['./dist/**/*.map'],
            },
          })]
        : []),
    ],
    server: {
      host: '0.0.0.0',
      port: 3000,
    },
    preview: {
      port: 3000,
      host: '0.0.0.0'
    },
    build: {
      outDir: 'dist',
      sourcemap: process.env.SENTRY_AUTH_TOKEN ? 'hidden' : false
    }
  };
});
