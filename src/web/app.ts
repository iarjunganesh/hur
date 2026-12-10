import {metrics, lexicalSearch, EVIDENCE_MAX_LENGTH} from './lib/domain.ts';
import type {Policy, Seed} from './lib/domain.ts';
import {semanticSearch, MODEL, REVISION} from './lib/ai.ts';
import {EVIDENCE_GATE, OFFBOARDING, SYSTEM} from './lib/diagrams.ts';
import type {Diagram} from './lib/diagrams.ts';
import {actOnTask, createCase, newWorkspace, recordEvent, restoreWorkspace, RETURN_REASONS, taskKey} from './lib/workspace.ts';
import {caseFilters, esc, lifecycleView, owners} from './lib/workspace-view.ts';
import type {WorkspaceView} from './lib/workspace-view.ts';

const main = document.querySelector<HTMLElement>('main')!;
const storageKey = 'hur-demo-v1';
const dialog = document.querySelector<HTMLDialogElement>('#workspace-dialog')!;

let seed: Seed;
try {
  const response = await fetch('./data/seed.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  seed = (await response.json()) as Seed;
} catch {
  main.innerHTML = '<div class="notice warn" role="alert">The synthetic demo data could not be loaded. Reload the page; if you run it locally, start it with <code>npm run dev</code>.</div>';
  throw new Error('Seed unavailable');
}

let state = newWorkspace(seed);
let notice = '';
let message = '';
const view: WorkspaceView = {reviewer: true, owner: 'IT', filter: 'All cases', selected: 'W02'};
try {
  const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
  if (saved !== null) {
    const restored = restoreWorkspace(saved, seed);
    if (restored) state = restored;
    else notice = 'Saved demo state in this browser was unreadable or out of date, so the synthetic workspace was restored.';
  }
} catch {
  notice = 'Saved demo state in this browser could not be read, so the synthetic workspace was restored.';
}

function save(): boolean {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); return true; } catch { return false; }
}

const heading = (title: string, description: string): string => `<div class="page-title"><h1>${title}</h1><p>${description}</p></div>`;

