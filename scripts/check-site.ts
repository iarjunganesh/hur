/**
 * Fail closed if the deployable site could leak personal data or secrets, or drift from its
 * security headers.
 *
 *   node scripts/check-site.ts
 *
 * The scan covers public assets and application source. The build separately validates the
 * inline scripts emitted by Next.js before packaging the export. The checks:
 *
 * 1. No personal-data or secret shapes: e-mail addresses, Swedish personal identity numbers
 *    (personnummer) and phone numbers, private keys and common API-token formats.
 * 2. Outside hosts are allowlisted: the site may reference only the hosts in ALLOWED_HOSTS.
 * 3. The roster stays fictional: every employee has only the allowed fields and a unique name
 *    made of a listed first name and surname (ADR-006, scripts/lib/names.ts) that an estimated
 *    MINIMUM_SHARED_ON_SITE people in Sweden share, and the seed says `"synthetic": true`. A real
 *    name made of listed parts would pass: this narrows, not proves.
 * 4. Markup is compatible with the Content-Security-Policy: no inline scripts, event-handler
 *    attributes or style attributes. The theme script in the root layout is the one exception.
 * 5. The base policy carries the required headers and allows only allowlisted hosts and no
 *    'unsafe-inline' or 'unsafe-eval'.
 *
 * Pattern scanning reduces risk; it does not prove the absence of personal data.
 */
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT, isMain, report, repositoryFiles} from './lib/repo.ts';
import {baseHeaders, CSP} from './lib/static-export.ts';
import {MINIMUM_SHARED_ON_SITE, loadNames, nameChecker, sharedBy} from './lib/names.ts';

export const TEXT_SUFFIXES = ['.css', '.html', '.js', '.json', '.md', '.svg', '.ts', '.tsx', '.txt', '.webmanifest', '.xml'];
export const SITE_ROOTS = ['public/', 'src/app/', 'src/web/'];
// github.com is a link only: the footer offers the source, as the AGPL asks of a network service.
export const ALLOWED_HOSTS = new Set(['cdn.jsdelivr.net', 'github.com', 'huggingface.co', 'hur.arjunganesh.dev']);
// XML namespace identifiers are names, not requests, and are defined with http: SonarQube's S5332
// (insecure protocol) is a false positive here.
const NAMESPACE_URLS = new Set(['http://www.w3.org/2000/svg', 'http://www.sitemaps.org/schemas/sitemap/0.9']); // NOSONAR

