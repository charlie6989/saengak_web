import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STACK_MIN_COLUMNS, stackLabels } from '../src/lib/articleTables';

describe('文章表格在手機改成卡片', () => {
  it('兩欄維持表格，三欄以上才改成卡片', () => {
    expect(STACK_MIN_COLUMNS).toBe(3);
    expect(stackLabels(['用品', '多久換一次'], 2)).toBeNull();
    expect(stackLabels(['類型', '先確認的角色', '容易混淆的地方'], 3)).toEqual(['類型', '先確認的角色', '容易混淆的地方']);
  });

  it('空的表頭格、沒有表頭或表頭欄數不足時，該欄沒有標籤', () => {
    expect(stackLabels(['', '防漏生理褲', '吸收型月經褲'], 3)).toEqual(['', '防漏生理褲', '吸收型月經褲']);
    expect(stackLabels(null, 3)).toEqual(['', '', '']);
    expect(stackLabels(['劑型', '特點'], 4)).toEqual(['劑型', '特點', '', '']);
  });

  it('表頭文字的換行與多餘空白會收成一格', () => {
    expect(stackLabels(['  方式 ', '特\n 點', '要注意'], 3)).toEqual(['方式', '特 點', '要注意']);
  });

  it('樣式只在手機寬度改成卡片，並顯示欄名', () => {
    const css = readFileSync('src/index.css', 'utf8');
    const mobile = css.slice(css.indexOf('@media (max-width: 640px)', css.indexOf('.article-content table:has')));
    expect(mobile).toContain('.article-content .article-table-wrap--stack tr');
    expect(mobile).toContain('content: attr(data-label)');
    expect(mobile).toMatch(/\.article-table-wrap--stack \.article-table-head[\s\S]*?display: none/);
  });

  it('文章頁用同一個函式處理表格', () => {
    const page = readFileSync('src/pages/blog/page.tsx', 'utf8');
    expect(page).toContain('prepareArticleTables(doc)');
    expect(page).not.toContain("wrap.className = 'article-table-wrap'");
  });
});
