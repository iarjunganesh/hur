import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {contrastRatio, declaredPairs, checkPairs, colourVariables, themePalettes} from '../scripts/check-contrast.ts';
import {FORBIDDEN, scanText, checkSeed, checkHeaders} from '../scripts/check-site.ts';
import {MINIMUM_SHARED_ON_SITE} from '../scripts/lib/names.ts';
import {checkLinks, checkUnfinished, checkClaims, checkRepoMap, checkDocsIndex, checkVersions, checkBadges, checkHandoff, checkNeverTracked} from '../scripts/check-docs.ts';
import {attributions} from '../scripts/check-attribution.ts';
import {extract} from '../scripts/release-notes.ts';
import {GENERATED} from '../scripts/lib/repo.ts';
import {MASTERS, checkMaster, palette, variant, variantPath, wellFormedProblems} from '../scripts/render-assets.ts';
import {actionPins, isMajor, latestLtsMajor, latestStable, moveNodeMajor, renderReport, replaceActionPin} from '../scripts/refresh-deps.ts';
import {resolvePath} from '../scripts/server.ts';
import {baseHeaders, CSP, documentPolicy, headersFor, outputConfig, scriptHashes} from '../scripts/lib/static-export.ts';
import {validateLocalDatabaseUrl} from '../src/server/local-database-url.ts';
import {POST} from '../src/app/api/workspace/route.ts';
import {THEME_INIT_SCRIPT} from '../src/web/lib/theme.ts';

test('database launcher rejects malformed and non-loopback URLs without exposing credentials', () => {
  for (const [url, message] of [
    ['postgres://testuser:testpassword@localhost:invalid/db', 'HUR_DATABASE_URL must be a valid local PostgreSQL connection URL.'],
    ['postgres://testuser:testpassword@example.com:5432/db', 'Database mode only accepts a loopback PostgreSQL connection'],
    ['postgres://testuser:testpassword@127.0.0.1/db?%68ost=example.com', 'Database mode only accepts a loopback PostgreSQL connection'],
  ] as const) {
    const result = spawnSync(process.execPath, ['scripts/database-server.ts'], {
      env: {...process.env, HUR_DATABASE_URL: url}, encoding: 'utf8',
    });
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(message));
    assert.ok(!result.stderr.includes('testuser') && !result.stderr.includes('testpassword'));
    assert.ok(!result.stdout.includes('testuser') && !result.stdout.includes('testpassword'));
  }
});

test('database host overrides are rejected at the launcher and API boundaries', async () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    assert.doesNotThrow(() => validateLocalDatabaseUrl(`postgresql://hur@${host}/hur?sslmode=disable`));
  }
  for (const query of ['host=example.com', '%68ost=example.com', 'host=&host=example.com', 'host=%2Ftmp']) {
    assert.throws(() => validateLocalDatabaseUrl(`postgresql://hur@127.0.0.1/hur?${query}`), /without a host override/);
  }
  const previousUrl = process.env.HUR_DATABASE_URL;
  const previousMode = process.env.HUR_DATABASE_MODE;
  try {
    process.env.HUR_DATABASE_URL = 'postgresql://hur@127.0.0.1/hur?host=example.com';
    process.env.HUR_DATABASE_MODE = '1';
    const response = await POST(new Request('http://localhost/api/workspace', {
      method: 'POST',
      headers: {host: 'localhost', origin: 'http://localhost', 'content-type': 'application/json'},
      body: JSON.stringify({type: 'load'}),
    }));
    assert.equal(response.status, 500);
    assert.equal(await response.text(), 'Local workspace request failed. Check the local server.');
  } finally {
    if (previousUrl === undefined) delete process.env.HUR_DATABASE_URL;
    else process.env.HUR_DATABASE_URL = previousUrl;
    if (previousMode === undefined) delete process.env.HUR_DATABASE_MODE;
    else process.env.HUR_DATABASE_MODE = previousMode;
  }
});