export const FORBIDDEN: Record<string, RegExp> = {
  // The lookbehind starts a match only where a run of address characters starts, so a long run
  // without an @ is read once, not once from every position in it.
  'an e-mail address': /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/,
  'a Swedish personal identity number': /\b(?:19|20)?\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[-+]?\d{4}\b/,
  'a phone number': /(?:\+46|\b0046)[\s-]?\d|\b07[02369][\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b/,
  'a private key': /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/,
  'a Hugging Face token': /\bhf_[A-Za-z0-9]{30,}\b/,
  'an NVIDIA API key': /\bnvapi-[A-Za-z0-9_-]{20,}/,
  'an API secret key': /\bsk-[A-Za-z0-9_-]{20,}/,
  'an AWS access key': /\bAKIA[0-9A-Z]{16}\b/,
  'a Google API key': /\bAIza[0-9A-Za-z_-]{35}\b/,
  'a JSON Web Token': /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
};

const CSP_UNSAFE = /'unsafe-(?:inline|eval|hashes)'/;
export const REQUIRED_HEADERS = ['Content-Security-Policy', 'Cross-Origin-Opener-Policy', 'Permissions-Policy', 'Referrer-Policy', 'Strict-Transport-Security', 'X-Content-Type-Options', 'X-Frame-Options'];
const EMPLOYEE_FIELDS = ['id', 'name', 'team', 'status', 'type'];

/** The part of the static seed the name check reads. */
export interface SeedShape {
  synthetic?: unknown;
  employees?: Array<Record<string, unknown>>;
}
/**
 * The one inline script the site has: the theme script in the root layout, which runs before first
 * paint. Only this exact line in that file is exempt from the two script checks; the build then
 * allows the script's bytes and hashes them into the policy (scripts/lib/static-export.ts).
 */
const THEME_SCRIPT_FILE = 'src/app/layout.tsx';
const THEME_SCRIPT_LINE = '<script dangerouslySetInnerHTML={{__html: THEME_INIT_SCRIPT}} />';

export function scanText(path: string, text: string): string[] {
  const problems: string[] = [];
  text.split('\n').forEach((line, i) => {
    for (const [label, pattern] of Object.entries(FORBIDDEN)) if (pattern.test(line)) problems.push(`${path}:${i + 1}: looks like ${label}`);
    for (const [url] of line.matchAll(/https?:\/\/[^\s"'<>)`]+/g)) {
      if (NAMESPACE_URLS.has(url)) continue;
      const {protocol, hostname} = new URL(url);
      if (protocol !== 'https:') problems.push(`${path}:${i + 1}: insecure URL ${url}`);
      else if (!ALLOWED_HOSTS.has(hostname)) problems.push(`${path}:${i + 1}: host ${hostname} is not in the allowlist`);
    }
    if (/\.(?:html|js|tsx?)$/.test(path)) {
      if (/\bstyle\s*=\s*["']/.test(line)) problems.push(`${path}:${i + 1}: inline style attribute (blocked by the CSP)`);
      const eventHandler = path.endsWith('.tsx') ? /<[a-z][^>]*\son[a-z]+\s*=\s*["']/i : /<[a-z][^>]*\son[a-z]+\s*=/i;
      if (eventHandler.test(line)) problems.push(`${path}:${i + 1}: inline event handler (blocked by the CSP)`);
      if (path === THEME_SCRIPT_FILE && line.trim() === THEME_SCRIPT_LINE) return;
      if (/<script(?![^>]*\ssrc=)[^>]*>/i.test(line)) problems.push(`${path}:${i + 1}: inline script (blocked by the CSP)`);
      if (path.endsWith('.tsx') && /\bdangerouslySetInnerHTML\s*=/.test(line)) problems.push(`${path}:${i + 1}: raw HTML in a React view`);
    }
  });
  return problems;
}

/**
 * `listed` says whether a name is a listed first name and surname; `shared` estimates how many
 * people in Sweden carry it (sharedBy in scripts/lib/names.ts).
 */
export function checkSeed(seed: SeedShape, listed: (name: string) => boolean, shared: (name: string) => number): string[] {
  const problems: string[] = [];
  if (seed.synthetic !== true) problems.push('public/data/seed.json must declare "synthetic": true');
  const names = new Set<string>();
  for (const e of seed.employees ?? []) {
    const extra = Object.keys(e).filter(k => !EMPLOYEE_FIELDS.includes(k));
    const id = String(e.id ?? '');
    const name = String(e.name ?? '');
    if (extra.length) problems.push(`seed employee ${id}: fields not allowed: ${extra.join(', ')}`);
    if (!listed(name)) problems.push(`seed employee ${id}: name "${name}" is not a listed first name and surname (ADR-006)`);
    else if (shared(name) < MINIMUM_SHARED_ON_SITE) problems.push(`seed employee ${id}: name "${name}" is shared by an estimated ${shared(name).toFixed(1)} people, fewer than ${MINIMUM_SHARED_ON_SITE}`);
    if (names.has(name)) problems.push(`seed employee ${id}: name "${name}" is used twice`);
    names.add(name);
    if (!/^E\d{2}$/.test(id)) problems.push(`seed employee id ${id} must look like E01`);
  }
  return problems;
}

export function checkHeaders(headers: Readonly<Record<string, string>>): string[] {
  const problems: string[] = [];
  for (const key of REQUIRED_HEADERS) if (!headers[key]) problems.push(`static headers: ${key} missing`);
  const csp = headers[CSP] ?? '';
  if (CSP_UNSAFE.test(csp)) problems.push('static headers: the CSP must not allow unsafe-inline, unsafe-eval or unsafe-hashes');
  for (const source of csp.match(/https:\/\/[^\s;]+/g) ?? []) {
    const host = new URL(source.replace('*.', 'wildcard.')).hostname.replace(/^wildcard\./, '');
    const allowed = [...ALLOWED_HOSTS].some(h => host === h || host.endsWith('.' + h)) || host === 'hf.co';
    if (!allowed) problems.push(`static headers: CSP source ${source} is not an allowlisted host`);
  }
  return problems;
}

if (isMain(import.meta.url)) {
  const files = repositoryFiles().filter(f => SITE_ROOTS.some(r => f.startsWith(r)) && TEXT_SUFFIXES.some(s => f.endsWith(s)));
  const problems = files.flatMap(f => scanText(f, readFileSync(join(ROOT, f), 'utf8')));
  const names = loadNames();
  problems.push(...checkSeed(JSON.parse(readFileSync(join(ROOT, 'public/data/seed.json'), 'utf8')) as SeedShape, nameChecker(names), sharedBy(names)));
  problems.push(...checkHeaders(baseHeaders));
  report(problems, `Site checks passed (${files.length} source and public text files).`);
}
