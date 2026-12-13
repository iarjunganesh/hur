/**
 * Move every pinned version to the latest stable release, and write a review report.
 *
 *   node scripts/refresh-deps.ts                  report only: docs/engineering/dependency-refresh.md
 *   node scripts/refresh-deps.ts --write vX.Y.Z   apply the updates too (release.yml runs this)
 *
 * What it moves, each to its latest stable release, majors included:
 *
 * - the exact dependencies in package.json (`@types/node` within the Node.js major);
 * - Node.js itself: the latest LTS major, in `engines`, the CI matrix, every workflow's
 *   `node-version` and the README;
 * - Transformers.js, which the browser imports from the CDN at an exact version (src/web/lib/ai.ts);
 * - the markdownlint-cli2 version `npm run lint:md` runs;
 * - every GitHub Action, pinned to the commit SHA of its latest release;
 * - the README badges that name those versions.
 *
 * The embedding model's revision is reported, never moved: a new revision changes behaviour and
 * needs measuring first (HUR-002). Upstream data that cannot be read is reported as unavailable.
 * After `--write`, release.yml runs `npm install`, every gate, and opens a pull request for review;
 * nothing merges without the maintainer.
 */
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT, errorMessage, isMain} from './lib/repo.ts';

export interface Update {
  name: string;
  from: string;
  to: string;
  where: string;
}

export interface ActionPin {
  repo: string;
  sha: string;
  tag: string;
}

const STABLE = /^\d+\.\d+\.\d+$/;
const compare = (a: string, b: string): number => {
  const [x, y] = [a, b].map(v => v.replace(/^v/, '').split('.').map(Number));
  for (let i = 0; i < 3; i++) if ((x?.[i] ?? 0) !== (y?.[i] ?? 0)) return (x?.[i] ?? 0) - (y?.[i] ?? 0);
  return 0;
};

/** The highest stable version, optionally within one major. */
export function latestStable(versions: readonly string[], major?: number): string | undefined {
  return versions
    .filter(v => STABLE.test(v) && (major === undefined || Number(v.split('.')[0]) === major))
    .sort(compare)
    .at(-1);
}

export const isMajor = (from: string, to: string): boolean => from.replace(/^v/, '').split('.')[0] !== to.replace(/^v/, '').split('.')[0];

/** The major of the newest LTS release in nodejs.org/dist/index.json (newest first). */
export function latestLtsMajor(index: ReadonlyArray<{version: string; lts: string | false}>): number | undefined {
  const lts = index.find(release => release.lts !== false);
  return lts ? Number(lts.version.replace(/^v/, '').split('.')[0]) : undefined;
}

