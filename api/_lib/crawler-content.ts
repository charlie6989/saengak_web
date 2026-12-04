/**
 * 伺服器 HTML 裡給不執行 JavaScript 的爬蟲（多數 AI 搜尋爬蟲：GPTBot、ClaudeBot、PerplexityBot 等）讀的頁面內容。
 *
 * 2026-12-01 以 GPTBot 抓正式站：文章、常見問題每頁只看得到約 150 字（標題與一句摘要），本文與問答都讀不到。
 * 這裡把 Shopify 文章 HTML 轉成只含標題、段落、清單與連結的區塊；與頁面實際顯示的是同一份內容
 * （React 掛載時整段取代，訪客看不到這段）。不可放頁面上沒有的文字。
 *
 * 不用 DOM 解析：middleware 在 Node.js 執行。輸入視為不可信，輸出一律由 renderPageFallback 跳脫。
 */

export interface FallbackInline {
  text: string;
  /** 只保留 http(s)、站內路徑與頁內錨點 */
  href?: string;
}

export interface FallbackBlock {
  kind: 'h2' | 'h3' | 'p' | 'li';
  inlines: FallbackInline[];
}

const HEADING_2 = new Set(['h1', 'h2']);
const HEADING_3 = new Set(['h3', 'h4', 'h5', 'h6']);
const BLOCK = new Set(['p', 'div', 'section', 'article', 'blockquote', 'figcaption', 'ul', 'ol', 'table', 'thead', 'tbody', 'tfoot', 'header', 'footer', 'aside', 'nav', 'figure', 'details', 'summary', 'pre', 'hr']);
const SKIP_CONTENT = new Set(['script', 'style', 'noscript', 'template', 'svg', 'iframe', 'object', 'canvas']);
/** 一頁最多放這麼多字，避免異常內容讓 HTML 過大 */
export const MAX_FALLBACK_CHARS = 30_000;

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

export function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]+);/gi, (match, name: string) => {
    if (name[0] === '#') {
      const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    return NAMED_ENTITIES[name.toLowerCase()] ?? match;
  });
}

export function safeHref(raw: string | undefined): string | undefined {
  const href = decodeEntities(raw ?? '').trim();
  if (/^https?:\/\//i.test(href) || /^\/(?!\/)/.test(href) || /^#[\w-]+$/.test(href)) return href;
  return undefined;
}

function attribute(attrs: string, name: string): string | undefined {
  const match = attrs.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return match ? (match[1] ?? match[2] ?? match[3]) : undefined;
}

/** Shopify 文章 HTML → 爬蟲備援區塊。表格每一列合成一段（儲存格以「｜」分隔）。 */
export function htmlToFallbackBlocks(html: string, maxChars = MAX_FALLBACK_CHARS): FallbackBlock[] {
  const blocks: FallbackBlock[] = [];
  let current: FallbackBlock | null = null;
  let kind: FallbackBlock['kind'] = 'p';
  let link: string | undefined;
  let skipDepth = 0;
  let total = 0;
  let cellCount = 0;

  const flush = () => {
    if (current) {
      const inlines = current.inlines.map((inline) => ({ ...inline, text: inline.text.replace(/\s+/g, ' ') }));
      // 只去掉區塊頭尾的空白；連結之間的空白要留著，否則相鄰連結的文字會黏在一起
      while (inlines.length && !inlines[0].text.trim()) inlines.shift();
      while (inlines.length && !inlines[inlines.length - 1].text.trim()) inlines.pop();
      if (inlines.length) {
        inlines[0].text = inlines[0].text.trimStart();
        inlines[inlines.length - 1].text = inlines[inlines.length - 1].text.trimEnd();
        blocks.push({ kind: current.kind, inlines });
      }
    }
    current = null;
  };
  const start = (next: FallbackBlock['kind']) => {
    flush();
    kind = next;
  };
  const addText = (text: string) => {
    if (total >= maxChars || !text) return;
    const room = maxChars - total;
    const piece = text.length > room ? text.slice(0, room) : text;
    total += piece.length;
    if (!current) current = { kind, inlines: [] };
    const last = current.inlines[current.inlines.length - 1];
    if (last && last.href === link) last.text += piece;
    else current.inlines.push(link ? { text: piece, href: link } : { text: piece });
  };

  const TOKEN = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)|</g;
  for (const match of html.matchAll(TOKEN)) {
    const [token, rawTag, attrs = '', text] = match;
    if (text !== undefined || token === '<') {
      if (!skipDepth) addText(decodeEntities(text ?? token));
      continue;
    }
    if (!rawTag) continue; // 註解
    const tag = rawTag.toLowerCase();
    const closing = token.startsWith('</');
    if (SKIP_CONTENT.has(tag)) {
      if (!token.endsWith('/>')) skipDepth = Math.max(0, skipDepth + (closing ? -1 : 1));
      continue;
    }
    if (skipDepth) continue;

    if (HEADING_2.has(tag) || HEADING_3.has(tag)) {
      start(closing ? 'p' : HEADING_2.has(tag) ? 'h2' : 'h3');
    } else if (tag === 'li') {
      start(closing ? 'p' : 'li');
    } else if (tag === 'tr') {
      start('p');
      cellCount = 0;
    } else if (tag === 'td' || tag === 'th') {
      if (!closing) {
        if (cellCount > 0) addText('｜');
        cellCount += 1;
      }
    } else if (tag === 'br') {
      addText(' ');
    } else if (tag === 'a') {
      link = closing ? undefined : safeHref(attribute(attrs, 'href'));
    } else if (BLOCK.has(tag)) {
      start('p');
    }
  }
  flush();
  return blocks;
}

