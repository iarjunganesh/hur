import {useEffect, useRef, useState} from 'react';
import type {FormEvent} from 'react';
import {canPerformRoleAction, EVIDENCE_MAX_LENGTH, WORK_MODES, workflowStatus} from './lib/domain.ts';
import type {Seed, Task, WorkMode, Workflow, WorkspaceRole} from './lib/domain.ts';
import {playbookKinds, previewPlaybookTasks, RETURN_REASONS, taskKey} from './lib/workspace.ts';
import type {OrchestrationSummary, Workspace, WorkspaceAction} from './lib/workspace.ts';
import type {WorkspaceCommand} from './lib/schemas.ts';
import {briefingMessages} from './lib/briefing.ts';
import type {BriefingProvider, BriefingReply} from './lib/briefing.ts';
import type {BriefingDraft} from './lib/schemas.ts';
import {agentMessages} from './lib/department-agents.ts';
import type {AgentOutcome} from './lib/department-agents.ts';
import {CasePanel, CaseQueue, owners, reviewReady, StakeholderInbox, visibleCases} from './workspace-view.tsx';
import type {WorkspaceView} from './workspace-view.tsx';

type Editor = {action: 'create'} | {action: WorkspaceAction; workflow: Workflow; task: Task};
interface LifecycleProps {
  hidden: boolean;
  caseId?: string;
  resetCount?: number;
  seed: Seed;
  workspace: Workspace;
  execute: (command: WorkspaceCommand) => Promise<{
    saved: boolean;
    caseId?: string;
    agentOutcome?: AgentOutcome;
    orchestration?: OrchestrationSummary;
  }>;
  databaseMode: boolean;
  agentsEnabled: boolean;
  briefingProvider?: BriefingProvider;
  brief: (caseId: string) => Promise<BriefingReply>;
  selectCase: (caseId: string) => void;
}

const initialView: WorkspaceView = {role: 'reviewer', owner: 'IT', filter: 'All cases', selected: 'W02'};
const responseText: Record<WorkspaceAction, string> = {
  submit: 'Evidence submitted for HR review.', verify: 'Evidence verified.',
  return: 'Task returned to its owner.', reopen: 'Task reopened.',
};

