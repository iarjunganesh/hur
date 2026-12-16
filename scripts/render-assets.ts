/**
 * Emit the light and dark variant of every hand-authored SVG master.
 *
 *   npm run render                          write the variants
 *   node scripts/render-assets.ts --check   CI: variants current, declared colour pairs pass AA
 *
 * **Why variants exist.** Each master carries a light palette and a dark palette inside a
 * `prefers-color-scheme` media query, so it follows the theme when opened on its own. That does
 * not help in a README: there an SVG is an `<img>`, which does not follow GitHub's theme. The
 * README uses a `<picture>` element with one file per theme instead, and this script writes those
 * files from the master, so nothing is maintained twice by hand.
 *
 * **The master's contract.** Inside its `<style>`, a master has a `/* PALETTE:LIGHT *\/` block
 * and a `/* PALETTE:DARK *\/` block, each closed by the matching `/* /PALETTE:... *\/` marker and
 * each holding one `svg { --name: #rrggbb; ... }` rule; everything else uses the variables. A
 * `/* CONTRAST: ... *\/` comment lists the colour pairs to check, as in public/styles.css:
 * `text:` pairs need 4.5:1 and `ui:` pairs 3:1, in both palettes. Rasters (PNG) are not made here.
 */
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {checkPairs, colourVariables, declaredPairs} from './check-contrast.ts';
import {ROOT, isMain, report} from './lib/repo.ts';

/** Every master, relative to the repository root. Its variants sit beside it as -light.svg and -dark.svg. */
export const MASTERS = [
  'public/assets/brand/banner.svg',
  'docs/engineering/architecture/evidence-gate.svg',
  'docs/engineering/architecture/system.svg',
  'docs/lifecycle/diagrams/offboarding-process.svg',
];

export type Theme = 'light' | 'dark';

const block = (theme: Theme): RegExp => {
  const name = theme.toUpperCase();
  return new RegExp(String.raw`/\* PALETTE:${name} \*/[\s\S]*?/\* /PALETTE:${name} \*/\n?`);
};

/** The declarations of one palette block's `svg { ... }` rule. Throws if the master lacks it. */
export function palette(master: string, theme: Theme): string {
  const found = block(theme).exec(master)?.[0];
  const rule = found && /svg\s*\{([^}]*)\}/.exec(found)?.[1];
  if (!rule) throw new Error(`no PALETTE:${theme.toUpperCase()} block with an svg { ... } rule`);
  return rule.trim();
}

/** The master with one palette, as a plain rule, and no media query. */
export function variant(master: string, theme: Theme, source: string): string {
  const declarations = palette(master, theme);
  const body = master
    .replace(block('light'), `/* PALETTE (${theme}) */\nsvg { ${declarations} }\n`)
    .replace(block('dark'), '');
  return `<!-- Generated from ${source} by scripts/render-assets.ts (${theme} theme). Edit the master, then run npm run render. -->\n${body}`;
}

export const variantPath = (master: string, theme: Theme): string => master.replace(/\.svg$/, `-${theme}.svg`);

/**
 * The site shows three diagrams with clickable regions (src/web/lib/diagrams.ts). It deploys only
 * public/, so each of those masters also gets a copy of its light variant there, and a copy of its
 * dark variant beside it with a -dark suffix, for the site's dark theme.
 */
export const SITE_COPIES: Readonly<Record<string, string>> = {
  'docs/engineering/architecture/evidence-gate.svg': 'public/assets/diagrams/evidence-gate.svg',
  'docs/engineering/architecture/system.svg': 'public/assets/diagrams/system.svg',
  'docs/lifecycle/diagrams/offboarding-process.svg': 'public/assets/diagrams/offboarding-process.svg',
};

export const siteCopy = (master: string, theme: Theme): string | undefined => {
  const copy = SITE_COPIES[master];
  return copy && theme === 'dark' ? variantPath(copy, 'dark') : copy;
};