test('contrast ratio matches WCAG reference values', () => {
  assert.equal(contrastRatio('#000000', '#ffffff').toFixed(1), '21.0');
  assert.equal(contrastRatio('#ffffff', '#ffffff'), 1);
});
test('declared contrast pairs are parsed and checked', () => {
  const css = '/* CONTRAST:\n   text: --a on --b\n   ui: --c on --b\n*/ :root { --a: #777777; --b: #ffffff; --c: #949494; }';
  const pairs = declaredPairs(css);
  assert.deepEqual(pairs.map(p => p.kind), ['text', 'ui']);
  const problems = checkPairs(pairs, colourVariables(css));
  assert.equal(problems.length, 1);
  assert.match(problems[0] ?? '', /^text: --a/);
  assert.match(checkPairs([{kind: 'ui', fg: '--x', bg: '--b'}], {'--b': '#fff'})[0] ?? '', /unknown/);
  assert.deepEqual(checkPairs([], {}), ['public/styles.css declares no CONTRAST pairs']);
});

test('the dark palette is the light one with the dark rule laid over it', () => {
  const tokens = ':root { --ink: #111111; --bg: #ffffff; }';
  const styles = ':root { --line: #dddddd; }\n:root[data-theme="dark"] {\n  --ink: #eeeeee;\n  --bg: #101010;\n}\n.x { color: var(--ink); }';
  const {light, dark} = themePalettes(tokens, styles);
  assert.deepEqual(light, {'--ink': '#111111', '--bg': '#ffffff', '--line': '#dddddd'});
  assert.deepEqual(dark, {'--ink': '#eeeeee', '--bg': '#101010', '--line': '#dddddd'});
  assert.deepEqual(themePalettes(tokens, '').dark, themePalettes(tokens, '').light);
});

test('the e-mail, custom-property and contrast-pair patterns read a long run once', () => {
  // Each input once took seconds: the pattern re-read the run from every position in it.
  const long = 100_000;
  const started = performance.now();
  assert.equal(FORBIDDEN['an e-mail address']?.test('a'.repeat(long)), false);
  assert.deepEqual(colourVariables('-'.repeat(long)), {});
  assert.deepEqual(declaredPairs(`/* CONTRAST:${'\n'.repeat(long)}*/`), []);
  assert.ok(performance.now() - started < 1000, 'a pattern backtracks over the long run');
  // And they still find what they found before.
  assert.equal(FORBIDDEN['an e-mail address']?.test('<a.b+tag@mail.example.se>'), true);
  assert.deepEqual(colourVariables('a--b: #ffffff; --c:#ABCDEF; color: var(--c)'), {'--c': '#abcdef'});
  assert.deepEqual(declaredPairs('/* CONTRAST:\r\n  text: --a on --b\r\n  note: --c on --d\r\n*/'), [{kind: 'text', fg: '--a', bg: '--b'}]);
});

