#!/usr/bin/env node
// 產生網站用到的 Remix Icon 子集字型與樣式（2026-12-13）。
// 新增或改用其他 ri- 圖示後執行：npm run build:icons（需要 Python fontTools 與 brotli：pip install fonttools brotli）。
// tests/icon-font.test.ts 會檢查原始碼用到的圖示都在子集裡，漏跑會讓測試失敗。
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative } from 'node:path';
import { ICON_CSS_FILE, ICON_FONT_FILE, REMIXICON_CSS, parseRemixiconCss, scanIconNames } from './icon-font-lib.mjs';

const pkg = JSON.parse(readFileSync('node_modules/remixicon/package.json', 'utf8'));
const all = parseRemixiconCss(readFileSync(REMIXICON_CSS, 'utf8'));
const used = [...scanIconNames()].sort();
const unknown = used.filter((name) => !all.has(name));
if (unknown.length) {
  console.error(`Remix Icon ${pkg.version} 沒有這些圖示：${unknown.map((name) => `ri-${name}`).join(', ')}`);
  process.exit(1);
}

mkdirSync(dirname(ICON_FONT_FILE), { recursive: true });
execFileSync('pyftsubset', [
  'node_modules/remixicon/fonts/remixicon.ttf',
  `--unicodes=${used.map((name) => `U+${all.get(name)}`).join(',')}`,
  '--flavor=woff2',
  `--output-file=${ICON_FONT_FILE}`,
  '--layout-features=',
  '--no-hinting',
  '--desubroutinize',
  "--name-IDs=*",
], { stdio: 'inherit' });

const fontUrl = relative(dirname(ICON_CSS_FILE), ICON_FONT_FILE);
const css = `/*
* Remix Icon v${pkg.version} 子集（https://remixicon.com，Apache License 2.0）
* 由 scripts/build-icon-font.mjs 產生，請勿手動修改；新增圖示後執行 npm run build:icons。
* 共 ${used.length} 個圖示。
*/
@font-face {
  font-family: "remixicon";
  src: url("${fontUrl}") format("woff2");
  font-display: block;
}

[class^="ri-"], [class*=" ri-"] {
  font-family: 'remixicon' !important;
  font-style: normal;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

${used.map((name) => `.ri-${name}:before { content: "\\${all.get(name)}"; }`).join('\n')}
`;
mkdirSync(dirname(ICON_CSS_FILE), { recursive: true });
writeFileSync(ICON_CSS_FILE, css);
console.log(`Remix Icon ${pkg.version}：${used.length} 個圖示 → ${ICON_FONT_FILE}、${ICON_CSS_FILE}`);