export function fallbackTextLength(blocks: FallbackBlock[]): number {
  return blocks.reduce((sum, block) => sum + block.inlines.reduce((n, inline) => n + inline.text.length, 0), 0);
}

/** 商品頁「商品詳情」頁籤裡的文字欄位（Shopify custom metafield），由 document-head.ts 解析。 */
export interface ProductDetails {
  subtitle?: string;
  highlights: string[];
  /** lifestyle_showcase：kind 為 feature 的列在「產品特色」，其餘列在「使用情境」（與商品頁相同）。 */
  sections: Array<{ kind: 'feature' | 'usage'; title: string; description: string }>;
  crafts: Array<{ title: string; description: string }>;
  careInstructions: string[];
  /** 使用／洗滌說明的區塊標題，與商品頁相同（依商品類型）；沒有時只列內容。 */
  careInstructionsTitle?: string;
  /** care_specs 在商品頁顯示的規格（服飾：材質、製造國別；其他商品：規格卡），見 src/domain/productSpecs.ts。 */
  specs?: { title: string; rows: Array<{ label: string; value: string }> };
}

const plain = (text: string): FallbackInline[] => [{ text }];

/**
 * 商品詳情 → 爬蟲備援區塊，順序與商品頁相同：副標、產品特點、產品特色、細節卡、使用情境、規格、使用／洗滌說明。
 * 標題用商品頁同樣的字：產品特點、產品特色、使用情境；規格與使用／洗滌說明的標題依商品類型而不同，
 * 由 src/domain/productSpecs.ts 決定（與商品頁共用）。細節卡標題不放，只列內容。規格每列「欄位：值」。
 * 2026-12-04：說明原本沒有標題，緊接在規格清單後，爬蟲會把使用步驟讀成規格。
 *
 * 2026-12-04：AI 爬蟲（GPTBot 等）原本讀不到材質、產地與成分，回答「這件是什麼材質」時沒有依據。
 *
 * 2026-12-03 Search Console：內衣洗衣袋商品頁被判為除毛刀頁的重複網頁而未收錄；兩頁的伺服器 HTML 各只有
 * 約 80～90 字商品描述，其餘是共用的分類與商品連結。
 */
export function productFallbackBlocks(details: ProductDetails): FallbackBlock[] {
  const blocks: FallbackBlock[] = [];
  const heading = (kind: 'h2' | 'h3', text: string) => blocks.push({ kind, inlines: plain(text) });
  const paragraph = (text: string) => { if (text) blocks.push({ kind: 'p', inlines: plain(text) }); };
  const list = (items: string[]) => items.forEach((item) => blocks.push({ kind: 'li', inlines: plain(item) }));
  const cards = (items: Array<{ title: string; description: string }>) => items.forEach((item) => {
    if (item.title) heading('h3', item.title);
    paragraph(item.description);
  });

  paragraph(details.subtitle ?? '');
  if (details.highlights.length) {
    heading('h2', '產品特點');
    list(details.highlights);
  }
  const features = details.sections.filter((section) => section.kind === 'feature');
  if (features.length) {
    heading('h2', '產品特色');
    cards(features);
  }
  cards(details.crafts);
  const usage = details.sections.filter((section) => section.kind !== 'feature');
  if (usage.length) {
    heading('h2', '使用情境');
    cards(usage);
  }
  if (details.specs?.rows.length) {
    heading('h2', details.specs.title);
    list(details.specs.rows.map((row) => `${row.label}：${row.value}`));
  }
  if (details.careInstructions.length && details.careInstructionsTitle) heading('h2', details.careInstructionsTitle);
  list(details.careInstructions);
  return blocks;
}
