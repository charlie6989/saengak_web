import { describe, expect, it } from 'vitest';
import { decodeEntities, fallbackTextLength, htmlToFallbackBlocks, safeHref } from '../api/_lib/crawler-content';
import { renderFallbackContent, renderPageFallback } from '../api/_lib/document-head';

describe('文章 HTML 轉爬蟲備援內容', () => {
  it('保留標題、段落、清單與表格列，表格儲存格以｜分隔', () => {
    const blocks = htmlToFallbackBlocks(`
      <p>第一段<strong>重點</strong>。</p>
      <h2>小標</h2><h3>次標</h3>
      <ul><li>一</li><li>二<br>換行</li></ul>
      <table><tr><th>項目</th><th>說明</th></tr><tr><td>A</td><td>甲</td></tr></table>
    `);
    expect(blocks).toEqual([
      { kind: 'p', inlines: [{ text: '第一段重點。' }] },
      { kind: 'h2', inlines: [{ text: '小標' }] },
      { kind: 'h3', inlines: [{ text: '次標' }] },
      { kind: 'li', inlines: [{ text: '一' }] },
      { kind: 'li', inlines: [{ text: '二 換行' }] },
      { kind: 'p', inlines: [{ text: '項目｜說明' }] },
      { kind: 'p', inlines: [{ text: 'A｜甲' }] },
    ]);
  });

  it('連結只留 http(s)、站內路徑與頁內錨點', () => {
    const blocks = htmlToFallbackBlocks(
      '<p><a href="https://example.com/a?b=1&amp;c=2">來源</a> <a href="/product/1">商品</a> <a href="#source-1">[1]</a> <a href="javascript:alert(1)">壞</a> <a href="//evil.example">協定相對</a></p>',
    );
    expect(blocks[0].inlines).toEqual([
      { text: '來源', href: 'https://example.com/a?b=1&c=2' },
      { text: ' ' },
      { text: '商品', href: '/product/1' },
      { text: ' ' },
      { text: '[1]', href: '#source-1' },
      { text: ' 壞 協定相對' },
    ]);
    expect(safeHref('data:text/html,x')).toBeUndefined();
  });

  it('不輸出 script、style 等內容與註解，實體字元會解碼', () => {
    const blocks = htmlToFallbackBlocks('<p>A&nbsp;&amp;&#x4E2D;&#25991;</p><script>alert("x")</script><style>p{}</style><!-- 註解 --><p>B</p>');
    expect(blocks.map((block) => block.inlines.map((inline) => inline.text).join(''))).toEqual(['A &中文', 'B']);
    expect(decodeEntities('&unknown;')).toBe('&unknown;');
  });

  it('輸出時一律跳脫，原文裡的標籤字元不會變成 HTML', () => {
    const html = renderFallbackContent(htmlToFallbackBlocks('<p>&lt;img src=x onerror=alert(1)&gt; "引號"</p><ul><li><a href="/a?x=&quot;y">連結</a></li></ul>'));
    expect(html).toBe('<section><p>&lt;img src=x onerror=alert(1)&gt; &quot;引號&quot;</p><ul><li><a href="/a?x=&quot;y">連結</a></li></ul></section>');
  });

  it('超過上限的內容截斷', () => {
    const blocks = htmlToFallbackBlocks(`<p>${'字'.repeat(50)}</p><p>${'字'.repeat(50)}</p>`, 60);
    expect(fallbackTextLength(blocks)).toBe(60);
  });

  it('內容放在視覺隱藏的備援區塊內、摘要之後', () => {
    const html = renderPageFallback({
      heading: '標題',
      summary: '摘要',
      breadcrumbs: [],
      content: [{ kind: 'h2', inlines: [{ text: '小標' }] }, { kind: 'p', inlines: [{ text: '內文' }] }],
    });
    expect(html).toMatch(/^<div data-seo-fallback style="position:absolute;/);
    expect(html).toContain('<p>摘要</p><section><h2>小標</h2><p>內文</p></section>');
  });
});
