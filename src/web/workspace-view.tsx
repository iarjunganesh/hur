import type {Ref} from 'react';
import {
  blockingDependencies,
  buildEvidencePacket,
  canPerformRoleAction,
  caseExecutiveSummary,
  computeDueDate,
  stakeholderQueue,
  taskScheduleState,
  workflowStatus,
} from './lib/domain.ts';
import type {EvidenceKind, Seed, Task, WorkMode, Workflow, WorkspaceRole} from './lib/domain.ts';
import {returnedTaskKeys, taskKey} from './lib/workspace.ts';
import type {ReviewNote, Workspace, WorkspaceAction} from './lib/workspace.ts';
import {briefingSources} from './lib/briefing.ts';
import type {BriefingProvider} from './lib/briefing.ts';
import type {BriefingDraft} from './lib/schemas.ts';
import {agentMessages, DepartmentSchema} from './lib/department-agents.ts';

export const caseFilters = ['All cases', 'Open', 'Ready for review', 'Closed'] as const;
type CaseFilter = (typeof caseFilters)[number];
export interface WorkspaceView {
  filter: CaseFilter;
  selected: string;
  role: WorkspaceRole;
  owner: string;
}

const stateLabels: Record<string, string> = {
  pending: 'To do', reported: 'Awaiting review', verified: 'Verified',
  review: 'In progress', complete: 'Closed', blocked: 'Blocked',
};
const evidenceKindLabels: Record<EvidenceKind, string> = {
  'handoff-receipt': 'Handoff receipt',
  'access-log': 'Access log',
  'asset-receipt': 'Asset receipt',
  'payroll-ack': 'Payroll ack',
  'manager-checklist': 'Manager checklist',
};
const scheduleLabels = {overdue: 'Overdue', 'due-soon': 'Due soon'} as const;

const taskStatus = (task: Task, note: ReviewNote | undefined): string =>
  task.status === 'pending' && note?.reason ? 'Returned' : (stateLabels[task.status] ?? task.status);

export const owners = (seed: Seed): string[] =>
  [...new Set([
    ...seed.workflows.flatMap(workflow => workflow.tasks.map(task => task.owner)),
    ...(seed.playbooks ?? []).flatMap(playbook => playbook.tasks.map(task => task.owner)),
  ])].sort((a, b) => a.localeCompare(b));

export const reviewReady = (workflow: Workflow): boolean => workflow.tasks.some(task => task.status === 'reported');