function CaseEditor({editor, seed, workspace, close, submit}: Readonly<{
  editor: Editor;
  seed: Seed;
  workspace: Workspace;
  close: () => void;
  submit: (data: FormData) => Promise<void>;
}>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  const [kind, setKind] = useState(() => playbookKinds(seed)[0] ?? 'Onboarding');
  const [employeeId, setEmployeeId] = useState(() => seed.employees[0]?.id ?? '');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  useEffect(() => { dialog.current?.showModal(); }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await submit(new FormData(event.currentTarget));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The change could not be saved.');
    }
  }

  const context = editor.action === 'create' ? null : <p className="dialog-context">{editor.task.label}</p>;
  let title: string;
  let button: string;
  let fields;
  if (editor.action === 'create') {
    title = 'New case';
    button = 'Create case';
    const preview = previewPlaybookTasks(seed, kind, employeeId, workMode);
    const requiredCount = preview.filter(task => task.required).length;
    const optionalCount = preview.length - requiredCount;
    fields = <>
      <label htmlFor="case-type">Case type</label>
      <select id="case-type" name="kind" value={kind} onChange={event => setKind(event.currentTarget.value)} required>
        {playbookKinds(seed).map(option => <option key={option}>{option}</option>)}
      </select>
      <label htmlFor="case-person">Synthetic employee</label>
      <select id="case-person" name="employee" value={employeeId} onChange={event => setEmployeeId(event.currentTarget.value)} required>
        {seed.employees.map(employee => <option key={employee.id} value={employee.id}>{employee.name} · {employee.team} ({employee.type})</option>)}
      </select>
      <label htmlFor="case-work-mode">Work mode</label>
      <select id="case-work-mode" name="workMode" value={workMode} onChange={event => setWorkMode(event.currentTarget.value as WorkMode)} required>
        {WORK_MODES.map(mode => <option key={mode}>{mode}</option>)}
      </select>
      <label htmlFor="case-date">Effective date</label>
      <input id="case-date" name="date" type="date" required />
      <p className="muted dialog-preview">Playbook preview: {requiredCount} required, {optionalCount} optional task(s).</p>
    </>;
  } else if (editor.action === 'return' || editor.action === 'reopen') {
    title = editor.action === 'return' ? 'Return to task owner' : 'Reopen task';
    button = editor.action === 'return' ? 'Return task' : 'Reopen task';
    fields = <>
      <label htmlFor="review-reason">Reason</label>
      <select id="review-reason" name="value" required>
        <option value="">Choose a reason</option>
        {RETURN_REASONS.map(reason => <option key={reason}>{reason}</option>)}
      </select>
      {editor.action === 'reopen' && <>
        <label htmlFor="disputed-by">Initiated / disputed by</label>
        <select id="disputed-by" name="disputedBy" defaultValue="HR reviewer">
          {['HR reviewer', 'Security', 'Line manager', 'Employee', 'Auditor', 'Finance'].map(actor =>
            <option key={actor}>{actor}</option>)}
        </select>
      </>}
    </>;
  } else {
    const verify = editor.action === 'verify';
    title = verify ? 'Review submitted work' : 'Submit evidence';
    button = verify ? 'Verify evidence' : 'Submit for review';
    const supplied = verify && workspace.notes[taskKey(editor.workflow.id, editor.task.id)]?.submitted;
    fields = <>
      <p className="muted">{editor.task.guidance}</p>
      {supplied ? <p className="task-reference">Submitted reference <strong>{supplied}</strong></p> : <>
        <label htmlFor="evidence">Synthetic evidence reference</label>
        <input id="evidence" name="value" maxLength={EVIDENCE_MAX_LENGTH} autoComplete="off"
          placeholder="DEMO-IT-007" aria-describedby="evidence-hint" />
        <p id="evidence-hint" className="muted">Use a fictional reference beginning with DEMO-.</p>
      </>}
    </>;
  }

  return <dialog id="workspace-dialog" ref={dialog} onClose={close} aria-labelledby="workspace-dialog-title">
    <form id="workspace-form" onSubmit={onSubmit}>
      <h2 id="workspace-dialog-title">{title}</h2>
      {context}{fields}<p role="alert" className="dialog-error">{error}</p>
      <div className="dialog-actions">
        <button type="button" className="secondary" onClick={() => dialog.current?.close()}>Cancel</button>
        <button type="submit">{button}</button>
      </div>
    </form>
  </dialog>;
}

