import type {Ref} from 'react';
import {workflowStatus} from './lib/domain.ts';
import type {Seed, Task, Workflow} from './lib/domain.ts';
import {taskKey} from './lib/workspace.ts';
import type {ReviewNote, Workspace, WorkspaceAction} from './lib/workspace.ts';
import {agentMessages, DepartmentSchema} from './lib/department-agents.ts';

export const caseFilters = ['All cases', 'Open', 'Ready for review', 'Closed'] as const;
type CaseFilter = (typeof caseFilters)[number];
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
export const reviewReady = (workflow: Workflow): boolean => workflow.tasks.some(task => task.status === 'reported');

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
type OnAction = (action: WorkspaceAction, task: Task) => void;

function TaskRow({task, note, reviewer, onAction, onAgent, requestingAgent}: Readonly<{
  task: Task;
  note?: ReviewNote;
  reviewer: boolean;
  onAction: OnAction;
  onAgent?: (task: Task) => void;
  requestingAgent: boolean;
}>) {
  function button(action: WorkspaceAction, primary = false) {
    return <button type="button" className={primary ? 'primary' : 'secondary'} onClick={() => onAction(action, task)}>
      {actionLabels[action]}<span className="sr-only"> for {task.label}</span>
    </button>;
  }
  return <li className={note?.reason ? 'work-task work-task-returned' : 'work-task'}>
    <div>
      <h3>{task.label}</h3>
      <p className="task-owner">{task.owner} <span>{task.required ? 'Required for closure' : 'Optional'}</span></p>
      {task.guidance && <p className="task-guidance">{task.guidance}</p>}
      {task.evidence ? <p className="task-reference">Verified reference <strong>{task.evidence}</strong></p>
        : note?.submitted && <p className="task-reference">Submitted reference <strong>{note.submitted}</strong></p>}
      {note?.agent && <p className="muted">Reported by a simulated agent ({note.agent}).</p>}
      {note?.reason && <p className="return-note">Review reason: {note.reason}</p>}
    </div>
    <div className="work-task-actions">
      <span className={'pill ' + task.status}>{taskStatus(task, note)}</span>
      <div className="actions">
        {reviewer && task.status === 'reported' && <>{button('verify', true)}{button('return')}</>}
        {reviewer && task.status === 'verified' && button('reopen')}
        {!reviewer && task.status !== 'verified' && !note?.submitted && button('submit', true)}
        {reviewer && task.status !== 'verified' && !note?.submitted && onAgent && DepartmentSchema.safeParse(task.owner).success
          && <button type="button" className="secondary" disabled={requestingAgent} onClick={() => onAgent(task)}>
            Request agent report<span className="sr-only"> for {task.label}</span>
          </button>}
      </div>
    </div>
  </li>;
}

function counts(workflow: Workflow) {
  const required = workflow.tasks.filter(task => task.required);
  const open = required.filter(task => !(task.status === 'verified' && task.evidence));
  return {verified: required.length - open.length, total: required.length, open};
}

function CaseActivity({workspace, workflow, databaseMode}: Readonly<{workspace: Workspace; workflow: Workflow; databaseMode: boolean}>) {
  const events = workspace.audit.filter(event => event.workflow === workflow.id).slice(-20).reverse();
  return <details className="case-history">
    <summary>Case activity</summary><p className="muted">Latest 20 events for this case {databaseMode ? 'in the local database' : 'in this browser'}.</p>
    <div className="table-wrap">
      <table>
        <thead><tr><th>Time</th><th>Task</th><th>Transition</th><th>Simulated actor and reason</th></tr></thead>
        <tbody>
          {events.map((event, index) => {
            const task = workflow.tasks.find(item => item.id === event.task);
            return <tr key={events.length - index}>
              <td><time dateTime={event.at}>{event.at.replace('T', ' ').slice(0, 16)} UTC</time></td>
              <td>{task?.label ?? (event.task === 'case' ? 'Case' : event.task)}</td>
              <td>{event.from} → {event.to}</td>
              <td>{event.actor ?? 'Unrecorded'}{event.reason && <><br />{event.reason}</>}
                {event.agentOutcome && <><br />{agentMessages[event.agentOutcome]}</>}</td>
            </tr>;
          })}
          {events.length === 0 && <tr><td colSpan={4}>No changes yet.</td></tr>}
        </tbody>
      </table>
    </div>
  </details>;
}

