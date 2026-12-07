/**
 * Check that every colour pair the stylesheet declares meets WCAG 2.2 AA.
 *
 *   node scripts/check-contrast.ts
 *
 * public/styles.css lists its pairs in a `CONTRAST:` comment, one per line:
 * `text: --a on --b` needs 4.5:1 (1.4.3, normal text) and `ui: --a on --b` needs 3:1 (1.4.11,
 * component boundaries and focus indicators). Colours are read from the custom properties in
 * public/assets/brand/tokens.css and public/styles.css. A pair naming an unknown variable fails.
 * This checks declared pairs only: it is not an accessibility audit.
 */
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT, isMain, report} from './lib/repo.ts';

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

if (isMain(import.meta.url)) {
  const styles = readFileSync(join(ROOT, 'public/styles.css'), 'utf8');
  const tokens = readFileSync(join(ROOT, 'public/assets/brand/tokens.css'), 'utf8');
  const pairs = declaredPairs(styles);
  report(checkPairs(pairs, colourVariables(tokens, styles)), `Contrast checks passed (${pairs.length} declared pairs).`);
}
