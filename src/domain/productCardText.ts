/**
 * 商品卡顯示的一句說明：去掉 HTML，取第一句（遇到句號、驚嘆號、問號或換行為止），標點換成空白。
 * 商品卡（ProductCard）與精選商品頁的伺服器備援內容共用，兩邊文字才會一致（備援內容只能放頁面上同樣顯示的文字）。
 */
export function cardDescription(description: string | null | undefined): string {
  const rawDesc = (description || '').replace(/<[^>]+>/g, '').trim();
  if (!rawDesc) return '';

  const firstSentence = rawDesc.split(/[。！？!?\n\r]/)[0] ?? '';
  return firstSentence
    .replace(/[，；;：:、\-_—–~～()（）「」『』\t]+/g, ' ')
    .replace(/\.{2,}|…/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 商品卡的一行重點（2026-12-22）：有 Shopify 副標（custom.subtitle）就用副標，沒有才用 cardDescription 的第一句。
 * 商品卡與精選商品頁的伺服器備援內容共用，爬蟲看到的文字才會和頁面一致。
 */
export function cardSummary(subtitle: string | null | undefined, description: string | null | undefined): string {
  const trimmed = (subtitle || '').replace(/\s+/g, ' ').trim();
  return trimmed || cardDescription(description);
}