/** `uses: owner/repo@<40-hex sha> # vX.Y.Z` lines, one per distinct repository. */
export function actionPins(workflow: string): ActionPin[] {
  const pins = new Map<string, ActionPin>();
  for (const [, repo = '', sha = '', tag = ''] of workflow.matchAll(/uses:\s*([\w.-]+\/[\w.-]+)@([0-9a-f]{40})\s*#\s*(v[\w.-]+)/g)) pins.set(repo, {repo, sha, tag});
  return [...pins.values()];
}

export function replaceActionPin(workflow: string, pin: ActionPin, sha: string, tag: string): string {
  return workflow.split(`${pin.repo}@${pin.sha} # ${pin.tag}`).join(`${pin.repo}@${sha} # ${tag}`);
}

/** The Transformers.js version the browser imports from the CDN. */
export const cdnVersion = (source: string): string | undefined => /@huggingface\/transformers@(\d+\.\d+\.\d+)/.exec(source)?.[1];

/** Moves the Node.js major everywhere it is pinned: engines, CI matrix, workflows and README. */
export function moveNodeMajor(text: string, from: number, to: number, kind: 'package' | 'ci' | 'workflow' | 'readme'): string {
  switch (kind) {
    case 'package': return text.replace(`"node": ">=${from}"`, `"node": ">=${to}"`);
    case 'ci': return text.replace(`node: ['${from}']`, `node: ['${to}']`).split(`node-version: '${from}'`).join(`node-version: '${to}'`);
    case 'workflow': return text.split(`node-version: '${from}'`).join(`node-version: '${to}'`);
    case 'readme': return text.split(`Node.js ${from}+`).join(`Node.js ${to}+`).split(`Node.js-${from}_LTS`).join(`Node.js-${to}_LTS`);
  }
}

export function renderReport(tag: string | undefined, date: string, updates: readonly Update[], unchanged: readonly string[], notes: readonly string[]): string {
  const rows = updates.map(u => `| ${u.name} | ${u.from} | ${u.to} | ${isMajor(u.from, u.to) ? '**major**' : 'minor or patch'} | ${u.where} |`);
  const intro = tag
    ? [`Refresh after \`${tag}\`, ${date}. Every pin moved to its latest stable release; majors are`,
       'marked for review. The pull request that carries this report ran every gate, and the',
       'maintainer merges it or not. Nothing merges automatically.']
    : [`A manual check, ${date}, which changed nothing else. The updates below are what the refresh`,
       'after the next release would make. [Release guide](releasing.md).'];
  return [
    '# Dependency refresh', '',
    ...intro, '',
    '## Updates', '',
    ...(rows.length ? ['| What | From | To | Kind | Where |', '| --- | --- | --- | --- | --- |', ...rows] : ['Everything was already at its latest stable release.']),
    '', '## Already current', '',
    ...(unchanged.length ? unchanged.map(u => `- ${u}`) : ['- Nothing.']),
    '', '## Notes', '',
    ...(notes.length ? notes.map(n => `- ${n}`) : ['- None.']),
    '',
  ].join('\n');
}

async function json<T>(url: string): Promise<T> {
  const headers: Record<string, string> = {accept: 'application/json', 'user-agent': 'hur-refresh-deps'};
  if (url.startsWith('https://api.github.com/') && process.env.GH_TOKEN) headers.authorization = `Bearer ${process.env.GH_TOKEN}`;
  const response = await fetch(url, {headers});
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return (await response.json()) as T;
}

const npmVersions = async (name: string): Promise<string[]> => Object.keys((await json<{versions: Record<string, unknown>}>(`https://registry.npmjs.org/${name}`)).versions);

async function releaseCommit(repo: string): Promise<{tag: string; sha: string}> {
  const {tag_name: tag} = await json<{tag_name: string}>(`https://api.github.com/repos/${repo}/releases/latest`);
  let object = (await json<{object: {type: string; sha: string}}>(`https://api.github.com/repos/${repo}/git/ref/tags/${tag}`)).object;
  // An annotated tag points at a tag object; the commit is one step further.
  if (object.type === 'tag') object = (await json<{object: {type: string; sha: string}}>(`https://api.github.com/repos/${repo}/git/tags/${object.sha}`)).object;
  return {tag, sha: object.sha};
}

if (isMain(import.meta.url)) {
  const write = process.argv.includes('--write');
  const tag = process.argv.slice(2).find(a => /^v\d/.test(a));
  const path = (rel: string): string => join(ROOT, rel);
  const read = (rel: string): string => readFileSync(path(rel), 'utf8');
  const files = new Map<string, string>();
  const get = (rel: string): string => files.get(rel) ?? read(rel);
  const set = (rel: string, text: string): void => { files.set(rel, text); };
  const updates: Update[] = [], unchanged: string[] = [], notes: string[] = [];
  const attempt = async (label: string, work: () => Promise<void>): Promise<void> => {
    try { await work(); } catch (error) { notes.push(`${label}: upstream unavailable (${errorMessage(error)}); left unchanged.`); }
  };

  const pkg = JSON.parse(get('package.json')) as {
    engines: {node: string};
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
    scripts: Record<string, string>;
  };
  let nodeMajor = Number(/\d+/.exec(pkg.engines.node)?.[0]);

  await attempt('Node.js', async () => {
    const lts = latestLtsMajor(await json('https://nodejs.org/dist/index.json'));
    if (!lts || lts <= nodeMajor) { unchanged.push(`Node.js ${nodeMajor} (latest LTS line)`); return; }
    updates.push({name: 'Node.js', from: String(nodeMajor), to: String(lts), where: 'engines, CI, workflows, README'});
    set('package.json', moveNodeMajor(get('package.json'), nodeMajor, lts, 'package'));
    set('.github/workflows/ci.yml', moveNodeMajor(get('.github/workflows/ci.yml'), nodeMajor, lts, 'ci'));
    set('README.md', moveNodeMajor(get('README.md'), nodeMajor, lts, 'readme'));
    for (const f of readdirSync(path('.github/workflows')).filter(f => f !== 'ci.yml')) set(`.github/workflows/${f}`, moveNodeMajor(get(`.github/workflows/${f}`), nodeMajor, lts, 'workflow'));
    notes.push(`Node.js moved to ${lts}: in this pull request, update the prose that names Node.js ${nodeMajor} as the minimum (AGENTS.md, CONTRIBUTING.md, the tsconfig.json comment). Dated records, the decision records and the changelog, stay as written.`);
    nodeMajor = lts;
  });

  // One source at a time, on purpose: later updates edit the same files as earlier ones, and the
  // Node.js major must be known before @types/node is chosen.
  const badgeLabels: Readonly<Record<string, string>> = {typescript: 'TypeScript', next: 'Next.js', react: 'React'};
  for (const [name, from] of Object.entries({...pkg.dependencies, ...pkg.devDependencies})) {
    await attempt(name, async () => {
      const to = latestStable(await npmVersions(name), name === '@types/node' ? nodeMajor : undefined);
      if (!to || compare(to, from) <= 0) { unchanged.push(`${name} ${from}`); return; }
      updates.push({name, from, to, where: 'package.json (exact)'});
      set('package.json', get('package.json').replace(`"${name}": "${from}"`, `"${name}": "${to}"`));
      const badge = badgeLabels[name];
      if (badge) set('README.md', get('README.md').split(`${badge}-${from}-`).join(`${badge}-${to}-`));
    });
  }

  await attempt('Transformers.js', async () => {
    const from = cdnVersion(get('src/web/lib/ai.ts'));
    const to = latestStable(await npmVersions('@huggingface/transformers'));
    if (!from || !to || compare(to, from) <= 0) { unchanged.push(`Transformers.js ${from ?? 'unknown'}`); return; }
    updates.push({name: 'Transformers.js (CDN)', from, to, where: 'src/web/lib/ai.ts, README badge'});
    set('src/web/lib/ai.ts', get('src/web/lib/ai.ts').replace(`@huggingface/transformers@${from}`, `@huggingface/transformers@${to}`));
    set('README.md', get('README.md').split(`Transformers.js-${from}-`).join(`Transformers.js-${to}-`));
    notes.push('Transformers.js moved: check the opt-in model in a browser under the CSP before merging (HUR-002).');
  });

  await attempt('markdownlint-cli2', async () => {
    const from = /markdownlint-cli2@(\d+\.\d+\.\d+)/.exec(pkg.scripts['lint:md'] ?? '')?.[1];
    const to = latestStable(await npmVersions('markdownlint-cli2'));
    if (!from || !to || compare(to, from) <= 0) { unchanged.push(`markdownlint-cli2 ${from ?? 'unknown'}`); return; }
    updates.push({name: 'markdownlint-cli2', from, to, where: 'package.json lint:md'});
    set('package.json', get('package.json').replace(`markdownlint-cli2@${from}`, `markdownlint-cli2@${to}`));
  });

  const workflows = readdirSync(path('.github/workflows')).map(f => `.github/workflows/${f}`);
  const pins = new Map(workflows.flatMap(f => actionPins(get(f))).map(p => [p.repo, p]));
  // One at a time, so the report lists the actions in a stable order and the API sees a few calls.
  for (const pin of pins.values()) {
    await attempt(pin.repo, async () => {
      const latest = await releaseCommit(pin.repo);
      if (latest.sha === pin.sha) { unchanged.push(`${pin.repo} ${pin.tag}`); return; }
      updates.push({name: pin.repo, from: pin.tag, to: latest.tag, where: 'workflows (commit SHA)'});
      for (const f of workflows) set(f, replaceActionPin(get(f), pin, latest.sha, latest.tag));
    });
  }

  await attempt('Embedding model', async () => {
    const {sha} = await json<{sha: string}>('https://huggingface.co/api/models/Xenova/multilingual-e5-small');
    const pinned = /REVISION = '([0-9a-f]{40})'/.exec(get('src/web/lib/ai.ts'))?.[1];
    notes.push(sha === pinned
      ? 'The embedding model revision is the latest.'
      : `The embedding model has a newer revision (${sha.slice(0, 7)}; pinned ${pinned?.slice(0, 7)}). Not moved: measure it first (HUR-002).`);
  });

  const report = renderReport(tag, new Date().toLocaleDateString('sv-SE'), updates, unchanged, notes);
  writeFileSync(path('docs/engineering/dependency-refresh.md'), report);
  if (write) for (const [rel, text] of files) writeFileSync(path(rel), text);
  console.log(`${updates.length} update(s)${write ? ' applied' : ' found (report only)'}. Report: docs/engineering/dependency-refresh.md`);
}
