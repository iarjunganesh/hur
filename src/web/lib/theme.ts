/**
 * Light/dark colour themes and seasonal palettes. The stylesheet holds Snowless Winter Charcoal
 * as the default palette plus four optional palettes (`frost`, `fjord`, `pine`, `cobalt`), each
 * with light and dark variants driven by `data-theme` and `data-palette` on <html>.
 *
 * This module is also imported by scripts/lib/static-export.ts, which allows THEME_INIT_SCRIPT,
 * and only it, as an inline script and adds its hash to the page's Content-Security-Policy.
 */
export const THEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export const PALETTES = ['charcoal', 'frost', 'fjord', 'pine', 'cobalt'] as const;
export type Palette = (typeof PALETTES)[number];
export const DEFAULT_PALETTE: Palette = 'charcoal';

export const PALETTE_LABELS: Readonly<Record<Palette, string>> = {
  charcoal: 'Winter charcoal',
  frost: 'Nordic frost',
  fjord: 'Fjord teal',
  pine: 'Forest pine',
  cobalt: 'Deep cobalt',
};

export const THEME_STORAGE_KEY = 'hur-theme';
export const PALETTE_STORAGE_KEY = 'hur-palette';

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}

export function isPalette(value: unknown): value is Palette {
  return typeof value === 'string' && (PALETTES as readonly string[]).includes(value);
}

/**
 * Runs before first paint so the page never flashes the wrong theme or palette. It is total: if
 * storage or matchMedia throws, the attributes stay unset and the light Winter Charcoal default
 * applies.
 */
export const THEME_INIT_SCRIPT = `try{var d=document.documentElement.dataset;`
  + `var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});`
  + `if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";`
  + `d.theme=t;`
  + `var p=localStorage.getItem(${JSON.stringify(PALETTE_STORAGE_KEY)});`
  + `if(${JSON.stringify(PALETTES)}.indexOf(p)>=0&&p!==${JSON.stringify(DEFAULT_PALETTE)})d.palette=p}catch(e){}`;