export function Lifecycle({hidden, caseId, resetCount = 0, seed, workspace, execute, databaseMode, agentsEnabled, briefingProvider, brief, selectCase}: Readonly<LifecycleProps>) {
  const [view, setView] = useState(initialView);
  const [message, setMessage] = useState('');
  const [editor, setEditor] = useState<Editor>();
  const [requestingAgent, setRequestingAgent] = useState(false);
  const [requestingBriefing, setRequestingBriefing] = useState(false);
  const [briefing, setBriefing] = useState<{caseId: string; workspace: Workspace; draft: BriefingDraft}>();
  const heading = useRef<HTMLHeadingElement>(null);
  const cases = visibleCases(workspace, view);
  const selected = cases.find(workflow => workflow.id === (caseId ?? view.selected)) ?? cases[0];
  // A draft describes one case in one workspace state, so any change hides it.
  const shown = useRef({caseId: selected?.id, workspace});
  shown.current = {caseId: selected?.id, workspace};
  const draft = briefing?.caseId === selected?.id && briefing?.workspace === workspace ? briefing?.draft : undefined;
  const count = workspace.workflows.length;
  const closed = workspace.workflows.filter(workflow => workflowStatus(workflow) === 'complete').length;
  const review = workspace.workflows.filter(reviewReady).length;

  useEffect(() => {
    if (resetCount > 0) {
      setEditor(undefined);
      setMessage('');
      setView(initialView);
    }
  }, [resetCount]);

  useEffect(() => {
    setEditor(undefined);
    if (caseId) setView(current => ({...current, selected: caseId}));
    else {
      setMessage('');
      setView(current => ({...current, filter: 'All cases'}));
    }
  }, [caseId, hidden]);

  function showResult(saved: boolean, text: string) {
    setMessage(saved ? text : text + ' Browser storage is unavailable. This change is temporary.');
  }

  async function submit(data: FormData) {
    if (!editor) return;
    const value = (name: string) => String(data.get(name) ?? '');
    if (editor.action === 'create' && canPerformRoleAction(view.role, 'create')) {
      const workMode = value('workMode') as WorkMode;
      const {saved, caseId: id} = await execute({
        type: 'create', kind: value('kind'), employee: value('employee'), date: value('date'), workMode,
      });
      if (!id) throw new Error('The case could not be created.');
      setView(current => ({...current, filter: 'All cases', selected: id}));
      selectCase(id);
      showResult(saved, 'Case ' + id + ' created.');
    } else if (editor.action !== 'create') {
      const disputedBy = value('disputedBy').trim();
      const {saved} = await execute({
        type: 'task',
        workflow: editor.workflow.id,
        task: editor.task.id,
        action: editor.action,
        value: value('value'),
        ...(disputedBy ? {disputedBy} : {}),
      });
      showResult(saved, responseText[editor.action]);
    }
    setEditor(undefined);
    requestAnimationFrame(() => heading.current?.focus());
  }

  async function reset() {
    if (!confirm(databaseMode ? 'Reset the local database demo state?' : 'Reset this browser’s demo state?')) return;
    try {
      const {saved} = await execute({type: 'reset'});
      setView(initialView);
      selectCase(initialView.selected);
      showResult(saved, 'Synthetic workspace restored.');
    } catch (problem) {
      setMessage(problem instanceof Error ? problem.message : 'The change could not be saved.');
    }
  }

  async function requestAgent(task: Task) {
    if (!selected || requestingAgent) return;
    setRequestingAgent(true);
    setMessage('Sent to the simulated agent.');
    try {
      const {agentOutcome} = await execute({type: 'agent', workflow: selected.id, task: task.id});
      if (!agentOutcome) throw new Error('The local server did not return an agent outcome.');
      setMessage(agentMessages[agentOutcome]);
    } catch (problem) {
      setMessage(problem instanceof Error ? problem.message : 'The agent request failed.');
    } finally {
      setRequestingAgent(false);
    }
  }

  async function orchestrateCase(workflow: Workflow) {
    if (requestingAgent) return;
    setRequestingAgent(true);
    setMessage('Sent to the simulated Orchestrator agent.');
    try {
      const {orchestration, agentOutcome} = await execute({type: 'orchestrate', workflow: workflow.id});
      if (orchestration) {
        setMessage(
          `Orchestrator collected ${orchestration.reported} of ${orchestration.dispatched} department report(s)`
          + ` (${orchestration.blocked} blocked, ${orchestration.humanOwned} human-owned).`,
        );
      } else if (agentOutcome) {
        setMessage(agentMessages[agentOutcome]);
      } else {
        throw new Error('The local server did not return an orchestration outcome.');
      }
    } catch (problem) {
      setMessage(problem instanceof Error ? problem.message : 'The orchestration request failed.');
    } finally {
      setRequestingAgent(false);
    }
  }

  async function requestBriefing(workflow: Workflow) {
    if (requestingBriefing) return;
    const requested = {caseId: workflow.id, workspace};
    setRequestingBriefing(true);
    setBriefing(undefined);
    setMessage('Drafting a case briefing. This can take up to 30 seconds.');
    try {
      const reply = await brief(workflow.id);
      if (shown.current.caseId !== requested.caseId || shown.current.workspace !== workspace) {
        setMessage('The case changed, so the briefing was discarded.');
        return;
      }
      if (reply.outcome === 'drafted') setBriefing({...requested, draft: reply.draft});
      setMessage(briefingMessages[reply.outcome]);
    } catch (problem) {
      setMessage(problem instanceof Error ? problem.message : 'The briefing request failed.');
    } finally {
      setRequestingBriefing(false);
    }
  }

  async function loadDisputeDemo() {
    try {
      const {saved, caseId: id} = await execute({type: 'demo-scenario'});
      const target = id ?? 'W03';
      setView(current => ({...current, role: 'reviewer', filter: 'All cases', selected: target}));
      selectCase(target);
      showResult(saved, `Loaded illustrative dispute and escalation scenario (${target}).`);
    } catch (problem) {
      setMessage(problem instanceof Error ? problem.message : 'The scenario could not be loaded.');
    }
  }

  function switchRole(role: WorkspaceRole) {
    setView(current => ({...current, role, filter: 'All cases'}));
    setMessage('');
  }

  return <div hidden={hidden}>
    <div className="workspace-title">
      <div><h1>Lifecycle workspace</h1><p>Track joiners, leavers, transfers and HR cases from assignment through evidence verification.</p></div>
      {canPerformRoleAction(view.role, 'create') && <div className="workspace-title-actions">
        <button id="load-demo-scenario" type="button" className="secondary" onClick={loadDisputeDemo}>Load dispute scenario</button>
        <button id="new-case" type="button" onClick={() => setEditor({action: 'create'})}>New case</button>
      </div>}
    </div>
    <div className="workspace-toolbar">
      <div className="role-switch" role="group" aria-label="Simulated role">
        <button type="button" className="secondary" data-role="reviewer" aria-pressed={view.role === 'reviewer'} onClick={() => switchRole('reviewer')}>HR reviewer</button>
        <button type="button" className="secondary" data-role="owner" aria-pressed={view.role === 'owner'} onClick={() => switchRole('owner')}>Task owner</button>
        <button type="button" className="secondary" data-role="auditor" aria-pressed={view.role === 'auditor'} onClick={() => switchRole('auditor')}>Auditor</button>
      </div>
      {view.role === 'owner' && <div className="inline-field"><label htmlFor="owner-picker">Team</label>
        <select id="owner-picker" value={view.owner} onChange={event => {
          setView({...view, owner: event.currentTarget.value});
        }}>{owners(seed).map(owner => <option key={owner}>{owner}</option>)}</select>
      </div>}
      <span className="workspace-hint">{view.role === 'auditor' ? 'Read-only audit view · Synthetic evidence' : 'Simulated roles · Synthetic evidence'}</span>
    </div>
    <p id="status" role="status" className="workspace-status">{message}</p>
    <dl className="workspace-metrics">
      <div><dt>Open cases</dt><dd>{count - closed}</dd></div>
      <div><dt>Cases awaiting review</dt><dd>{review}</dd></div>
      <div><dt>Closed cases</dt><dd>{closed}</dd></div>
    </dl>
    {view.role === 'owner' && <StakeholderInbox seed={seed} workspace={workspace} owner={view.owner}
      onSelectCase={id => {
        setView(current => ({...current, selected: id}));
        selectCase(id);
      }}
      onSubmitTask={(workflow, task) => setEditor({action: 'submit', workflow, task})} />}
    <div className="workbench">
      <CaseQueue seed={seed} cases={cases} selected={selected?.id} filter={view.filter}
        onFilter={filter => setView({...view, filter})} />
      {selected ? <CasePanel seed={seed} workspace={workspace} workflow={selected} view={view}
        databaseMode={databaseMode} onAgent={agentsEnabled ? requestAgent : undefined}
        onOrchestrate={agentsEnabled ? orchestrateCase : undefined} requestingAgent={requestingAgent}
        briefingProvider={briefingProvider} onBrief={requestBriefing} requestingBriefing={requestingBriefing} briefing={draft}
        heading={heading} onAction={(action, task) => setEditor({action, workflow: selected, task})} />
        : <div className="case-panel empty-case"><h2>No case selected</h2><p>Change the filter to see other cases.</p></div>}
    </div>
    <div className="workspace-footer">
      <span>{databaseMode ? 'Changes are saved in the local database.' : 'Changes are saved in this browser.'}</span>
      {canPerformRoleAction(view.role, 'reset') && <button type="button" id="reset" className="secondary" onClick={reset}>Reset synthetic workspace</button>}
    </div>
    {!hidden && editor && <CaseEditor editor={editor} seed={seed} workspace={workspace} close={() => setEditor(undefined)} submit={submit} />}
  </div>;
}
