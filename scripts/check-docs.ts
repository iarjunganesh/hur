/**
 * Check that the documentation agrees with the repository.
 *
 *   node scripts/check-docs.ts
 *
 * Each check guards against a kind of drift: links left pointing at moved files, unfinished
 * markers in public documents, claims the project must never make, a repository map that no
 * longer matches the tree, a docs index that misses a document, versions and README badges that
 * disagree with the pins, a handoff without its required sections, and private or local files
 * tracked by accident.
 * Exits non-zero and prints every problem found.
 */
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join, normalize} from 'node:path';
import {ROOT, hasGit, indexedFiles, isMain, report, repositoryFiles} from './lib/repo.ts';
import {cdnVersion} from './refresh-deps.ts';

// Public documents that must not ship with unfinished markers.
const PUBLIC_DOCS = ['README.md', 'CHANGELOG.md', 'SECURITY.md', 'CONTRIBUTING.md', 'docs/'];
const UNFINISHED = /\b(?:TBD|FIXME|XXX)\b|lorem ipsum|\[to fill\]/i;

// Claims HuR must never make about itself. A line passes when it negates the claim.
const FORBIDDEN_CLAIMS = /\b(?:tamper[- ]proof|gdpr[- ]compliant|legally compliant|production[- ]ready|bias[- ]free|guaranteed compliance|audit[- ]grade)\b/i;
const NEGATION = /\b(?:not|no|never|without|nor|isn't|aren't|doesn't|don't|cannot|inte|ingen|aldrig)\b/i;

// Local or private files that must never be committed.
const NEVER_TRACKED = [/^\.env(?:\..*)?$/, /^\.local\//, /^\.tmp\//, /^\.hur-session\.lock$/, /^\.claude\/settings\.local\.json$/];
const ENV_EXAMPLE = '.env.example';

const HANDOFF_SECTIONS = ['## Session prompt', '## Start-of-session check', '## Current state', '## Next step', '## Decisions already made', '## Open items', '## Session log'];
const LINK = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
// The images of a <picture> element: <img src="..."> and <source srcset="..."> (one URL each).
const HTML_REF = /\b(?:src|srcset)="([^"\s]+)"/g;
const MAP_ROW = /^\| `([^`/]+)\/` \|/gm;

const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');
const byCodePoint = (a: string, b: string): number => (a < b ? -1 : Number(a > b));

export function checkLinks(rel: string, text: string, exists = (p: string): boolean => existsSync(p)): string[] {
  const problems: string[] = [];
  text.split('\n').forEach((line, i) => {
    for (const [, target = ''] of [...line.matchAll(LINK), ...line.matchAll(HTML_REF)]) {
      if (/^(?:[a-z]+:|#|<)/i.test(target)) continue;
      const file = decodeURIComponent(target.split('#')[0] ?? '');
      if (file && !exists(normalize(join(ROOT, dirname(rel), file)))) problems.push(`${rel}:${i + 1}: broken link to ${target}`);
    }
  });
  return problems;
}

export function checkUnfinished(rel: string, text: string): string[] {
  if (!PUBLIC_DOCS.some(p => rel === p || (p.endsWith('/') && rel.startsWith(p)))) return [];
  if (rel === 'docs/sessions/TEMPLATE.md') return [];
  return text.split('\n').flatMap((line, i) => (UNFINISHED.test(line) ? [`${rel}:${i + 1}: unfinished marker: ${line.trim().slice(0, 80)}`] : []));
}

// A line that starts a new block: a list item, a heading, a table row or a quote.
const BLOCK_START = /^\s*(?:[-*+>|#]|\d+\.)/;

/**
 * The sentence that holds the claim at `lines[i]`, followed back across wrapped lines: prose is
 * wrapped, so the negation can sit on the line before. It stops at a blank line, a new block or
 * the end of a sentence.
 */
function claimSentence(lines: readonly string[], i: number, at: number): string {
  let start = i;
  while (start > 0 && !BLOCK_START.test(lines[start] ?? '') && (lines[start - 1] ?? '').trim() && !/[.!?]\s*$/.test(lines[start - 1] ?? '')) start--;
  const before = [...lines.slice(start, i), (lines[i] ?? '').slice(0, at)].join(' ');
  const after = (lines[i] ?? '').slice(at);
  const from = Math.max(...[...before.matchAll(/[.!?]\s/g)].map(m => m.index + 1), 0);
  const to = /[.!?](?:\s|$)/.exec(after)?.index ?? after.length;
  return before.slice(from) + after.slice(0, to);
}

export function checkClaims(rel: string, text: string): string[] {
  const lines = text.split('\n');
  return lines.flatMap((line, i) => {
    const claim = FORBIDDEN_CLAIMS.exec(line);
    return claim && !NEGATION.test(claimSentence(lines, i, claim.index)) ? [`${rel}:${i + 1}: unsupported claim: ${line.trim().slice(0, 80)}`] : [];
  });
}

/** AGENTS.md's repository map lists exactly the top-level directories (dot-folders excepted). */
export function checkRepoMap(agents: string, files: readonly string[]): string[] {
  const section = agents.split('## Repository map')[1];
  if (!section) return ['AGENTS.md has no "## Repository map" section'];
  const table = section.trimStart().split('\n\n')[0] ?? '';
  const listed = new Set([...table.matchAll(MAP_ROW)].map(m => m[1] ?? ''));
  const actual = new Set(files.filter(f => f.includes('/') && !f.startsWith('.')).map(f => f.split('/')[0] ?? ''));
  return [
    ...[...actual].filter(d => !listed.has(d)).sort(byCodePoint).map(d => `AGENTS.md repository map is missing ${d}/`),
    ...[...listed].filter(d => !actual.has(d)).sort(byCodePoint).map(d => `AGENTS.md repository map lists ${d}/, which does not exist`),
  ];
}

/** docs/README.md links every document and folder directly under docs/. */
export function checkDocsIndex(index: string, files: readonly string[]): string[] {
  const entries = new Set(files.filter(f => f.startsWith('docs/')).map(f => f.slice(5).split('/')[0] ?? ''));
  entries.delete('README.md');
  return [...entries].sort(byCodePoint).filter(e => !index.includes(`(${e}`)).map(e => `docs/README.md does not link ${e}`);
}

/** The inputs of checkVersions: parsed package.json and package-lock.json, and four files' text. */
export interface VersionSources {
  pkg: {version?: string; engines?: {node?: string}};
  lock: {version?: string; packages?: Record<string, {version?: string}>};
  html: string;
  changelog: string;
  readme: string;
  ci: string;
}

export function checkVersions({pkg, lock, html, changelog, readme, ci}: VersionSources): string[] {
  const problems: string[] = [];
  const v = pkg.version ?? '';
  if (lock.version !== v || lock.packages?.['']?.version !== v) problems.push(`package-lock.json version differs from package.json ${v}`);
  const shown = /data-version>([^<]+)</.exec(html)?.[1];
  if (shown !== v) problems.push(`public/index.html shows version ${shown ?? 'none'}, package.json is ${v}`);
  if (!changelog.includes('## [Unreleased]')) problems.push('CHANGELOG.md has no "## [Unreleased]" section');
  const escaped = v.replaceAll('.', String.raw`\.`);
  if (!new RegExp(String.raw`^## \[${escaped}\] - \d{4}-\d{2}-\d{2}`, 'm').test(changelog)) problems.push(`CHANGELOG.md has no dated section for ${v}`);
  // The minimum may name a minor release (>=26.1): CI's matrix entry for that major line resolves to its latest release.
  const [, minimum, major] = /^>=((\d+)(?:\.\d+)?)$/.exec(pkg.engines?.node ?? '') ?? [];
  if (!minimum || !major) problems.push('package.json engines.node must be ">=N" or ">=N.M"');
  else {
    if (!readme.includes(`Node.js ${minimum}+`)) problems.push(`README.md does not say "Node.js ${minimum}+" (engines is >=${minimum})`);
    if (!new RegExp(String.raw`node:\s*\[[^\]]*'${major}'`).test(ci)) problems.push(`ci.yml does not test the minimum Node.js major version ${major}`);
  }
  return problems;
}

