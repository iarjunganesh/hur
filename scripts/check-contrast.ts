/**
 * Check that every colour pair the stylesheet declares meets WCAG 2.2 AA.
 *
 *   node scripts/check-contrast.ts
 *
 * public/styles.css lists its pairs in a `CONTRAST:` comment, one per line:
 * `text: --a on --b` needs 4.5:1 (1.4.3, normal text) and `ui: --a on --b` needs 3:1 (1.4.11,
 * component boundaries and focus indicators). Colours are read from the custom properties in
 * public/assets/brand/tokens.css and public/styles.css. A pair naming an unknown variable fails.
 * Every pair is checked in both themes: the light palette is every custom property outside the
 * `:root[data-theme="dark"]` rule, and the dark palette is the light one with that rule laid over it.
 * This checks declared pairs only: it is not an accessibility audit.
 */
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT, isMain, report} from './lib/repo.ts';
import {DEFAULT_PALETTE, PALETTES} from '../src/web/lib/theme.ts';

export const THRESHOLDS = {text: 4.5, ui: 3} as const;
export type PairKind = keyof typeof THRESHOLDS;
export interface Pair {
  kind: PairKind;
  fg: string;
  bg: string;
}

/** Relative luminance of a six-digit hex colour such as #0b1f2a. */
export function luminance(hex: string): number {
  const channels = (hex.replace('#', '').match(/../g) ?? []).map(x => Number.parseInt(x, 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Custom properties with a six-digit hex value, from any number of stylesheets. The lookbehind
 * starts a match only where a name starts, so a long run of name characters is read once.
 */
export function colourVariables(...sheets: string[]): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const css of sheets) {
    for (const [, name, value] of css.matchAll(/(?<![\w-])(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)) if (name && value) vars[name] = value.toLowerCase();
  }
  return vars;
}

/** One declared pair per line, matched whole, so blank lines are not re-read from each other. */
const PAIR_LINE = /^\s*(text|ui):\s*(--[\w-]+)\s+on\s+(--[\w-]+)\s*$/;

export function declaredPairs(css: string): Pair[] {
  const block = /CONTRAST:[\s\S]*?\*\//.exec(css)?.[0] ?? '';
  return block.split('\n').flatMap(line => {
    const [, kind, fg, bg] = PAIR_LINE.exec(line) ?? [];
    return kind ? [{kind: kind as PairKind, fg: fg ?? '', bg: bg ?? ''}] : [];
  });
}

export function checkPairs(pairs: readonly Pair[], vars: Record<string, string>): string[] {
  if (!pairs.length) return ['public/styles.css declares no CONTRAST pairs'];
  const problems: string[] = [];
  for (const {kind, fg, bg} of pairs) {
    const fgValue = vars[fg], bgValue = vars[bg];
    if (!fgValue || !bgValue) { problems.push(`${kind}: ${fg} on ${bg} names an unknown colour variable`); continue; }
    const ratio = contrastRatio(fgValue, bgValue);
    if (ratio < THRESHOLDS[kind]) problems.push(`${kind}: ${fg} (${fgValue}) on ${bg} (${bgValue}) is ${ratio.toFixed(2)}:1, below ${THRESHOLDS[kind]}:1`);
  }
  return problems;
}

const DARK_RULE = /:root\[data-theme="dark"\]\s*\{[^}]*\}/;
const ANY_VARIANT_RULE = /:root(?:\[data-[^\]]+\])+\s*\{[^}]*\}/g;

const paletteRule = (styles: string, selector: string): string => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`${escaped}\\s*\\{[^}]*\\}`).exec(styles)?.[0] ?? '';
};

/** The light and dark palettes of the default theme. */
export function themePalettes(tokens: string, styles: string): {light: Record<string, string>; dark: Record<string, string>} {
  const dark = DARK_RULE.exec(styles)?.[0] ?? '';
  const light = colourVariables(tokens, styles.replace(ANY_VARIANT_RULE, ''));
  return {light, dark: {...light, ...colourVariables(dark)}};
}

/** Every declared palette in both light and dark themes, keyed as `<palette> (<theme>)`. */
export function allThemePalettes(tokens: string, styles: string, palettes: readonly string[] = PALETTES): Record<string, Record<string, string>> {
  const base = themePalettes(tokens, styles);
  const result: Record<string, Record<string, string>> = {};
  for (const name of palettes) {
    if (name === DEFAULT_PALETTE) {
      result[`${name} (light)`] = base.light;
      result[`${name} (dark)`] = base.dark;
    } else {
      const lightOverride = paletteRule(styles, `:root[data-palette="${name}"]`);
      const darkOverride = paletteRule(styles, `:root[data-theme="dark"][data-palette="${name}"]`);
      result[`${name} (light)`] = {...base.light, ...colourVariables(lightOverride)};
      result[`${name} (dark)`] = {...base.dark, ...colourVariables(darkOverride)};
    }
  }
  return result;
}

if (isMain(import.meta.url)) {
  const styles = readFileSync(join(ROOT, 'public/styles.css'), 'utf8');
  const tokens = readFileSync(join(ROOT, 'public/assets/brand/tokens.css'), 'utf8');
  const pairs = declaredPairs(styles);
  const problems: string[] = [];
  if (!DARK_RULE.test(styles)) problems.push('public/styles.css has no :root[data-theme="dark"] palette');
  for (const name of PALETTES) {
    if (name === DEFAULT_PALETTE) continue;
    if (!paletteRule(styles, `:root[data-palette="${name}"]`)) problems.push(`public/styles.css is missing :root[data-palette="${name}"]`);
    if (!paletteRule(styles, `:root[data-theme="dark"][data-palette="${name}"]`)) problems.push(`public/styles.css is missing :root[data-theme="dark"][data-palette="${name}"]`);
  }
  const all = allThemePalettes(tokens, styles);
  for (const [label, vars] of Object.entries(all)) {
    problems.push(...checkPairs(pairs, vars).map(p => `${label}: ${p}`));
  }
  report(problems, `Contrast checks passed (${pairs.length} declared pairs across ${Object.keys(all).length} theme/palette combinations).`);
}
