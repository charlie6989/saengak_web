/**
 * 網頁字型（Noto Sans TC、Noto Serif TC、Cormorant Garamond）改在頁面載完後才載入（2026-12-07）。
 *
 * 原本在 index.css 用 @import 載入 Google Fonts：Noto Sans TC 的可變字重切片約 1.2 MB，
 * 慢速 4G 下會和首頁需要的版面分塊（Header、Footer）搶頻寬，首頁要約 7.5 秒才第一次畫出畫面。
 * 改成 window load 之後才加入樣式表，先用系統字型（PingFang TC、微軟正黑體）畫出畫面，
 * 字型到了再以 display=swap 換上。
 *
 * 曾經載完過字型的瀏覽器（localStorage 有標記）直接載入：字型多半已在快取裡，
 * 不必再等，也避免回訪者每次都看到字型切換。
 */

export const WEB_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300..900&family=Noto+Serif+TC:wght@400&family=Cormorant+Garamond:ital,wght@1,400&display=swap'

export const WEB_FONTS_STORAGE_KEY = 'lucissi:web-fonts-loaded'

/** load 事件一直沒來（某個資源卡住）時，最晚這個時間後仍載入字型。 */
export const WEB_FONTS_FALLBACK_DELAY_MS = 8000

interface FontLinkElement {
  rel: string
  href: string
  dataset: Record<string, string | undefined>
  addEventListener(type: 'load', listener: () => void, options?: { once?: boolean }): void
}

interface FontDocument {
  readyState: string
  head: { appendChild(node: FontLinkElement): unknown }
  createElement(tag: 'link'): FontLinkElement
  querySelector(selector: string): unknown
}

interface FontStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export interface WebFontsWindow {
  document: FontDocument
  addEventListener(type: 'load', listener: () => void, options?: { once?: boolean }): void
  setTimeout(handler: () => void, timeout: number): unknown
  readonly localStorage?: FontStorage
}

function storageOf(win: WebFontsWindow): FontStorage | null {
  try {
    return win.localStorage ?? null
  } catch {
    return null
  }
}

function hasLoadedBefore(win: WebFontsWindow): boolean {
  try {
    return storageOf(win)?.getItem(WEB_FONTS_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function rememberLoaded(win: WebFontsWindow) {
  try {
    storageOf(win)?.setItem(WEB_FONTS_STORAGE_KEY, '1')
  } catch {
    // 無痕或封鎖儲存：下次仍照首次造訪處理。
  }
}

function injectStylesheet(win: WebFontsWindow) {
  const doc = win.document
  if (doc.querySelector('link[data-web-fonts]')) return
  const link = doc.createElement('link')
  link.rel = 'stylesheet'
  link.href = WEB_FONTS_HREF
  link.dataset.webFonts = ''
  link.addEventListener('load', () => rememberLoaded(win), { once: true })
  doc.head.appendChild(link)
}

/**
 * 加入 Google Fonts 樣式表：回訪者立即載入；首次造訪等 window load（或最晚 8 秒）後載入。
 * 重複呼叫只會加入一次。
 */
export function loadWebFonts(win: WebFontsWindow = window as unknown as WebFontsWindow) {
  if (hasLoadedBefore(win) || win.document.readyState === 'complete') {
    injectStylesheet(win)
    return
  }
  const inject = () => injectStylesheet(win)
  win.addEventListener('load', inject, { once: true })
  win.setTimeout(inject, WEB_FONTS_FALLBACK_DELAY_MS)
}