// Motion: SMIL animation elements or CSS keyframes. A master that moves must stop for readers who
// ask for reduced motion, because a README image offers no pause control.
const MOTION = /<animate(?:Motion|Transform)?\b|@keyframes\b/;
const REDUCED_MOTION = /@media\s*\(prefers-reduced-motion:\s*reduce\)/;

/**
 * XML problems that stop a browser from drawing the SVG at all: markup inside the <style> element,
 * a comment containing "--", or an element left open or closed twice. Not a full XML parser.
 */
export function wellFormedProblems(svg: string): string[] {
  const problems: string[] = [];
  const style = /<style>([\s\S]*?)<\/style>/.exec(svg)?.[1] ?? '';
  if (style.includes('<')) problems.push('markup inside <style>; write it differently in the CSS comment');
  const comments = [...svg.matchAll(/<!--([\s\S]*?)-->/g)].map(m => m[1] ?? '');
  if (comments.some(c => c.includes('--'))) problems.push('a comment contains "--"');
  const open: string[] = [];
  const tags = svg.replace(/<!--[\s\S]*?-->/g, '').replace(/<style>[\s\S]*?<\/style>/, '<style/>');
  // A self-closing tag with no attributes (<g/>) does not match at all, which is right: it opens nothing.
  for (const [, closing, name = '', rest = ''] of tags.matchAll(/<(\/?)([\w:-]+)(\s[^>]*)?>/g)) {
    if (rest.endsWith('/')) continue;
    if (!closing) open.push(name);
    else if (open.pop() !== name) return [...problems, `</${name}> does not close the element that is open`];
  }
  if (open.length) problems.push(`<${open.at(-1)}> is never closed`);
  return problems;
}

/** Problems with one master: broken XML, missing palettes, failing colour pairs, motion without an off switch, stale variants. */
export function checkMaster(path: string, master: string, read: (path: string) => string | null): string[] {
  const problems: string[] = wellFormedProblems(master).map(p => `${path}: ${p}`);
  const pairs = declaredPairs(master);
  if (!pairs.length) problems.push(`${path}: declares no CONTRAST pairs`);
  if (MOTION.test(master) && !REDUCED_MOTION.test(master)) problems.push(`${path}: animates without a prefers-reduced-motion: reduce rule`);
  for (const theme of ['light', 'dark'] as const) {
    let expected: string;
    try {
      expected = variant(master, theme, path);
      if (pairs.length) problems.push(...checkPairs(pairs, colourVariables(palette(master, theme))).map(p => `${path} (${theme}): ${p}`));
    } catch (error) {
      problems.push(`${path}: ${(error as Error).message}`);
      continue;
    }
    const out = variantPath(path, theme);
    if (read(out) !== expected) problems.push(`${out} is missing or out of date: run npm run render`);
    const copy = siteCopy(path, theme);
    if (copy && read(copy) !== expected) problems.push(`${copy} is missing or out of date: run npm run render`);
  }
  return problems;
}

if (isMain(import.meta.url)) {
  const check = process.argv.includes('--check');
  const read = (rel: string): string | null => {
    try { return readFileSync(join(ROOT, rel), 'utf8').replaceAll('\r\n', '\n'); } catch { return null; }
  };
  const problems: string[] = [];
  for (const path of MASTERS) {
    const master = read(path);
    if (master === null) { problems.push(`${path}: master missing`); continue; }
    if (!check) {
      for (const theme of ['light', 'dark'] as const) {
        writeFileSync(join(ROOT, variantPath(path, theme)), variant(master, theme, path));
        const copy = siteCopy(path, theme);
        if (copy) {
          mkdirSync(dirname(join(ROOT, copy)), {recursive: true});
          writeFileSync(join(ROOT, copy), variant(master, theme, path));
        }
      }
    }
    problems.push(...checkMaster(path, master, read));
  }
  report(problems, `${MASTERS.length} SVG masters: variants ${check ? 'current' : 'written'}, colour pairs pass in both themes.`);
}
