import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ICON_CSS_FILE,
  ICON_FONT_FILE,
  REMIXICON_CSS,
  parseRemixiconCss,
  scanIconNames,
} from '../scripts/icon-font-lib.mjs';

// 2026-12-13：Remix Icon 改為自架子集，只放網站用到的圖示（scripts/build-icon-font.mjs 產生）。
describe('self-hosted Remix Icon subset', () => {
  const subset = parseRemixiconCss(readFileSync(ICON_CSS_FILE, 'utf8'));
  const used = scanIconNames();

  it('covers every ri- icon used in the source (run npm run build:icons after adding one)', () => {
    const missing = [...used].filter((name) => !subset.has(name));
    expect(missing).toEqual([]);
    // 用變數組出來的名稱也要掃到
    expect(used.has('add-line')).toBe(true);
    expect(used.has('subtract-line')).toBe(true);
  });

  it('only ships icons the site uses, with the code points of the installed Remix Icon', () => {
    expect([...subset.keys()].filter((name) => !used.has(name))).toEqual([]);
    const all = parseRemixiconCss(readFileSync(REMIXICON_CSS, 'utf8'));
    for (const [name, code] of subset) expect(all.get(name), name).toBe(code);
  });

  it('keeps the font small and loads it with the main stylesheet, not from a CDN', () => {
    expect(existsSync(ICON_FONT_FILE)).toBe(true);
    expect(statSync(ICON_FONT_FILE).size).toBeLessThan(20 * 1024);
    const css = readFileSync(ICON_CSS_FILE, 'utf8');
    expect(css).toContain('src: url("../assets/fonts/remixicon-subset.woff2") format("woff2")');
    expect(css).toContain('font-display: block');
    expect(readFileSync('src/main.tsx', 'utf8')).toContain("import './styles/remixicon.css'");

    const shell = readFileSync('index.html', 'utf8');
    expect(shell).not.toMatch(/<link[^>]+cdn\.jsdelivr\.net/);
    expect(shell).not.toMatch(/<link[^>]+remixicon/);
  });

  it('no longer allows cdn.jsdelivr.net in the CSP (2026-12-13: nothing loads from it after the icon subset)', () => {
    const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const csp = config.headers
      .flatMap((entry) => entry.headers)
      .filter((header) => header.key.toLowerCase() === 'content-security-policy')
      .map((header) => header.value);
    expect(csp.length).toBeGreaterThan(0);
    for (const value of csp) expect(value).not.toContain('jsdelivr');
  });
});
