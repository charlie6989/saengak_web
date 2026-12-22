/**
 * 文章表格（2026-12-22）。
 *
 * 每個表格包一層 `.article-table-wrap`。三欄以上的表格在手機上原本是在框內左右捲動，
 * 但畫面沒有提示，最右邊的欄只露出一條邊（〈生理褲是什麼〉的「吸收型月經褲」、〈安全褲〉的第二種穿法都看不到）。
 * 改成加上 `.article-table-wrap--stack`：手機寬度時每一列變成一張卡片，第一格當標題，
 * 其他格前面用 `data-label` 標出欄名（CSS 在 `src/index.css`）。桌機維持原本的表格。
 */

/** 這個欄數以上，手機改成卡片 */
export const STACK_MIN_COLUMNS = 3;

/**
 * 依表頭文字決定每一欄的標籤。欄數不到 STACK_MIN_COLUMNS 時回傳 null（維持表格）。
 * 沒有表頭或表頭格是空的，該欄標籤就是空字串（卡片上不顯示欄名）。
 */
export function stackLabels(headerTexts: string[] | null, columnCount: number): string[] | null {
  if (columnCount < STACK_MIN_COLUMNS) return null;
  return Array.from({ length: columnCount }, (_, i) => (headerTexts?.[i] ?? '').replace(/\s+/g, ' ').trim());
}

/** 包外框，三欄以上的表格加上卡片用的 class 與欄名。直接修改傳入的文件。 */
export function prepareArticleTables(doc: Document): void {
  doc.querySelectorAll('table').forEach((table) => {
    let wrap = table.parentElement;
    if (!wrap?.classList.contains('article-table-wrap')) {
      wrap = doc.createElement('div');
      wrap.className = 'article-table-wrap';
      table.replaceWith(wrap);
      wrap.appendChild(table);
    }

    const rows = Array.from(table.rows);
    const columnCount = rows.reduce((max, row) => Math.max(max, row.cells.length), 0);
    const headerRow =
      table.tHead?.rows[0] ??
      (rows[0] && Array.from(rows[0].cells).every((cell) => cell.tagName === 'TH') ? rows[0] : null);
    const labels = stackLabels(
      headerRow ? Array.from(headerRow.cells).map((cell) => cell.textContent ?? '') : null,
      columnCount,
    );
    if (!labels) return;

    wrap.classList.add('article-table-wrap--stack');
    rows.forEach((row) => {
      if (row === headerRow || row.parentElement?.tagName === 'THEAD') {
        row.classList.add('article-table-head');
        return;
      }
      Array.from(row.cells).forEach((cell, i) => {
        if (labels[i]) cell.setAttribute('data-label', labels[i]);
      });
    });
  });
}
