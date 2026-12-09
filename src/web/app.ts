import {workflowStatus, transitionTask, metrics, lexicalSearch, restoreWorkflows, restoreAudit, AUDIT_LIMIT, EVIDENCE_MAX_LENGTH} from './lib/domain.ts';
import type {AuditEntry, Policy, Seed, Task, Workflow} from './lib/domain.ts';
import {semanticSearch, MODEL, REVISION} from './lib/ai.ts';
import {EVIDENCE_GATE, OFFBOARDING, SYSTEM} from './lib/diagrams.ts';
import type {Diagram} from './lib/diagrams.ts';

const main = document.querySelector<HTMLElement>('main')!;
const storageKey = 'hur-demo-v1';
const ESCAPES: Record<string, string> = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
const esc = (x: unknown): string => String(x ?? '').replace(/[&<>"']/g, c => ESCAPES[c] ?? c);

let seed: Seed;
try {
  const response = await fetch('./data/seed.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  seed = (await response.json()) as Seed;
} catch {
  main.innerHTML = '<div class="notice warn" role="alert">The synthetic demo data could not be loaded. Reload the page; if you run it locally, start it with <code>npm run dev</code>.</div>';
  throw new Error('Seed unavailable');
}

let state = structuredClone(seed);
let audit: AuditEntry[] = [];
let notice = '';
try {
  const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
  if (saved && typeof saved === 'object') {
    const {workflows: savedWorkflows, audit: savedAudit} = saved as {workflows?: unknown; audit?: unknown};
    const workflows = restoreWorkflows(savedWorkflows, seed.workflows);
    if (workflows) {
      state.workflows = workflows;
      audit = restoreAudit(savedAudit);
    } else {
      notice = 'Saved demo state in this browser was unreadable or out of date, so the synthetic workspace was restored.';
    }
  }
} catch {
  notice = 'Saved demo state in this browser could not be read, so the synthetic workspace was restored.';
}

function save(): boolean {
  try { localStorage.setItem(storageKey, JSON.stringify({workflows: state.workflows, audit})); return true; } catch { return false; }
}

const names = Object.fromEntries(seed.employees.map(e => [e.id, e.name]));
const heading = (label: string, title: string, description: string): string => `<div class="eyebrow">${label}</div><h1>${title}</h1><p class="muted">${description}</p>`;
const pill = (s: string): string => `<span class="pill ${esc(s)}">${esc(s)}</span>`;

function overview(): string {
  const m = metrics(state.employees, state.workflows);
  const cards = [['Headcount', m.total], ['Active', m.active], ['Joining / leaving', `${m.joining} / ${m.leaving}`], ['Verified workflows', `${m.complete} / ${state.workflows.length}`]]
    .map(([k, v]) => `<div class="card"><div class="muted">${k}</div><div class="metric">${v}</div></div>`).join('');
  const bars = Object.entries(m.teams)
    .map(([k, v]) => `<div class="bar-row"><span>${esc(k)}</span><div class="bar" aria-hidden="true"><span data-share="${m.total ? v / m.total : 0}"></span></div><b>${v}</b></div>`).join('');
  const cell = (value: unknown): string => '<td>' + esc(value) + '</td>';
  const rows = state.employees.map(e => '<tr>' + (['id', 'name', 'team', 'status', 'type'] as const).map(k => cell(e[k])).join('') + '</tr>').join('');
  return heading('Workforce intelligence', 'Your operations at a glance', 'A small fictional workforce: every person is invented, and a likeness to a real person is chance. The names are common in Sweden. All statistics are computed from the demo records.')
    + `<div class="grid">${cards}</div>`
    + `<div class="card"><h2>Headcount by team</h2>${bars}</div>`
    + `<div class="card"><h2>Employee roster</h2><div class="table-wrap"><table><thead><tr><th>ID</th><th>Name</th><th>Team</th><th>Status</th><th>Employment</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}

function taskRow(w: Workflow, t: Task): string {
  const data = (s: string): string => `data-w="${esc(w.id)}" data-t="${esc(t.id)}" data-s="${s}"`;
  let action = '';
  if (t.status === 'pending') action = `<button ${data('reported')}>Report done</button>`;
  else if (t.status === 'reported') action = `<button ${data('verified')}>Verify demo evidence</button>`;
  const reopen = t.status === 'pending' ? '' : `<button class="secondary" ${data('pending')}>Reopen</button>`;
  return `<div class="task"><div><h3>${esc(t.label)}</h3><span class="muted">${esc(t.owner)} · ${t.required ? 'Required' : 'Optional'}${t.evidence ? ' · evidence ' + esc(t.evidence) : ''}</span></div><div class="actions">${pill(t.status)}${action}${reopen}</div></div>`;
}

function lifecycle(): string {
  const workflows = state.workflows.map(w => `<section class="card"><div class="task head"><div><h2>${esc(w.kind)} · ${esc(names[w.employee] ?? w.employee)}</h2><span class="muted">${esc(w.id)} · employee ${esc(w.employee)}</span></div>${pill(workflowStatus(w))}</div>${w.tasks.map(t => taskRow(w, t)).join('')}</section>`).join('');
  const history = audit.slice(-20).reverse().map(a => `<tr><td>${esc(a.at)}</td><td>${esc(a.workflow + ' / ' + a.task)}</td><td>${esc(a.from + ' → ' + a.to)}</td></tr>`).join('') || '<tr><td colspan="3">No changes yet.</td></tr>';
  return heading('Process assurance', 'Employee lifecycle', 'Reporting completion is not the same as verifying it.')
    + '<div class="notice warn">Demo evidence is a manually supplied reference, not independently verified evidence. Real system connectors and authenticated reviewers are future work.</div>'
    + workflows
    + `<section class="card"><h2>How the evidence gate works</h2>${figure(EVIDENCE_GATE)}</section>`
    + `<section class="card"><h2>Local event history</h2><p class="muted">Browser-local and editable; not a tamper-proof audit trail. The latest ${AUDIT_LIMIT} changes are kept.</p><div class="table-wrap"><table><thead><tr><th>Time</th><th>Task</th><th>Transition</th></tr></thead><tbody>${history}</tbody></table></div><button id="reset" class="secondary">Reset synthetic workspace</button><p id="status" role="status"></p></section>`;
}

const DIAGRAMS: Record<string, Diagram> = Object.fromEntries([EVIDENCE_GATE, SYSTEM, OFFBOARDING].map(d => [d.id, d]));

// The buttons below the image are the accessible controls. The regions over the image are a pointer
// shortcut to the same buttons, so they are hidden from assistive technology and not focusable.
function figure(d: Diagram): string {
  const data = (i: number): string => `data-diagram="${esc(d.id)}" data-region="${i}"`;
  const regions = d.regions.map(([x, y, w, h], i) => `<span class="region" aria-hidden="true" ${data(i)} data-box="${x / d.width},${y / d.height},${w / d.width},${h / d.height}"></span>`).join('');
  const buttons = d.regions.map(([, , , , label], i) => `<button type="button" class="secondary" ${data(i)} aria-pressed="false" aria-controls="${esc(d.id)}-detail">${esc(label)}</button>`).join('');
  return `<figure class="diagram"><div class="diagram-stage"><img src="${esc(d.src)}" width="${d.width}" height="${d.height}" alt="${esc(d.alt)}">${regions}</div>`
    + `<div class="region-list" role="group" aria-label="Parts of the diagram">${buttons}</div>`
    + `<figcaption id="${esc(d.id)}-detail" class="diagram-detail" aria-live="polite">Select a part of the diagram, on the image or with the buttons, to read the rule behind it.</figcaption></figure>`;
}

function selectRegion(el: HTMLElement): void {
  const d = DIAGRAMS[el.dataset.diagram ?? ''];
  const index = Number(el.dataset.region);
  const region = d?.regions[index];
  const box = el.closest('figure');
  if (!d || !region || !box) return;
  box.querySelectorAll<HTMLElement>('[data-region]').forEach(x => {
    const selected = Number(x.dataset.region) === index;
    if (x.tagName === 'BUTTON') x.setAttribute('aria-pressed', String(selected)); else x.classList.toggle('selected', selected);
  });
  const detail = box.querySelector('figcaption');
  if (detail) detail.textContent = region[5];
}

const policyDetails = (p: Policy): string => `<details><summary>${esc(p.id)} · ${esc(p.title)}</summary><p>${esc(p.text)}</p></details>`;

function knowledge(): string {
  return heading('Knowledge retrieval', 'Ask the fictional policy library', 'Retrieve relevant passages in Swedish or English. No generated legal or HR advice.')
    + `<div class="card"><form id="search"><label for="query">Example policy question</label><input id="query" type="search" maxlength="250" required placeholder="Annual leave or semester" value="annual leave"><label for="mode">Search method</label><select id="mode"><option value="lexical">Keyword baseline — offline</option><option value="semantic">Hugging Face embeddings — opt in</option></select><p class="muted">Semantic mode downloads about 120 MB of model files from external hosts and runs them in this browser. It always returns its three nearest passages, even for an unrelated question. Use fictional queries only. Model: ${esc(MODEL)}, revision ${esc(REVISION.slice(0, 7))}.</p><button>Search policies</button></form><div id="results" role="status" aria-live="polite"></div></div>`
    + `<section class="card"><h2>Source library</h2>${state.policies.map(policyDetails).join('')}</section>`;
}

function ba(): string {
  return heading('Collaborative portfolio', 'Business analysis', 'A workspace for documenting real BA contributions. Samples are explicitly starter material, not claimed experience.')
    + '<div class="card"><h2>Case study: offboarding assurance</h2><p>Problem: a downstream system may report success without sufficient evidence that the underlying action occurred.</p><p>Proposed process: define mandatory controls, record reported completion, review evidence, then derive overall status.</p><div class="notice">Acceptance criterion: a required task reported as complete without evidence must not result in overall completion.</div><h3>Analyst deliverables to complete</h3><ul><li>Stakeholder map and discovery assumptions</li><li>As-is / to-be process maps</li><li>Requirements and acceptance criteria</li><li>KPI dictionary and UAT evidence</li><li>Personal contribution statement</li></ul><p class="muted">The repository contains editable templates in docs/ba. Replace these with analyst-reviewed work before claiming it on a CV.</p><a href="./portfolio/ba-case-study.md" download>Download the starter case study</a></div>'
    + `<section class="card"><h2>Offboarding: as-is hypothesis and to-be proposal</h2>${figure(OFFBOARDING)}</section>`;
}

function engineering(): string {
  return heading('Engineering portfolio', 'Project 0x4852', 'An inspectable TypeScript prototype with portable business rules. Visitors install nothing.')
    + '<div class="grid"><div class="card"><h2>Domain</h2><p>Pure functions for workflow state, saved-state validation, metrics and the retrieval baseline.</p></div><div class="card"><h2>Application</h2><p>Browser UI in strict TypeScript, compiled to static files, with synthetic JSON data and local storage.</p></div><div class="card"><h2>AI adapter</h2><p>Optional multilingual embeddings via Transformers.js. No API credentials.</p></div></div>'
    + '<div class="card"><h2>Engineering boundaries</h2><ul><li>No production authentication, server persistence or live HRIS integration.</li><li>Evidence is a simulated reference; no claim of independent verification.</li><li>Node tests cover every line and branch of the pure domain rules. Playwright and axe check the five views and offline demo flows. Model testing remains pending.</li><li>Next.js and React, Zod, XState and PostgreSQL with pgvector are planned, one pull request at a time; none of them is built yet.</li></ul></div>'
    + `<section class="card"><h2>How the site runs today</h2>${figure(SYSTEM)}</section>`;
}

const pages: Record<string, () => string> = {overview, lifecycle, knowledge, 'business-analysis': ba, engineering};

function render(): void {
  const route = location.hash.slice(1) || 'overview';
  main.innerHTML = (notice ? `<div class="notice warn" role="status">${esc(notice)}</div>` : '') + (pages[route] ?? overview)();
  // Widths are set through the CSSOM: the Content-Security-Policy forbids inline style attributes.
  main.querySelectorAll<HTMLElement>('[data-share]').forEach(bar => { bar.style.width = `${Number(bar.dataset.share) * 100}%`; });
  main.querySelectorAll<HTMLElement>('[data-box]').forEach(region => {
    const [x = 0, y = 0, w = 0, h = 0] = (region.dataset.box ?? '').split(',').map(Number);
    Object.assign(region.style, {left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`});
  });
  document.querySelectorAll<HTMLAnchorElement>('nav a').forEach(a => {
    const active = a.hash === '#' + route;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

main.addEventListener('click', e => {
  const region = (e.target as Element | null)?.closest<HTMLElement>('[data-region]');
  if (region) { selectRegion(region); return; }
  const b = (e.target as Element | null)?.closest('button');
  if (!b) return;
  const status = (text: string): void => { const el = main.querySelector('#status'); if (el) el.textContent = text; };
  if (b.id === 'reset') {
    if (!confirm('Reset this browser’s demo state?')) return;
    state = structuredClone(seed); audit = []; notice = '';
    const persisted = save(); render();
    status(persisted ? 'Synthetic workspace restored.' : 'Restored in memory; browser storage unavailable.');
    return;
  }
  const w = state.workflows.find(x => x.id === b.dataset.w);
  const t = w?.tasks.find(x => x.id === b.dataset.t);
  if (!w || !t) return;
  const next = b.dataset.s ?? '';
  let evidence: string | null = null;
  if (next === 'verified') {
    evidence = prompt(`Enter a fictional evidence reference (e.g. DEMO-IT-007), at most ${EVIDENCE_MAX_LENGTH} characters. No real information.`);
    if (evidence === null) return;
  }
  try {
    const updated = transitionTask(w, t.id, next, evidence);
    state.workflows = state.workflows.map(x => x.id === w.id ? updated : x);
    audit = [...audit, {at: new Date().toISOString(), workflow: w.id, task: t.id, from: t.status, to: next}].slice(-AUDIT_LIMIT);
    const persisted = save(); render();
    if (!persisted) status('Change applied in memory; browser storage unavailable.');
  } catch (err) { status(err instanceof Error ? err.message : String(err)); }
});

main.addEventListener('submit', async e => {
  const form = e.target as HTMLFormElement;
  if (form.id !== 'search') return;
  e.preventDefault();
  const result = main.querySelector<HTMLElement>('#results')!, button = form.querySelector('button')!;
  const query = form.querySelector<HTMLInputElement>('#query')!.value, mode = form.querySelector<HTMLSelectElement>('#mode')!.value;
  const semantic = mode === 'semantic';
  button.disabled = true;
  result.textContent = semantic ? 'Loading model and retrieving passages…' : 'Searching…';
  try {
    const matches = semantic ? await semanticSearch(query, state.policies) : lexicalSearch(query, state.policies);
    const summary = semantic ? 'Nearest passages by embedding similarity (not confidence; always three)' : 'Passages sharing your keywords';
    const label = semantic ? 'Cosine similarity' : 'Keyword overlap';
    result.innerHTML = `<p class="muted">${summary} · ${matches.length} result(s)</p>`
      + (matches.map(p => `<article><h3>${esc(p.title)} <span class="pill">${esc(p.id)}</span></h3><p>${esc(p.text)}</p><p class="muted">${label}: ${p.score.toFixed(3)}</p></article>`).join('') || '<p>No matching passage. Review the source library or rephrase.</p>');
  } catch {
    result.textContent = semantic ? 'Model unavailable. Select the offline keyword baseline and try again.' : 'Search failed. Reload the page and try again.';
  } finally { button.disabled = false; }
});

// The skip link must not change the hash: the hash is the route.
document.querySelector<HTMLAnchorElement>('.skip-link')?.addEventListener('click', e => { e.preventDefault(); main.focus(); });
window.addEventListener('hashchange', () => { render(); main.focus(); });
render();