test('site scan finds personal data, secrets, outside hosts and CSP-breaking markup', () => {
  const found = (text: string): string[] => scanText('public/x.html', text).map(p => p.split(': ').slice(1).join(': '));
  assert.deepEqual(found('Contact anna.svensson@example.se'), ['looks like an e-mail address']);
  assert.deepEqual(found('Personnummer 19811218-9876'), ['looks like a Swedish personal identity number']);
  assert.deepEqual(found('Ring 070-123 45 67'), ['looks like a phone number']);
  assert.deepEqual(found('token hf_abcdefghijklmnopqrstuvwxyzABCDEF12'), ['looks like a Hugging Face token']);
  assert.deepEqual(found('<img src="https://tracker.example.com/p.gif">'), ['host tracker.example.com is not in the allowlist']);
  assert.deepEqual(found('<a href="http://hur.arjunganesh.dev">'), ['insecure URL http://hur.arjunganesh.dev']);
  assert.deepEqual(found('<div style="color:red" onclick="x()">'), ['inline style attribute (blocked by the CSP)', 'inline event handler (blocked by the CSP)']);
  assert.deepEqual(found('<script>alert(1)</script>'), ['inline script (blocked by the CSP)']);
  assert.deepEqual(found('<script type="module" src="./app.js"></script> https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2 http://www.w3.org/2000/svg'), []);
  assert.deepEqual(scanText('src/web/example.ts', "main.innerHTML = '<p style=\"x\">';").map(p => p.split(': ').slice(1).join(': ')), ['inline style attribute (blocked by the CSP)']);
  const theme = '      <script dangerouslySetInnerHTML={{__html: THEME_INIT_SCRIPT}} />';
  assert.deepEqual(scanText('src/app/layout.tsx', theme), []);
  assert.equal(scanText('src/web/views.tsx', theme).length, 2);
  assert.equal(scanText('src/app/layout.tsx', '<script dangerouslySetInnerHTML={{__html: other}} />').length, 2);
});
test('generated browser JavaScript is recognised and nothing else', () => {
  assert.ok(GENERATED.test('public/app.js') && GENERATED.test('public/lib') && GENERATED.test('public/lib/domain.js'));
  assert.ok(!GENERATED.test('public/assets/brand/tokens.css') && !GENERATED.test('src/web/application.tsx') && !GENERATED.test('public/data/seed.json'));
});
test('the roster rule allows only listed, widely shared, unique names and the allowed fields', () => {
  const listed = (name: string): boolean => ['Anna Svensson', 'Anna Ek'].includes(name);
  const shared = (name: string): number => (name === 'Anna Svensson' ? 300 : 4.04);
  assert.deepEqual(checkSeed({synthetic: true, employees: [{id: 'E01', name: 'Anna Svensson', team: 'X', status: 'Active', type: 'Permanent'}]}, listed, shared), []);
  const problems = checkSeed({employees: [{id: '42', name: 'Demo Person A', team: 'X', email: 'a'}, {id: 'E02', name: 'Anna Svensson'}, {id: 'E03', name: 'Anna Svensson'}, {id: 'E04', name: 'Anna Ek'}]}, listed, shared);
  assert.deepEqual(problems, [
    'public/data/seed.json must declare "synthetic": true',
    'seed employee 42: fields not allowed: email',
    'seed employee 42: name "Demo Person A" is not a listed first name and surname (ADR-006)',
    'seed employee id 42 must look like E01',
    'seed employee E03: name "Anna Svensson" is used twice',
    `seed employee E04: name "Anna Ek" is shared by an estimated 4.0 people, fewer than ${MINIMUM_SHARED_ON_SITE}`,
  ]);
});
test('the base policy carries every required header and a strict CSP', () => {
  assert.deepEqual(checkHeaders(baseHeaders), []);
  const weak = {[CSP]: "script-src 'self' 'unsafe-inline' https://evil.example"};
  const problems = checkHeaders(weak);
  assert.ok(problems.some(p => /unsafe-inline/.test(p)));
  assert.ok(problems.some(p => /evil\.example/.test(p)));
  assert.ok(problems.some(p => /X-Frame-Options/.test(p)));
});

