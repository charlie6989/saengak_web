import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  WEB_FONTS_FALLBACK_DELAY_MS,
  WEB_FONTS_HREF,
  WEB_FONTS_STORAGE_KEY,
  loadWebFonts,
  type WebFontsWindow,
} from '../src/lib/webFonts';

interface FakeLink {
  rel: string;
  href: string;
  dataset: Record<string, string | undefined>;
  fireLoad: () => void;
  addEventListener: (type: 'load', listener: () => void) => void;
}

function fakeWindow(options: { readyState?: string; stored?: string | null; storageThrows?: boolean } = {}) {
  const appended: FakeLink[] = [];
  const windowListeners: Array<() => void> = [];
  const timers: Array<{ handler: () => void; timeout: number }> = [];
  const storage = new Map<string, string>();
  if (options.stored) storage.set(WEB_FONTS_STORAGE_KEY, options.stored);

  const document = {
    readyState: options.readyState ?? 'loading',
    head: { appendChild: (node: FakeLink) => appended.push(node) },
    createElement: () => {
      let onLoad: (() => void) | null = null;
      const link: FakeLink = {
        rel: '',
        href: '',
        dataset: {},
        addEventListener: (_type, listener) => {
          onLoad = listener;
        },
        fireLoad: () => onLoad?.(),
      };
      return link;
    },
    querySelector: (selector: string) =>
      selector === 'link[data-web-fonts]' ? appended.find((link) => 'webFonts' in link.dataset) ?? null : null,
  };

  const win = {
    document,
    addEventListener: (_type: 'load', listener: () => void) => windowListeners.push(listener),
    setTimeout: (handler: () => void, timeout: number) => timers.push({ handler, timeout }),
    get localStorage() {
      if (options.storageThrows) throw new Error('SecurityError');
      return {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      };
    },
  } as unknown as WebFontsWindow;

  return { win, appended, windowListeners, timers, storage };
}

describe('loadWebFonts', () => {
  it('waits for window load on a first visit', () => {
    const env = fakeWindow();
    loadWebFonts(env.win);
    expect(env.appended).toHaveLength(0);
    expect(env.windowListeners).toHaveLength(1);

    env.windowListeners[0]();
    expect(env.appended).toHaveLength(1);
    expect(env.appended[0].rel).toBe('stylesheet');
    expect(env.appended[0].href).toBe(WEB_FONTS_HREF);
  });

  it('falls back to a timer when load never fires, and adds the stylesheet only once', () => {
    const env = fakeWindow();
    loadWebFonts(env.win);
    expect(env.timers).toEqual([{ handler: expect.any(Function), timeout: WEB_FONTS_FALLBACK_DELAY_MS }]);

    env.timers[0].handler();
    env.windowListeners[0]();
    expect(env.appended).toHaveLength(1);
  });

  it('loads at once when the page has already finished loading', () => {
    const env = fakeWindow({ readyState: 'complete' });
    loadWebFonts(env.win);
    expect(env.appended).toHaveLength(1);
    expect(env.windowListeners).toHaveLength(0);
  });

  it('loads at once for a returning visitor and remembers a finished load', () => {
    const returning = fakeWindow({ stored: '1' });
    loadWebFonts(returning.win);
    expect(returning.appended).toHaveLength(1);

    const first = fakeWindow({ readyState: 'complete' });
    loadWebFonts(first.win);
    expect(first.storage.get(WEB_FONTS_STORAGE_KEY)).toBeUndefined();
    first.appended[0].fireLoad();
    expect(first.storage.get(WEB_FONTS_STORAGE_KEY)).toBe('1');
  });

  it('still loads fonts when storage is blocked', () => {
    const env = fakeWindow({ storageThrows: true });
    loadWebFonts(env.win);
    env.windowListeners[0]();
    expect(env.appended).toHaveLength(1);
    expect(() => env.appended[0].fireLoad()).not.toThrow();
  });

  it('is no longer imported by the global stylesheet', () => {
    const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
    expect(css).not.toContain('fonts.googleapis.com');
  });
});