/** The README's toolchain badges (shields.io `badge/<name>-<version>-<colour>`) show the pinned versions. */
export function checkBadges(readme: string, pins: Readonly<Record<string, string | undefined>>): string[] {
  return Object.entries(pins).flatMap(([name, version]) =>
    (version && readme.includes(`badge/${name}-${version}-`) ? [] : [`README.md has no ${name} badge for the pinned version ${version ?? '(unknown)'}`]));
}

export function checkHandoff(handoff: string): string[] {
  return HANDOFF_SECTIONS.filter(s => !handoff.split('\n').some(line => line.startsWith(s))).map(s => `HANDOFF.md has no "${s}" section`);
}

export function checkNeverTracked(files: readonly string[]): string[] {
  return files.filter(f => f !== ENV_EXAMPLE && NEVER_TRACKED.some(p => p.test(f))).map(f => `${f} must not be committed`);
}

if (isMain(import.meta.url)) {
  const files = repositoryFiles();
  const markdown = files.filter(f => f.endsWith('.md'));
  const problems: string[] = [];
  for (const rel of markdown) {
    const text = read(rel);
    problems.push(...checkLinks(rel, text), ...checkUnfinished(rel, text), ...checkClaims(rel, text));
  }
  // The visible text of the site: its HTML and the browser TypeScript that renders the pages.
  for (const rel of files.filter(f => /^(?:public\/.*\.html|src\/web\/.*\.ts)$/.test(f))) problems.push(...checkClaims(rel, read(rel)));
  const pkg = JSON.parse(read('package.json')) as VersionSources['pkg'] & {devDependencies?: Record<string, string>};
  const readme = read('README.md');
  problems.push(
    ...checkRepoMap(read('AGENTS.md'), files),
    ...checkDocsIndex(read('docs/README.md'), files),
    ...checkVersions({
      pkg, lock: JSON.parse(read('package-lock.json')), html: read('public/index.html'),
      changelog: read('CHANGELOG.md'), readme, ci: read('.github/workflows/ci.yml'),
    }),
    // The refresh after each release moves these badges with the pins; this catches a hand edit that misses one.
    ...checkBadges(readme, {
      TypeScript: pkg.devDependencies?.typescript,
      'Node.js': `${/\d+/.exec(pkg.engines?.node ?? '')?.[0] ?? '?'}_LTS`,
      'Transformers.js': cdnVersion(read('src/web/lib/ai.ts')),
    }),
    ...checkHandoff(read('HANDOFF.md')),
  );
  // What is or could be committed, including tracked files deleted from the working tree.
  if (hasGit()) problems.push(...checkNeverTracked(indexedFiles()));
  else console.log('Not a Git work tree: the never-committed check runs once the repository exists.');
  report(problems, `Documentation checks passed (${markdown.length} Markdown files).`);
}