test('docs checks: links, unfinished markers and claims', () => {
  assert.deepEqual(checkLinks('docs/a.md', '[ok](b.md) [web](https://x.y) [anchor](#top) [bad](missing.md#x)', p => p.endsWith('b.md')), ['docs/a.md:1: broken link to missing.md#x']);
  assert.deepEqual(checkLinks('docs/a.md', '<source srcset="b-dark.svg"><img src="gone.svg" alt="x"> <img src="https://x.y/i.png">', p => p.endsWith('b-dark.svg')), ['docs/a.md:1: broken link to gone.svg']);
  assert.equal(checkUnfinished('docs/a.md', 'Owner: TBD').length, 1);
  assert.equal(checkUnfinished('HANDOFF.md', 'TBD').length, 0);
  assert.equal(checkClaims('README.md', 'HuR is GDPR-compliant.').length, 1);
  assert.equal(checkClaims('README.md', 'The history is not tamper-proof.').length, 0);
  // Wrapped prose: the negation on the line before still counts, but not one from another sentence.
  assert.equal(checkClaims('README.md', 'Never describe the browser history as\ntamper-proof.').length, 0);
  assert.equal(checkClaims('README.md', 'This is not a claim. The history is\ntamper-proof.').length, 1);
  assert.equal(checkClaims('README.md', '- Not this item\n- It is production-ready.').length, 1);
});
test('docs checks: repository map, docs index, handoff and never-committed files', () => {
  const agents = '## Repository map\n\n| Path | What |\n| --- | --- |\n| `docs/` | x |\n| `gone/` | y |\n\nMore';
  assert.deepEqual(checkRepoMap(agents, ['docs/a.md', 'public/i.html', '.github/x', 'README.md']), ['AGENTS.md repository map is missing public/', 'AGENTS.md repository map lists gone/, which does not exist']);
  assert.deepEqual(checkRepoMap('# none', []), ['AGENTS.md has no "## Repository map" section']);
  assert.deepEqual(checkDocsIndex('[A](A.md) [Lifecycle](lifecycle/)', ['docs/README.md', 'docs/A.md', 'docs/lifecycle/x.md', 'docs/B.md']), ['docs/README.md does not link B.md']);
  assert.equal(checkHandoff('## Session prompt\n## Start-of-session check\n## Current state — x\n## Next step\n## Decisions already made\n## Open items\n## Session log').length, 0);
  assert.equal(checkHandoff('# empty').length, 7);
  assert.deepEqual(checkNeverTracked(['.env', '.env.example', '.local/notes.md', 'README.md', '.hur-session.lock']), ['.env must not be committed', '.local/notes.md must not be committed', '.hur-session.lock must not be committed']);
});
test('docs checks: versions agree across package, changelog, README and CI', () => {
  const good = {
    pkg: {version: '1.2.3', engines: {node: '>=26'}}, lock: {version: '1.2.3', packages: {'': {version: '1.2.3'}}},
    changelog: '## [Unreleased]\n\n## [1.2.3] - 2026-12-05\n', readme: 'Node.js 26+', ci: "node: ['26']",
  };
  assert.deepEqual(checkVersions(good), []);
  assert.deepEqual(checkVersions({...good, changelog: '## [Unreleased]\n\n- Initial work.\n'}), []);
  assert.deepEqual(checkVersions({...good, changelog: '## [Unreleased]\n\n## [1.2.2] - 2026-12-05\n'}),
    ['CHANGELOG.md has no dated section for 1.2.3']);
  const bad = checkVersions({...good, lock: {version: '1.0.0'}, changelog: '', readme: '', ci: ''});
  assert.equal(bad.length, 4);
  assert.deepEqual(checkVersions({...good, pkg: {version: '1.2.3', engines: {node: '>=26.1'}}, readme: 'Node.js 26.1+'}), []);
  assert.deepEqual(checkVersions({...good, pkg: {version: '1.2.3', engines: {node: '22'}}}), ['package.json engines.node must be ">=N" or ">=N.M"']);
});

test('README badges must show the pinned versions', () => {
  const readme = 'badge/TypeScript-7.0.2-3178C6 badge/Node.js-26_LTS-5FA04E';
  assert.deepEqual(checkBadges(readme, {TypeScript: '7.0.2', 'Node.js': '26_LTS'}), []);
  assert.equal(checkBadges(readme, {TypeScript: '7.1.0', 'Transformers.js': undefined}).length, 2);
});

test('attribution check finds assistant credits only', () => {
  const message = 'Fix the reset\n\nCo-authored-by: Claude <noreply@anthropic.com>\n🤖 Generated with [Claude Code](https://claude.com)\nCo-authored-by: A Person <a@b.c>\nTested with --agent claude';
  assert.equal(attributions(message).length, 2);
  assert.deepEqual(attributions('Plain commit about Copilot instructions'), []);
});

test('release notes come from exactly one changelog section matching the package version', () => {
  const changelog = '# Changelog\n\n## [Unreleased]\n\n## [0.2.0] - 2026-12-10\n\n### Added\n\n- A thing.\n\n## [0.1.1] - 2026-12-05\n\n- Old.\n';
  assert.equal(extract('v0.2.0', {version: '0.2.0'}, changelog), '### Added\n\n- A thing.\n');
  assert.throws(() => extract('0.2.0', {version: '0.2.0'}, changelog), /Expected vX/);
  assert.throws(() => extract('v0.2.1', {version: '0.2.0'}, changelog), /disagrees/);
  assert.throws(() => extract('v0.3.0', {version: '0.3.0'}, changelog), /one nonempty/);
  assert.throws(() => extract('v0.1.1', {version: '0.1.1'}, '## [Unreleased]\n\n- Initial work.\n'), /one nonempty/);
});

