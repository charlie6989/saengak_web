/**
 * 文章的「最後更新」時間（2026-12-10 加入）：BlogPosting 的 dateModified 與 sitemap 的 lastmod 共用。
 *
 * Storefront API 的 Article 沒有 updatedAt，原本兩者都用發布時間，12/9 改寫的文章看起來仍是 11/22 的版本。
 * 伺服器與建置時改從 Admin API 讀實際更新時間（api/_lib/article-updates.ts）；讀不到時退回發布時間。
 */

const validTime = (value?: string): number | undefined => {
  if (!value) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : time;
};

/** 取發布與更新時間中較晚、且格式正確的一個；更新時間早於發布時間（例如先建草稿才發布）時用發布時間。 */
export function articleModifiedAt(publishedAt?: string, updatedAt?: string): string | undefined {
  const published = validTime(publishedAt);
  const updated = validTime(updatedAt);
  if (updated !== undefined && (published === undefined || updated > published)) return updatedAt;
  return published !== undefined ? publishedAt : undefined;
}
