/**
 * 文章實際更新時間（2026-12-10 加入，規則見 src/domain/articleDates.ts）。
 *
 * Storefront API 的 Article 沒有 updatedAt，所以用網站既有的 Shopify App client credentials
 * （`SHOPIFY_APP_CLIENT_ID`／`SHOPIFY_APP_CLIENT_SECRET`，與折扣、訂單同一組）讀 Admin API。
 * 只讀文章 handle 與 updatedAt。沒有金鑰（本機、測試、預覽）或任何失敗都回傳空的 Map，呼叫端退回發布時間。
 */

export interface AdminArticleSource {
  domain: string;
  apiVersion: string;
  clientId: string;
  clientSecret: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

type Env = Record<string, string | undefined>;

/** 從環境變數組出 Admin 讀取設定；缺任何一項就回傳 null（不呼叫 Admin API）。 */
export function adminArticleSourceFromEnv(domain: string, apiVersion: string, env: Env = process.env): AdminArticleSource | null {
  const clientId = env.SHOPIFY_APP_CLIENT_ID?.trim();
  const clientSecret = env.SHOPIFY_APP_CLIENT_SECRET?.trim();
  if (!domain || !apiVersion || !clientId || !clientSecret) return null;
  return { domain, apiVersion, clientId, clientSecret };
}

const DEFAULT_TIMEOUT_MS = 10_000;
const ARTICLES_QUERY = 'query ArticleUpdates { articles(first: 100) { nodes { handle updatedAt } } }';

async function postJson(
  source: AdminArticleSource,
  signal: AbortSignal,
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<unknown> {
  const response = await (source.fetchImpl ?? fetch)(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw new Error(`Shopify responded ${response.status}`);
  return response.json();
}

/**
 * 一次讀取所有文章（目前 17 篇，上限 100）的 handle → updatedAt。失敗時回傳空的 Map，不 throw。
 * `timeoutMs` 是換發 token 加查詢的總時間，middleware 用來保證不拖慢頁面。
 */
export async function fetchArticleUpdatedAt(source: AdminArticleSource): Promise<Map<string, string>> {
  const updates = new Map<string, string>();
  const signal = AbortSignal.timeout(source.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const token = (await postJson(source, signal, `https://${source.domain}/admin/oauth/access_token`, {
      client_id: source.clientId,
      client_secret: source.clientSecret,
      grant_type: 'client_credentials',
    }) as { access_token?: unknown }).access_token;
    if (typeof token !== 'string' || !token) return updates;
    const result = await postJson(
      source,
      signal,
      `https://${source.domain}/admin/api/${source.apiVersion}/graphql.json`,
      { query: ARTICLES_QUERY },
      { 'X-Shopify-Access-Token': token },
    ) as { data?: { articles?: { nodes?: Array<{ handle?: unknown; updatedAt?: unknown }> } } };
    for (const node of result.data?.articles?.nodes ?? []) {
      if (typeof node.handle !== 'string' || typeof node.updatedAt !== 'string') continue;
      // 同一個 handle 出現在不同部落格時取較晚的更新時間
      const previous = updates.get(node.handle);
      if (!previous || Date.parse(node.updatedAt) > Date.parse(previous)) updates.set(node.handle, node.updatedAt);
    }
  } catch {
    return new Map();
  }
  return updates;
}

/**
 * middleware 用：同一個執行個體內快取結果，避免每次開文章頁都換發 token 與查詢。
 * 成功快取 `ttlMs`；失敗（空結果）只快取 `failureTtlMs`，Shopify 恢復後很快重試。
 */
export function createArticleUpdatedAtCache(
  { ttlMs = 10 * 60_000, failureTtlMs = 60_000, now = Date.now }: { ttlMs?: number; failureTtlMs?: number; now?: () => number } = {},
) {
  let cached: { value: Map<string, string>; expiresAt: number } | null = null;
  let pending: Promise<Map<string, string>> | null = null;
  return async function articleUpdatedAt(source: AdminArticleSource | null): Promise<Map<string, string>> {
    if (!source) return new Map();
    if (cached && cached.expiresAt > now()) return cached.value;
    pending ??= fetchArticleUpdatedAt(source).then((value) => {
      cached = { value, expiresAt: now() + (value.size ? ttlMs : failureTtlMs) };
      return value;
    }).finally(() => {
      pending = null;
    });
    return pending;
  };
}