test('local server reads document-specific export headers and stays inside its root', () => {
  const home = documentPolicy('<script>(self.__next_f=self.__next_f||[]).push([0])</script>');
  const fallback = documentPolicy('<script>self.__next_f.push([1,"404"])</script>');
  const config = outputConfig(new Map([['index.html', home], ['404.html', fallback]]));
  const headers = headersFor('/index.html', config);
  assert.equal(headers[CSP], home);
  assert.equal(headersFor('/', config)[CSP], home);
  assert.equal(headersFor('/404.html', config)[CSP], fallback);
  assert.deepEqual(config.routes.at(-1), {src: '^/.*$', dest: '/404.html', status: 404, headers: {[CSP]: fallback}});
  assert.equal(headersFor('/data/seed.json', config)[CSP], baseHeaders[CSP]);
  assert.equal(headers['X-Frame-Options'], 'DENY');
  const base = fileURLToPath(new URL('../public/', import.meta.url));
  assert.ok(resolvePath('/index.html', base));
  assert.equal(resolvePath('/../package.json', base), null);
  assert.equal(resolvePath('/..%2F..%2Fpackage.json', base), null);
});

test('export hashes only the reviewed framework bootstrap scripts', () => {
  const bootstrap = '<script>(self.__next_f=self.__next_f||[]).push([0])</script>';
  assert.equal(scriptHashes(bootstrap + bootstrap).length, 1);
  assert.notDeepEqual(scriptHashes('<script>self.__next_f.push([1,"a"])</script>'), scriptHashes(bootstrap));
  assert.throws(() => scriptHashes('<script>self.__next_f.push([1,"x"]); console.log(0)</script>'), /unexpected inline script/i);
  assert.throws(() => scriptHashes('<script src="/other.js"></script>'), /unexpected script source/i);
  assert.throws(() => scriptHashes('<div style="width: 50%"></div>'), /inline style/i);
  assert.throws(() => scriptHashes('<template><button onclick="void 0">Check</button></template>'), /event handler/i);
});

test('export allows the theme script byte for byte and hashes it', () => {
  const theme = `<script>${THEME_INIT_SCRIPT}</script>`;
  const [hash] = scriptHashes(theme);
  assert.equal(hash, "'sha256-" + createHash('sha256').update(THEME_INIT_SCRIPT).digest('base64') + "'");
  assert.throws(() => scriptHashes(`<script>${THEME_INIT_SCRIPT};alert(1)</script>`), /unexpected inline script/i);
  assert.throws(() => scriptHashes(`<script type="module">${THEME_INIT_SCRIPT}</script>`), /unexpected inline script/i);
});

test('dependency refresh: versions, Node.js LTS, action pins and the report', () => {
  assert.equal(latestStable(['1.2.0', '1.10.0', '2.0.0-rc.1', '1.9.9']), '1.10.0');
  assert.equal(latestStable(['26.6.11', '27.0.1', '26.6.9'], 26), '26.6.11');
  assert.equal(latestStable([]), undefined);
  assert.ok(isMajor('4.3.2', '5.0.0') && !isMajor('v7.0.1', 'v7.2.0'));
  assert.equal(latestLtsMajor([{version: 'v27.1.0', lts: false}, {version: 'v26.4.0', lts: 'Krypton'}]), 26);
  assert.equal(latestLtsMajor([{version: 'v27.1.0', lts: false}]), undefined);
  const sha = (c: string): string => c.repeat(40);
  const workflow = `- uses: actions/checkout@${sha('a')} # v7.0.1\n- uses: actions/checkout@${sha('a')} # v7.0.1\n- uses: x/y@${sha('b')} # v1.0.0\n- uses: ./.github/workflows/ci.yml`;
  const pins = actionPins(workflow);
  assert.deepEqual(pins.map(p => p.repo), ['actions/checkout', 'x/y']);
  const moved = replaceActionPin(workflow, pins[0]!, sha('c'), 'v8.0.0');
  assert.equal(moved.split(`actions/checkout@${sha('c')} # v8.0.0`).length, 3);
  assert.ok(moved.includes(`x/y@${sha('b')} # v1.0.0`));
  assert.equal(moveNodeMajor('"node": ">=26"', 26, 28, 'package'), '"node": ">=28"');
  assert.equal(moveNodeMajor("node: ['26']\nnode-version: '26'", 26, 28, 'ci'), "node: ['28']\nnode-version: '28'");
  assert.equal(moveNodeMajor("node-version: '26'", 26, 28, 'workflow'), "node-version: '28'");
  assert.equal(moveNodeMajor('Node.js 26+ and Node.js-26_LTS-', 26, 28, 'readme'), 'Node.js 28+ and Node.js-28_LTS-');
  const report = renderReport('v0.2.0', '2026-12-06', [{name: 'typescript', from: '7.0.2', to: '8.0.0', where: 'package.json'}], ['x 1.0.0'], []);
  assert.ok(report.includes('Refresh after `v0.2.0`') && report.includes('| typescript | 7.0.2 | 8.0.0 | **major** | package.json |'));
  assert.ok(renderReport(undefined, '2026-12-06', [], [], ['n']).includes('A manual check') && renderReport(undefined, 'd', [], [], []).includes('already at its latest'));
});

