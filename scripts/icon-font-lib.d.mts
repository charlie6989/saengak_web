export const REMIXICON_CSS: string;
export const ICON_FONT_FILE: string;
export const ICON_CSS_FILE: string;
export const ICON_SOURCE_ROOTS: string[];
export function parseRemixiconCss(css: string): Map<string, string>;
export function scanIconNames(roots?: string[]): Set<string>;