export function visibleCases(workspace: Workspace, view: WorkspaceView): Workflow[] {
  const relevant = view.role === 'owner'
    ? workspace.workflows.filter(workflow => workflow.tasks.some(task => task.owner === view.owner))
    : workspace.workflows;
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

function downloadFile(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], {type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function TaskRow({task, workflow, effectiveDate, referenceDate, note, role, actorOwner, onAction, onAgent, requestingAgent}: Readonly<{
  task: Task;
  workflow: Workflow;
  effectiveDate?: string;
  referenceDate: string;
  note?: ReviewNote;
  role: WorkspaceRole;
  actorOwner: string;
  onAction: OnAction;
  onAgent?: (task: Task) => void;
  requestingAgent: boolean;
}>) {
  const blockedBy = task.status === 'verified' ? [] : blockingDependencies(workflow, task.id);
  const dueDate = effectiveDate !== undefined && task.dueOffsetDays !== undefined
    ? computeDueDate(effectiveDate, task.dueOffsetDays)
    : null;
  const schedule = taskScheduleState(task, dueDate, referenceDate);
  const canVerify = canPerformRoleAction(role, 'verify');
  const canReturn = canPerformRoleAction(role, 'return');
  const canReopen = canPerformRoleAction(role, 'reopen');
  const canSubmit = canPerformRoleAction(role, 'submit', {taskOwner: task.owner, actorOwner});
  const canAgent = role === 'reviewer' && task.status !== 'verified' && !note?.submitted && onAgent
    && DepartmentSchema.safeParse(task.owner).success;

  function button(action: WorkspaceAction, primary = false, disabled = false) {
    return <button type="button" className={primary ? 'primary' : 'secondary'} disabled={disabled}
      onClick={() => onAction(action, task)}>
      {actionLabels[action]}<span className="sr-only"> for {task.label}</span>
    </button>;
  }

  return <li className={note?.reason ? 'work-task work-task-returned' : 'work-task'}>
    <div>
      <h3>{task.label}</h3>
      <p className="task-owner">{task.owner} <span>{task.required ? 'Required for closure' : 'Optional'}</span></p>
      {(task.evidenceKind || dueDate || task.verifier || task.escalateTo) && <p className="task-meta-tags">
        {task.evidenceKind && <span className="task-kind">{evidenceKindLabels[task.evidenceKind]}</span>}
        {task.verifier && <span className="task-kind">Verifier: {task.verifier}</span>}
        {task.escalateTo && <span className="task-kind">Escalates to: {task.escalateTo}</span>}
        {dueDate && <span className={'task-due' + (schedule === 'overdue' ? ' is-overdue' : schedule === 'due-soon' ? ' is-due-soon' : '')}>
          Due <time dateTime={dueDate}>{dueDate}</time>
          {(schedule === 'overdue' || schedule === 'due-soon') && ` · ${scheduleLabels[schedule]}`}
        </span>}
      </p>}
      {task.guidance && <p className="task-guidance">{task.guidance}</p>}
      {blockedBy.length > 0 && <p className="task-blocked-note">Waiting on: {blockedBy.map(dep => dep.label).join(', ')}</p>}
      {task.evidence ? <p className="task-reference">Verified reference <strong>{task.evidence}</strong></p>
        : note?.submitted && <p className="task-reference">Submitted reference <strong>{note.submitted}</strong></p>}
      {note?.agent && <p className="muted">Reported by a simulated agent ({note.agent}).</p>}
      {note?.reason && <p className="return-note">Review reason: {note.reason}{note.disputedBy && <> · Raised by: {note.disputedBy}</>}</p>}
    </div>
    <div className="work-task-actions">
      <span className={'pill ' + task.status}>{taskStatus(task, note)}</span>
      <div className="actions">
        {task.status === 'reported' && <>{canVerify && button('verify', true, blockedBy.length > 0)}{canReturn && button('return')}</>}
        {task.status === 'verified' && canReopen && button('reopen')}
        {task.status !== 'verified' && !note?.submitted && canSubmit && button('submit', true)}
        {canAgent && <button type="button" className="secondary" disabled={requestingAgent} onClick={() => onAgent(task)}>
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
                {event.evidence && <><br />Evidence: <code>{event.evidence}</code></>}
                {event.previousEvidence && <><br />Superseded: <code>{event.previousEvidence}</code></>}
                {event.disputedBy && <><br />Disputed by: {event.disputedBy}</>}
                {event.agentOutcome && <><br />{agentMessages[event.agentOutcome]}</>}</td>
            </tr>;
          })}
          {events.length === 0 && <tr><td colSpan={4}>No changes yet.</td></tr>}
        </tbody>
      </table>
    </div>
  </details>;
}