test('SVG masters render one variant per theme, and stale or failing variants are reported', () => {
  const master = [
    '<svg><style>',
    '/* PALETTE:LIGHT */', 'svg { --bg:#FFFFFF; --ink:#10292E; }', '/* /PALETTE:LIGHT */',
    '/* PALETTE:DARK */', '@media (prefers-color-scheme: dark) {', 'svg { --bg:#10292E; --ink:#FFFFFF; }', '}', '/* /PALETTE:DARK */',
    '/* CONTRAST:', '   text: --ink on --bg', '*/', '</style></svg>',
  ].join('\n');
  assert.equal(palette(master, 'dark'), '--bg:#10292E; --ink:#FFFFFF;');
  const dark = variant(master, 'dark', 'm.svg');
  assert.ok(dark.includes('svg { --bg:#10292E; --ink:#FFFFFF; }'));
  assert.ok(!dark.includes('@media') && !dark.includes('--bg:#FFFFFF'));
  assert.equal(variantPath('docs/a/m.svg', 'light'), 'docs/a/m-light.svg');
  const current = (path: string): string => variant(master, path.endsWith('-dark.svg') ? 'dark' : 'light', 'm.svg');
  assert.deepEqual(checkMaster('m.svg', master, current), []);
  assert.deepEqual(checkMaster('m.svg', master, () => null), [
    'm-light.svg is missing or out of date: run npm run render',
    'm-dark.svg is missing or out of date: run npm run render',
  ]);
  const failing = master.replace('--ink:#FFFFFF', '--ink:#1A1A1A');
  assert.ok(checkMaster('m.svg', failing, current).some(p => p.startsWith('m.svg (dark): text: --ink')));
  assert.ok(checkMaster('m.svg', '<svg/>', () => null).some(p => p.includes('no PALETTE:LIGHT block')));
  assert.ok(checkMaster('m.svg', '<svg/>', () => null).includes('m.svg: declares no CONTRAST pairs'));
  // Motion needs an off switch for readers who ask for reduced motion.
  const moving = master.replace('</style>', '@keyframes march { to { stroke-dashoffset: -28; } }\n</style><circle><animateMotion dur="4s"/></circle>');
  assert.ok(checkMaster('m.svg', moving, () => null).includes('m.svg: animates without a prefers-reduced-motion: reduce rule'));
  const stoppable = moving.replace('</style>', '@media (prefers-reduced-motion: reduce) { .motion { display: none; } }\n</style>');
  assert.ok(!checkMaster('m.svg', stoppable, () => null).some(p => p.includes('reduced-motion')));
  // XML that a browser would refuse to draw.
  assert.deepEqual(wellFormedProblems('<svg><style>/* a */</style><g><circle r="5"/></g><!-- ok --></svg>'), []);
  assert.deepEqual(wellFormedProblems('<svg><style>/* the <g> layer */</style></svg>'), ['markup inside <style>; write it differently in the CSS comment']);
  assert.deepEqual(wellFormedProblems('<svg><!-- 0.1--0.2 --></svg>'), ['a comment contains "--"']);
  assert.deepEqual(wellFormedProblems('<svg><g><rect></g></svg>'), ['</g> does not close the element that is open']);
  assert.deepEqual(wellFormedProblems('<svg><g>'), ['<g> is never closed']);
  assert.ok(MASTERS.every(m => m.endsWith('.svg') && !/-(?:light|dark)\.svg$/.test(m)));
});
