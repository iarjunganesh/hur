import {workflowStatus} from './domain.ts';
import type {Seed, Task, Workflow} from './domain.ts';
import {taskKey} from './workspace.ts';
import type {ReviewNote, Workspace, WorkspaceAction} from './workspace.ts';

const ESCAPES: Record<string, string> = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
export const esc = (value: unknown): string => String(value ?? '').replace(/[&<>"']/g, character => ESCAPES[character] ?? character);
export const caseFilters = ['All cases', 'Open', 'Ready for review', 'Closed'] as const;
export type CaseFilter = (typeof caseFilters)[number];
export interface WorkspaceView {
  filter: CaseFilter;
  selected: string;
  reviewer: boolean;
  owner: string;
}

const stateLabels: Record<string, string> = {
  pending: 'To do', reported: 'Awaiting review', verified: 'Verified',
  review: 'In progress', complete: 'Closed', blocked: 'Blocked',
};
const taskStatus = (task: Task, note: ReviewNote | undefined): string =>
  task.status === 'pending' && note?.reason ? 'Returned' : (stateLabels[task.status] ?? task.status);
export const owners = (seed: Seed): string[] =>
  [...new Set(seed.workflows.flatMap(workflow => workflow.tasks.map(task => task.owner)))].sort((a, b) => a.localeCompare(b));
const reviewReady = (workflow: Workflow): boolean => workflow.tasks.some(task => task.status === 'reported');

export function visibleCases(workspace: Workspace, view: WorkspaceView): Workflow[] {
  const relevant = view.reviewer ? workspace.workflows
    : workspace.workflows.filter(workflow => workflow.tasks.some(task => task.owner === view.owner));
  switch (view.filter) {
    case 'All cases': return relevant;
    case 'Open': return relevant.filter(workflow => workflowStatus(workflow) !== 'complete');
    case 'Closed': return relevant.filter(workflow => workflowStatus(workflow) === 'complete');
    case 'Ready for review': return relevant.filter(reviewReady);
  }
}

const actionLabels: Record<WorkspaceAction, string> = {
  submit: 'Submit evidence', verify: 'Review evidence', return: 'Return to owner', reopen: 'Reopen',
};

function taskRow(workflow: Workflow, task: Task, note: ReviewNote | undefined, reviewer: boolean): string {
  const action = (kind: WorkspaceAction, primary = false): string =>
    `<button type="button" class="${primary ? 'primary' : 'secondary'}" data-action="${kind}" data-workflow="${esc(workflow.id)}" data-task="${esc(task.id)}">${actionLabels[kind]}<span class="sr-only"> for ${esc(task.label)}</span></button>`;
  let actions = '';
  if (reviewer && task.status === 'reported') actions = action('verify', true) + action('return');
  if (reviewer && task.status === 'verified') actions = action('reopen');
  if (!reviewer && task.status !== 'verified' && !note?.submitted) actions = action('submit', true);
  const reference = task.evidence ? `<p class="task-reference">Verified reference <strong>${esc(task.evidence)}</strong></p>`
    : note?.submitted ? `<p class="task-reference">Submitted reference <strong>${esc(note.submitted)}</strong></p>` : '';
  return `<li class="work-task ${note?.reason ? 'work-task-returned' : ''}">
    <div><h3>${esc(task.label)}</h3><p class="task-owner">${esc(task.owner)} <span>${task.required ? 'Required for closure' : 'Optional'}</span></p>
    ${task.guidance ? `<p class="task-guidance">${esc(task.guidance)}</p>` : ''}
    ${reference}${note?.reason ? `<p class="return-note">Review reason: ${esc(note.reason)}</p>` : ''}</div>
    <div class="work-task-actions"><span class="pill ${esc(task.status)}">${esc(taskStatus(task, note))}</span><div class="actions">${actions}</div></div>
  </li>`;
}

function counts(workflow: Workflow): {verified: number; total: number} {
  const required = workflow.tasks.filter(task => task.required);
  return {verified: required.filter(task => task.status === 'verified' && task.evidence).length, total: required.length};
}

function casePanel(seed: Seed, workspace: Workspace, workflow: Workflow, view: WorkspaceView): string {
  const employee = seed.employees.find(person => person.id === workflow.employee);
  const date = workspace.cases.find(entry => entry.id === workflow.id)?.date;
  const {verified, total} = counts(workflow);
  const required = workflow.tasks.filter(task => task.required && !(task.status === 'verified' && task.evidence));
  const blocker = required.find(task => task.status === 'reported') ?? required[0];
  const tasks = view.reviewer ? workflow.tasks : workflow.tasks.filter(task => task.owner === view.owner);
  const eventRows = workspace.audit.filter(event => event.workflow === workflow.id).slice(-20).reverse().map(event => {
    const task = workflow.tasks.find(item => item.id === event.task);
    return `<tr><td><time datetime="${esc(event.at)}">${esc(event.at.replace('T', ' ').slice(0, 16))} UTC</time></td><td>${esc(task?.label ?? (event.task === 'case' ? 'Case' : event.task))}</td><td>${esc(event.from)} → ${esc(event.to)}</td><td>${esc(event.actor ?? 'Unrecorded')}${event.reason ? `<br>${esc(event.reason)}` : ''}</td></tr>`;
  }).join('') || '<tr><td colspan="4">No changes yet.</td></tr>';
  return `<section class="case-panel" aria-labelledby="case-heading">
    <div class="case-header">
      <p class="case-meta">${esc(workflow.id)} / ${esc(workflow.kind)} / ${esc(employee?.team)}${date ? ` / <time datetime="${esc(date)}">${esc(date)}</time>` : ''}</p>
      <div class="case-heading"><h2 id="case-heading" tabindex="-1">${esc(employee?.name ?? workflow.employee)}</h2>
      <span class="pill ${workflowStatus(workflow)}">${stateLabels[workflowStatus(workflow)]}</span></div>
      <div class="case-progress"><progress value="${verified}" max="${Math.max(total, 1)}" aria-label="Required tasks verified"></progress>
      <span>${verified} of ${total} required verified</span></div>
    </div>
    ${blocker ? `<div class="case-next"><div><strong>Next for closure</strong><br><span>${esc(blocker.label)} <small>${esc(blocker.owner)}</small></span></div>
      ${view.reviewer && blocker.status === 'reported' ? `<button type="button" class="secondary" data-action="verify" data-workflow="${esc(workflow.id)}" data-task="${esc(blocker.id)}">Review next task</button>` : ''}</div>`
      : '<div class="case-next"><strong>Closure evidence complete</strong><span>Every required task has a verified reference.</span></div>'}
    <ul class="work-tasks" aria-label="${view.reviewer ? 'Case tasks' : 'Assigned tasks'}">
      ${tasks.map(task => taskRow(workflow, task, workspace.notes[taskKey(workflow.id, task.id)], view.reviewer)).join('')}
    </ul>
    <details class="case-history"><summary>Case activity</summary><p class="muted">Latest 20 events for this case in this browser.</p>
      <div class="table-wrap"><table><thead><tr><th>Time</th><th>Task</th><th>Transition</th><th>Simulated actor and reason</th></tr></thead><tbody>${eventRows}</tbody></table></div>
    </details>
  </section>`;
}

export function lifecycleView(seed: Seed, workspace: Workspace, view: WorkspaceView, message: string): string {
  const cases = visibleCases(workspace, view);
  const selected = cases.find(workflow => workflow.id === view.selected) ?? cases[0];
  const count = workspace.workflows.length;
  const closed = workspace.workflows.filter(workflow => workflowStatus(workflow) === 'complete').length;
  const review = workspace.workflows.filter(reviewReady).length;
  const filters = caseFilters.map(filter => `<option value="${filter}"${view.filter === filter ? ' selected' : ''}>${filter}</option>`).join('');
  const orgOwners = owners(seed).map(owner =>
    `<option value="${esc(owner)}"${owner === view.owner ? ' selected' : ''}>${esc(owner)}</option>`).join('');
  return `<div class="workspace-title">
    <div><h1>Lifecycle workspace</h1><p>Track joiners and leavers from assignment through evidence review.</p></div>
    ${view.reviewer ? '<button id="new-case" type="button">New case</button>' : ''}
  </div>
  <div class="workspace-toolbar">
    <div class="role-switch" role="group" aria-label="Simulated role">
      <button type="button" class="secondary" data-role="reviewer" aria-pressed="${view.reviewer}">HR reviewer</button>
      <button type="button" class="secondary" data-role="owner" aria-pressed="${!view.reviewer}">Task owner</button>
    </div>
    ${view.reviewer ? '' : `<div class="inline-field"><label for="owner-picker">Team</label><select id="owner-picker">${orgOwners}</select></div>`}
    <span class="workspace-hint">Simulated roles · Synthetic evidence</span>
  </div>
  <p id="status" role="status" class="workspace-status">${esc(message)}</p>
  <dl class="workspace-metrics">
    <div><dt>Open cases</dt><dd>${count - closed}</dd></div>
    <div><dt>Cases awaiting review</dt><dd>${review}</dd></div>
    <div><dt>Closed cases</dt><dd>${closed}</dd></div>
  </dl>
  <div class="workbench">
    <section class="case-queue" aria-labelledby="queue-title">
      <div class="queue-header"><h2 id="queue-title">Case queue</h2><label class="sr-only" for="case-filter">Filter cases</label><select id="case-filter">${filters}</select></div>
      <ul>${cases.map(workflow => {
        const employee = seed.employees.find(person => person.id === workflow.employee);
        const {verified, total} = counts(workflow);
        const status = workflowStatus(workflow);
        return `<li><a href="#lifecycle/${esc(workflow.id)}"${workflow.id === selected?.id ? ' aria-current="true"' : ''}>
          <span class="queue-meta">${esc(workflow.id)} · ${esc(workflow.kind)}</span>
          <strong>${esc(employee?.name ?? workflow.employee)}</strong>
          <span class="queue-footer"><span class="pill ${status}">${stateLabels[status]}</span><span>${verified}/${total} verified</span></span>
        </a></li>`;
      }).join('')}</ul>
      ${cases.length ? '' : '<p class="muted">No cases match this filter.</p>'}
    </section>
    ${selected ? casePanel(seed, workspace, selected, view) : '<div class="case-panel empty-case"><h2>No case selected</h2><p>Change the filter to see other cases.</p></div>'}
  </div>
  <div class="workspace-footer"><span>Changes are saved in this browser.</span><button type="button" id="reset" class="secondary">Reset synthetic workspace</button></div>`;
}