function overview(): string {
  const m = metrics(seed.employees, state.workflows);
  const cards = [['Headcount', m.total], ['Active', m.active], ['Joining / leaving', `${m.joining} / ${m.leaving}`], ['Verified workflows', `${m.complete} / ${state.workflows.length}`]]
    .map(([k, v]) => `<div class="card"><div class="muted">${k}</div><div class="metric">${v}</div></div>`).join('');
  const bars = Object.entries(m.teams)
    .map(([k, v]) => `<div class="bar-row"><span>${esc(k)}</span><div class="bar" aria-hidden="true"><span data-share="${m.total ? v / m.total : 0}"></span></div><b>${v}</b></div>`).join('');
  const cell = (value: unknown): string => '<td>' + esc(value) + '</td>';
  const rows = seed.employees.map(e => '<tr>' + (['id', 'name', 'team', 'status', 'type'] as const).map(k => cell(e[k])).join('') + '</tr>').join('');
  return heading('Workforce overview', 'Headcount and case coverage across the synthetic workforce.')
    + `<div class="grid">${cards}</div>`
    + `<div class="card"><h2>Headcount by team</h2>${bars}</div>`
    + `<div class="card"><h2>Employee roster</h2><div class="table-wrap"><table><thead><tr><th>ID</th><th>Name</th><th>Team</th><th>Status</th><th>Employment</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}

const lifecycle = (): string => lifecycleView(seed, state, view, message);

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
  return heading('Policy library', 'Search fictional workplace policies in English or Swedish.')
    + `<div class="card"><form id="search"><label for="query">Example policy question</label><input id="query" type="search" maxlength="250" required placeholder="Annual leave or semester" value="annual leave"><label for="mode">Search method</label><select id="mode"><option value="lexical">Keyword baseline — offline</option><option value="semantic">Hugging Face embeddings — opt in</option></select><p class="muted">Semantic mode downloads about 120 MB of model files from external hosts and runs them in this browser. It always returns its three nearest passages, even for an unrelated question. Use fictional queries only. Model: ${esc(MODEL)}, revision ${esc(REVISION.slice(0, 7))}.</p><button>Search policies</button></form><div id="results" role="status" aria-live="polite"></div></div>`
    + `<section class="card"><h2>Source library</h2>${seed.policies.map(policyDetails).join('')}</section>`;
}

function ba(): string {
  return heading('Business analysis', 'Draft joiner and leaver scenarios for analyst review.')
    + '<div class="card"><h2>Case study: offboarding assurance</h2><p>Problem: a downstream system may report success without sufficient evidence that the underlying action occurred.</p><p>Proposed process: define mandatory controls, record reported completion, review evidence, then derive overall status.</p><div class="notice">Acceptance criterion: a required task reported as complete without evidence must not result in overall completion.</div><h3>Analyst deliverables to complete</h3><ul><li>Stakeholder map and discovery assumptions</li><li>As-is / to-be process maps</li><li>Requirements and acceptance criteria</li><li>KPI dictionary and UAT evidence</li><li>Personal contribution statement</li></ul><p class="muted">Find the workflow requirements, UAT worksheet and analyst contribution record in the repository under docs/lifecycle.</p><a href="./portfolio/ba-case-study.md" download>Download the starter case study</a></div>'
    + `<section class="card"><h2>Offboarding: as-is hypothesis and to-be proposal</h2>${figure(OFFBOARDING)}</section>`;
}

function engineering(): string {
  return heading('Project 0x4852', 'How the lifecycle workspace runs and how its rules are checked.')
    + '<div class="grid"><div class="card"><h2>Domain</h2><p>Pure functions for workflow state, saved-state validation, metrics and the retrieval baseline.</p></div><div class="card"><h2>Application</h2><p>Browser UI in strict TypeScript, compiled to static files, with synthetic JSON data and local storage.</p></div><div class="card"><h2>AI adapter</h2><p>Optional multilingual embeddings via Transformers.js. No API credentials.</p></div></div>'
    + '<div class="card"><h2>Engineering boundaries</h2><ul><li>No production authentication, server persistence or live HRIS integration.</li><li>Evidence is a simulated reference; no claim of independent verification.</li><li>Node tests cover every line and branch of the pure domain rules. Playwright and axe check the five views and offline demo flows. Model testing remains pending.</li><li>Next.js and React, Zod, XState and PostgreSQL with pgvector are planned, one pull request at a time; none of them is built yet.</li></ul></div>'
    + `<section class="card"><h2>How evidence gates closure</h2>${figure(EVIDENCE_GATE)}</section>`
    + `<section class="card"><h2>How the site runs today</h2>${figure(SYSTEM)}</section>`;
}

const pages: Record<string, () => string> = {overview, lifecycle, knowledge, 'business-analysis': ba, engineering};

function render(): void {
  const [route = 'lifecycle', selected] = (location.hash.slice(1) || 'lifecycle').split('/');
  if (route === 'lifecycle' && selected) view.selected = selected;
  main.innerHTML = (notice ? `<div class="notice warn" role="status">${esc(notice)}</div>` : '') + (pages[route] ?? lifecycle)();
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

function announce(text: string): void {
  message = text;
  const status = main.querySelector('#status');
  if (status) status.textContent = text;
}

function commitChange(text: string): void {
  const persisted = save();
  render();
  announce(persisted ? text : `${text} Browser storage is unavailable; this change is temporary.`);
}

function showDialog(title: string, controls: string, submit: string): void {
  dialog.innerHTML = `<form id="workspace-form">
    <h2 id="workspace-dialog-title">${esc(title)}</h2>
    ${controls}<p role="alert" class="dialog-error"></p>
    <div class="dialog-actions"><button type="button" class="secondary" data-dismiss>Cancel</button><button type="submit">${esc(submit)}</button></div>
  </form>`;
  dialog.showModal();
}

function showCaseForm(): void {
  dialog.dataset.action = 'create';
  const kinds = seed.workflows.map(workflow => `<option>${esc(workflow.kind)}</option>`).join('');
  const people = seed.employees.map(employee => `<option value="${esc(employee.id)}">${esc(employee.name)} · ${esc(employee.team)}</option>`).join('');
  showDialog('New case', `<label for="case-type">Case type</label><select id="case-type" name="kind" required>${kinds}</select>
    <label for="case-person">Synthetic employee</label><select id="case-person" name="employee" required>${people}</select>
    <label for="case-date">Effective date</label><input id="case-date" name="date" type="date" required>`, 'Create case');
}

function showTaskForm(button: HTMLButtonElement): void {
  const workflow = state.workflows.find(item => item.id === button.dataset.workflow);
  const task = workflow?.tasks.find(item => item.id === button.dataset.task);
  if (!workflow || !task) return;
  const action = button.dataset.action;
  if (action !== 'submit' && action !== 'verify' && action !== 'return' && action !== 'reopen') return;
  if (action === 'submit' ? view.reviewer || task.owner !== view.owner : !view.reviewer) return;
  Object.assign(dialog.dataset, {action, workflow: workflow.id, task: task.id});
  const context = `<p class="dialog-context">${esc(task.label)}</p>`;
  if (action === 'return' || action === 'reopen') {
    showDialog(action === 'return' ? 'Return to task owner' : 'Reopen task', context
      + `<label for="review-reason">Reason</label><select id="review-reason" name="value" required><option value="">Choose a reason</option>${RETURN_REASONS.map(reason => `<option>${reason}</option>`).join('')}</select>`,
    action === 'return' ? 'Return task' : 'Reopen task');
    return;
  }
  const supplied = state.notes[taskKey(workflow.id, task.id)]?.submitted;
  const field = supplied && action === 'verify'
    ? `<p class="task-reference">Submitted reference <strong>${esc(supplied)}</strong></p>`
    : `<label for="evidence">Synthetic evidence reference</label><input id="evidence" name="value" maxlength="${EVIDENCE_MAX_LENGTH}" autocomplete="off" placeholder="DEMO-IT-007" aria-describedby="evidence-hint"><p id="evidence-hint" class="muted">Use a fictional reference beginning with DEMO-.</p>`;
  showDialog(action === 'verify' ? 'Review submitted work' : 'Submit evidence', context
    + `<p class="muted">${esc(task.guidance ?? '')}</p>` + field,
  action === 'verify' ? 'Verify evidence' : 'Submit for review');
}

dialog.addEventListener('click', event => {
  if ((event.target as Element | null)?.closest('[data-dismiss]')) dialog.close();
});

dialog.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target as HTMLFormElement;
  const data = new FormData(form);
  const get = (name: string): string => String(data.get(name) ?? '');
  const action = dialog.dataset.action;
  try {
    let response: string;
    if (action === 'create' && view.reviewer) {
      const id = createCase(seed, state, get('kind'), get('employee'), get('date'));
      view.filter = 'All cases';
      view.selected = id;
      history.replaceState(null, '', `#lifecycle/${id}`);
      recordEvent(state, {workflow: id, task: 'case', from: 'draft', to: 'created', actor: 'HR reviewer'});
      response = `Case ${id} created.`;
    } else {
      if (action !== 'submit' && action !== 'verify' && action !== 'return' && action !== 'reopen') return;
      const workflow = dialog.dataset.workflow ?? '';
      const task = dialog.dataset.task ?? '';
      actOnTask(state, workflow, task, action, get('value'));
      response = {submit: 'Evidence submitted for HR review.', verify: 'Evidence verified.',
        return: 'Task returned to its owner.', reopen: 'Task reopened.'}[action];
    }
    dialog.close();
    commitChange(response);
    main.querySelector<HTMLElement>('#case-heading')?.focus();
  } catch (error) {
    form.querySelector('.dialog-error')!.textContent = error instanceof Error ? error.message : 'The change could not be saved.';
  }
});