export function CasePanel({seed, workspace, workflow, view, heading, onAction, databaseMode, onAgent, requestingAgent}: Readonly<{
  seed: Seed;
  workspace: Workspace;
  workflow: Workflow;
  view: WorkspaceView;
  heading: Ref<HTMLHeadingElement>;
  onAction: OnAction;
  databaseMode: boolean;
  onAgent?: (task: Task) => void;
  requestingAgent: boolean;
}>) {
  const employee = seed.employees.find(person => person.id === workflow.employee);
  const date = workspace.cases.find(entry => entry.id === workflow.id)?.date;
  const {verified, total, open} = counts(workflow);
  const blocker = open.find(task => task.status === 'reported') ?? open[0];
  const tasks = view.reviewer ? workflow.tasks : workflow.tasks.filter(task => task.owner === view.owner);
  const status = workflowStatus(workflow);
  return <section className="case-panel" aria-labelledby="case-heading">
    <div className="case-header">
      <p className="case-meta">{workflow.id} / {workflow.kind} / {employee?.team}{date && <> / <time dateTime={date}>{date}</time></>}</p>
      <div className="case-heading">
        <h2 id="case-heading" tabIndex={-1} ref={heading}>{employee?.name ?? workflow.employee}</h2>
        <span className={'pill ' + status}>{stateLabels[status]}</span>
      </div>
      <div className="case-progress">
        <progress value={verified} max={Math.max(total, 1)} aria-label="Required tasks verified" />
        <span>{verified} of {total} required verified</span>
      </div>
    </div>
    {blocker ? <div className="case-next">
      <div><strong>Next for closure</strong><br /><span>{blocker.label} <small>{blocker.owner}</small></span></div>
      {view.reviewer && blocker.status === 'reported' && <button type="button" className="secondary"
        onClick={() => onAction('verify', blocker)}>Review next task</button>}
    </div> : <div className="case-next"><strong>Closure evidence complete</strong><span>Every required task has a verified reference.</span></div>}
    <ul className="work-tasks" aria-label={view.reviewer ? 'Case tasks' : 'Assigned tasks'}>
      {tasks.map(task => <TaskRow key={task.id} task={task} note={workspace.notes[taskKey(workflow.id, task.id)]}
        reviewer={view.reviewer} onAction={onAction} onAgent={onAgent} requestingAgent={requestingAgent} />)}
    </ul>
    <CaseActivity key={workflow.id} workspace={workspace} workflow={workflow} databaseMode={databaseMode} />
  </section>;
}

export function CaseQueue({seed, cases, selected, filter, onFilter}: Readonly<{
  seed: Seed;
  cases: Workflow[];
  selected?: string;
  filter: CaseFilter;
  onFilter: (filter: CaseFilter) => void;
}>) {
  return <section className="case-queue" aria-labelledby="queue-title">
    <div className="queue-header">
      <h2 id="queue-title">Case queue</h2><label className="sr-only" htmlFor="case-filter">Filter cases</label>
      <select id="case-filter" value={filter} onChange={event => {
        const chosen = caseFilters.find(option => option === event.currentTarget.value);
        if (chosen) onFilter(chosen);
      }}>{caseFilters.map(option => <option key={option}>{option}</option>)}</select>
    </div>
    <ul>{cases.map(workflow => {
      const employee = seed.employees.find(person => person.id === workflow.employee);
      const {verified, total} = counts(workflow);
      const status = workflowStatus(workflow);
      return <li key={workflow.id}>
        <a href={'#lifecycle/' + workflow.id} aria-current={workflow.id === selected ? 'true' : undefined}>
          <span className="queue-meta">{workflow.id} · {workflow.kind}</span>
          <strong>{employee?.name ?? workflow.employee}</strong>
          <span className="queue-footer"><span className={'pill ' + status}>{stateLabels[status]}</span><span>{verified}/{total} verified</span></span>
        </a>
      </li>;
    })}</ul>
    {cases.length === 0 && <p className="muted">No cases match this filter.</p>}
  </section>;
}
