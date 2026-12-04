import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { llmsArticles, renderLlmsTxt } from '../src/domain/llmsTxt';
import { CURATED_ARTICLES } from '../src/content/curatedArticles';

const products = [
  { id: 'gid://shopify/Product/7811130785859', title: 'MEDION 女性私密護理凝膠' },
  { id: 'gid://shopify/Product/1', title: '名稱[有]方括號\n換行' },
  { id: 'not-a-gid', title: '沒有編號' },
  { id: 'gid://shopify/Product/2', title: '' },
];
const articles = [
  { handle: 'period-underwear-guide', title: '生理褲是什麼', seoTitle: '生理褲怎麼選', seoDescription: '整理兩種生理褲的差別。', excerpt: '舊摘要' },
  { handle: 'no-seo', title: '只有標題', excerpt: '用摘要' },
  { handle: 'Bad Handle', title: '不合法的網址' },
];

describe('llms.txt', () => {
  const text = renderLlmsTxt(products, llmsArticles(articles));

  it('依 llmstxt.org 格式：H1、摘要、各區段的連結清單', () => {
    expect(text.startsWith('# LUCISSI CARE\n\n> ')).toBe(true);
    for (const heading of ['## 照護分類', '## 商品', '## LUCISSI Talk 文章', '## 購物說明', '## 關於']) expect(text).toContain(`\n${heading}\n`);
    expect(text).toContain('拜悠衣品有限公司');
  });

  it('列出商品與文章的正式網址，略過沒有編號或名稱的商品與不合法的文章網址', () => {
    expect(text).toContain('- [MEDION 女性私密護理凝膠](https://lucissicare.com/product/7811130785859)');
    expect(text).toContain('- [名稱 有 方括號 換行](https://lucissicare.com/product/1)');
    expect(text).not.toContain('沒有編號');
    expect(text).not.toContain('/product/2)');
    expect(text).toContain('- [生理褲怎麼選](https://lucissicare.com/blog/period-underwear-guide): 整理兩種生理褲的差別。');
    expect(text).toContain('- [只有標題](https://lucissicare.com/blog/no-seo): 用摘要');
    expect(text).not.toContain('Bad Handle');
  });

  it('列出分類、常見問題、退換貨與運費（與網站預設運費相同）', () => {
    expect(text).toContain('https://lucissicare.com/products?category=');
    expect(text).toContain('](https://lucissicare.com/faq): ');
    expect(text).toContain('](https://lucissicare.com/return-policy): ');
    expect(text).toMatch(/- 運費：.*NT\$146.*超商取貨單筆滿 NT\$699、宅配單筆滿 NT\$1,500 免運/);
  });

  it('Shopify 讀不到文章時與網站相同，改列站內精選文章', () => {
    expect(llmsArticles(null).map((article) => article.handle)).toEqual(CURATED_ARTICLES.map((article) => article.handle));
  });

  it('在建置時與 sitemap.xml 一起產生，不放在 public/', () => {
    expect(readFileSync('vite.config.ts', 'utf8')).toContain("fileName: 'llms.txt'");
    expect(() => readFileSync('public/llms.txt')).toThrow();
  });
});