main.addEventListener('click', e => {
  const region = (e.target as Element | null)?.closest<HTMLElement>('[data-region]');
  if (region) { selectRegion(region); return; }
  const b = (e.target as Element | null)?.closest('button');
  if (!b) return;
  if (b.id === 'reset') {
    if (!confirm('Reset this browser’s demo state?')) return;
    state = newWorkspace(seed);
    Object.assign(view, {filter: 'All cases', selected: 'W02', reviewer: true, owner: 'IT'});
    history.replaceState(null, '', '#lifecycle/W02');
    notice = '';
    commitChange('Synthetic workspace restored.');
    main.querySelector<HTMLElement>('#case-heading')?.focus();
    return;
  }
  if (b.dataset.role) {
    view.reviewer = b.dataset.role === 'reviewer';
    view.filter = 'All cases';
    message = '';
    render();
    main.querySelector<HTMLElement>(`[data-role="${view.reviewer ? 'reviewer' : 'owner'}"]`)?.focus();
    return;
  }
  if (b.id === 'new-case' && view.reviewer) showCaseForm();
  else if (b.dataset.action) showTaskForm(b);
});

main.addEventListener('change', event => {
  const control = event.target as HTMLSelectElement;
  if (control.id === 'owner-picker' && owners(seed).includes(control.value)) view.owner = control.value;
  else if (control.id === 'case-filter') {
    const filter = caseFilters.find(option => option === control.value);
    if (!filter) return;
    view.filter = filter;
  } else return;
  render();
  document.getElementById(control.id)?.focus();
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
    const matches = semantic ? await semanticSearch(query, seed.policies) : lexicalSearch(query, seed.policies);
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
window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close();
  view.filter = location.hash.startsWith('#lifecycle/') ? view.filter : 'All cases';
  message = '';
  render();
  (location.hash.startsWith('#lifecycle/') ? main.querySelector<HTMLElement>('#case-heading') ?? main : main).focus();
});
render();