export function StakeholderInbox({seed, workspace, owner, onSelectCase, onSubmitTask}: Readonly<{
  seed: Seed;
  workspace: Workspace;
  owner: string;
  onSelectCase: (caseId: string) => void;
  onSubmitTask: (workflow: Workflow, task: Task) => void;
}>) {
  const referenceDate = new Date().toISOString().slice(0, 10);
  const caseDates = new Map(workspace.cases.map(entry => [entry.id, entry.date]));
  const queue = stakeholderQueue(workspace.workflows, owner, {
    returnedKeys: returnedTaskKeys(workspace.notes),
    caseDates,
    referenceDate,
  });

  return <section className="card stakeholder-inbox" aria-labelledby="inbox-heading">
    <div className="inbox-header">
      <div>
        <h2 id="inbox-heading">Assigned tasks across cases ({owner})</h2>
        <p className="muted">Prioritized by returned rework, due date, readiness and prerequisite order.</p>
      </div>
      <span className="pill">{queue.length} open</span>
    </div>
    {queue.length === 0 ? <p className="muted">No open tasks assigned to {owner}.</p> : (
      <div className="table-wrap">
        <table>
          <thead><tr><th>Case</th><th>Task</th><th>Status</th><th>Due</th><th>Action</th></tr></thead>
          <tbody>
            {queue.map(item => {
              const employee = seed.employees.find(person => person.id === item.employeeId);
              const workflow = workspace.workflows.find(wf => wf.id === item.workflowId)!;
              const note = workspace.notes[taskKey(item.workflowId, item.task.id)];
              const stateText = item.blockedBy.length
                ? `Waiting on ${item.blockedBy.map(dep => dep.id).join(', ')}`
                : taskStatus(item.task, note);
              return <tr key={taskKey(item.workflowId, item.task.id)}>
                <td><button type="button" className="link-button" onClick={() => onSelectCase(item.workflowId)}>
                  {item.workflowId} · {employee?.name ?? item.employeeId}
                </button><br /><span className="muted">{item.workflowKind}</span></td>
                <td><strong>{item.task.label}</strong></td>
                <td><span className={'pill ' + item.task.status}>{stateText}</span></td>
                <td>{item.dueDate ? <time dateTime={item.dueDate}>{item.dueDate}</time> : <span className="muted">Not set</span>}</td>
                <td>{item.task.status !== 'verified' && !note?.submitted
                  ? <button type="button" className="secondary" onClick={() => onSubmitTask(workflow, item.task)}>Submit</button>
                  : <span className="muted">Awaiting HR</span>}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    )}
  </section>;
}

function CaseBriefing({draft, provider, workflow, workspace}: Readonly<{
  draft: BriefingDraft;
  provider: BriefingProvider;
  workflow: Workflow;
  workspace: Workspace;
}>) {
  const {model, where} = briefingSources[provider];
  return <section className="case-briefing" aria-labelledby="briefing-heading">
    <h3 id="briefing-heading">AI draft, not evidence</h3>
    <p className="muted">Experimental feature. Written by {model}, run {where}. It can be wrong. Each sentence is shown with the current status of its tasks. The draft is not saved or exported.</p>
    <ul>
      {draft.sentences.map((sentence, index) => <li key={`${index}-${sentence.text}`}>
        {sentence.text}
        <span className="briefing-sources">
          {workflow.tasks.filter(task => sentence.tasks.includes(task.id)).map(task => <span key={task.id}>
            {task.id} {task.label}: <strong>{taskStatus(task, workspace.notes[taskKey(workflow.id, task.id)])}</strong>{!task.required && ' (optional)'}
          </span>)}
        </span>
      </li>)}
    </ul>
  </section>;
}

export function CasePanel({seed, workspace, workflow, view, heading, onAction, databaseMode, onAgent, onOrchestrate, requestingAgent,
  briefingProvider, onBrief, requestingBriefing, briefing}: Readonly<{
  seed: Seed;
  workspace: Workspace;
  workflow: Workflow;
  view: WorkspaceView;
  heading: Ref<HTMLHeadingElement>;
  onAction: OnAction;
  databaseMode: boolean;
  onAgent?: (task: Task) => void;
  onOrchestrate?: (workflow: Workflow) => void;
  requestingAgent: boolean;
  briefingProvider?: BriefingProvider;
  onBrief: (workflow: Workflow) => void;
  requestingBriefing: boolean;
  briefing?: BriefingDraft;
}>) {
  const employee = seed.employees.find(person => person.id === workflow.employee);
  const caseEntry = workspace.cases.find(entry => entry.id === workflow.id);
  const date = caseEntry?.date;
  const workMode: WorkMode | undefined = caseEntry?.workMode;
  const referenceDate = new Date().toISOString().slice(0, 10);
  const {verified, total, open} = counts(workflow);
  const blocker = open.find(task => task.status === 'reported' && blockingDependencies(workflow, task.id).length === 0)
    ?? open.find(task => blockingDependencies(workflow, task.id).length === 0)
    ?? open[0];
  const tasks = view.role === 'owner' ? workflow.tasks.filter(task => task.owner === view.owner) : workflow.tasks;
  const status = workflowStatus(workflow);
  const canVerify = canPerformRoleAction(view.role, 'verify');
  const canOrchestrate = canPerformRoleAction(view.role, 'orchestrate') && Boolean(onOrchestrate);
  const briefingSource = canPerformRoleAction(view.role, 'brief') ? briefingProvider : undefined;
  const summary = caseExecutiveSummary({
    workflow,
    effectiveDate: date,
    referenceDate,
    notes: workspace.notes,
    audit: workspace.audit,
  });

  function exportPacket(format: 'json' | 'markdown') {
    if (!employee) return;
    const packet = buildEvidencePacket({
      workflow,
      employee,
      effectiveDate: date,
      workMode,
      notes: workspace.notes,
      audit: workspace.audit,
      generatedAt: new Date().toISOString(),
    });
    if (format === 'json') downloadFile(`${workflow.id}-evidence-packet.json`, packet.json, 'application/json');
    else downloadFile(`${workflow.id}-evidence-packet.md`, packet.markdown, 'text/markdown');
  }

  return <section className="case-panel" aria-labelledby="case-heading">
    <div className="case-header">
      <p className="case-meta">{workflow.id} / {workflow.kind} / {employee?.team}{workMode && <> / {workMode}</>}{date && <> / <time dateTime={date}>{date}</time></>}</p>
      <div className="case-heading">
        <h2 id="case-heading" tabIndex={-1} ref={heading}>{employee?.name ?? workflow.employee}</h2>
        <span className={'pill ' + status}>{stateLabels[status]}</span>
      </div>
      <div className="case-progress-row">
        <div className="case-progress">
          <progress value={verified} max={Math.max(total, 1)} aria-label="Required tasks verified" />
          <span>{verified} of {total} required verified</span>
        </div>
        <div className="case-export-actions">
          {canOrchestrate && onOrchestrate && <button type="button" className="secondary" disabled={requestingAgent}
            onClick={() => onOrchestrate(workflow)}>Run department orchestrator</button>}
          {briefingSource && <button type="button" className="secondary" disabled={requestingBriefing}
            aria-describedby="briefing-hint" onClick={() => onBrief(workflow)}>Draft case briefing</button>}
          {employee && canPerformRoleAction(view.role, 'export') && <>
            <button type="button" className="secondary" onClick={() => exportPacket('json')}>Download JSON packet</button>
            <button type="button" className="secondary" onClick={() => exportPacket('markdown')}>Download Markdown packet</button>
          </>}
        </div>
      </div>
      <p className="case-summary">
        <strong>Summary:</strong> {summary.recommendedAction}
        {' · '}Open owners: {summary.nextOwners.join(', ') || 'None'}
        {summary.disputedHistoryCount > 0 && ` · Preserved disputes: ${summary.disputedHistoryCount}`}
        {summary.escalatedCount > 0 && ` · Escalations: ${summary.escalatedCount}`}
      </p>
      {briefingSource && <p id="briefing-hint" className="case-summary">{briefingSources[briefingSource].hint}</p>}
    </div>
    {briefingSource && briefing && <CaseBriefing draft={briefing} provider={briefingSource} workflow={workflow} workspace={workspace} />}
    {blocker ? <div className="case-next">
      <div><strong>Next for closure</strong><br /><span>{blocker.label} <small>{blocker.owner}</small></span></div>
      {canVerify && blocker.status === 'reported' && blockingDependencies(workflow, blocker.id).length === 0
        && <button type="button" className="secondary" onClick={() => onAction('verify', blocker)}>Review next task</button>}
    </div> : <div className="case-next"><strong>Closure evidence complete</strong><span>Every required task has a verified reference.</span></div>}
    <ul className="work-tasks" aria-label={view.role === 'owner' ? 'Assigned tasks' : 'Case tasks'}>
      {tasks.map(task => <TaskRow key={task.id} task={task} workflow={workflow} effectiveDate={date} referenceDate={referenceDate}
        note={workspace.notes[taskKey(workflow.id, task.id)]} role={view.role} actorOwner={view.owner} onAction={onAction}
        onAgent={onAgent} requestingAgent={requestingAgent} />)}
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
  return <aside className="case-queue" aria-label="Cases">
    <div className="queue-header">
      <h2>Cases</h2>
      <label htmlFor="case-filter" className="sr-only">Filter cases</label>
      <select id="case-filter" value={filter} onChange={event => onFilter(event.currentTarget.value as CaseFilter)}>
        {caseFilters.map(option => <option key={option}>{option}</option>)}
      </select>
    </div>
    {cases.length === 0 ? <p className="muted">No cases match this filter.</p> : <ul>
      {cases.map(workflow => {
        const employee = seed.employees.find(person => person.id === workflow.employee);
        const {verified, total} = counts(workflow);
        const status = workflowStatus(workflow);
        return <li key={workflow.id}><a href={'#lifecycle/' + workflow.id}
          aria-current={workflow.id === selected ? 'true' : undefined}>
          <span className="queue-meta">{workflow.id} · {workflow.kind}</span>
          <strong>{employee?.name ?? workflow.employee}</strong>
          <span className="queue-footer"><span>{verified}/{total} required</span>
            <span className={'pill ' + status}>{stateLabels[status]}</span></span>
        </a></li>;
      })}
    </ul>}
  </aside>;
}
