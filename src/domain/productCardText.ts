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
