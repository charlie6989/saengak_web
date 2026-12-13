// Remix Icon 自架子集共用的掃描與解析邏輯（scripts/build-icon-font.mjs 與 tests/icon-font.test.ts 共用）。
// 2026-12-13：原本從 cdn.jsdelivr.net 載入完整 remixicon.css 與 162 KiB 字型，PageSpeed 手機列為擋住畫面的資源；
// 改成只放網站用到的圖示，跟主樣式表一起載入。
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const REMIXICON_CSS = 'node_modules/remixicon/fonts/remixicon.css';
export const ICON_FONT_FILE = 'src/assets/fonts/remixicon-subset.woff2';
export const ICON_CSS_FILE = 'src/styles/remixicon.css';
export const ICON_SOURCE_ROOTS = ['src', 'index.html'];

const SOURCE_EXTENSIONS = /\.(tsx?|jsx?|html)$/;
const ICON_TOKEN = /\bri-[a-z0-9]+(?:-[a-z0-9]+)*/g;
// 例如 `ri-${open ? 'subtract' : 'add'}-line`：取出 ${} 裡的字串，各自接上後綴
const DYNAMIC_ICON = /ri-\$\{([^}]*)\}([a-z0-9-]*)/g;

/** remixicon.css 的「圖示名稱 → 字碼」對照（名稱不含 ri- 前綴）。 */
export function parseRemixiconCss(css) {
  const map = new Map();
  for (const match of css.matchAll(/\.ri-([a-z0-9-]+):before\s*\{\s*content:\s*"\\([0-9a-f]+)";\s*\}/g)) {
    map.set(match[1], match[2]);
  }
  return map;
}

function listSourceFiles(root) {
  const stat = statSync(root);
  if (stat.isFile()) return SOURCE_EXTENSIONS.test(root) ? [root] : [];
  return readdirSync(root).flatMap((name) => listSourceFiles(join(root, name)));
}

/** 原始碼裡出現的所有 ri- 名稱（不含 ri- 前綴），包含用變數組出來的名稱。 */
export function scanIconNames(roots = ICON_SOURCE_ROOTS) {
  const names = new Set();
  for (const file of roots.flatMap(listSourceFiles)) {
    if (/\.test\.[jt]sx?$/.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    for (const [token] of text.matchAll(ICON_TOKEN)) names.add(token.slice(3));
    for (const [, expression, suffix] of text.matchAll(DYNAMIC_ICON)) {
      for (const [, word] of expression.matchAll(/['"]([a-z0-9-]+)['"]/g)) names.add(`${word}${suffix}`);
    }
  }
  return names;
}
