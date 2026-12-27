import {AUDIT_LIMIT, resolvePlaybookTasks, restoreWorkflows, transitionTask} from './domain.ts';
import type {AuditEntry, Seed, Task, WorkMode, Workflow} from './domain.ts';
import {CaseDetailsSchema, DemoReferenceSchema, NotesSchema, ReturnReasonSchema, ReviewNoteSchema, SavedEventSchema, SavedWorkspaceSchema, WorkModeSchema, WorkspaceCommandSchema} from './schemas.ts';
import type {CaseDetails, ReturnReason} from './schemas.ts';
import {AgentOutcomeSchema, DepartmentSchema, ORCHESTRATOR_ACTOR} from './department-agents.ts';
import type {AgentOutcome, Department} from './department-agents.ts';
import type {BriefingReply} from './briefing.ts';

export {RETURN_REASONS} from './schemas.ts';
export type {CaseDetails, ReturnReason} from './schemas.ts';
export interface ReviewNote {
  submitted?: string;
  reason?: ReturnReason;
  agent?: Department;
  disputedBy?: string;
  previousEvidence?: string;
}
interface WorkspaceEvent extends AuditEntry {
  actor?: string;
  reason?: ReturnReason;
  agentOutcome?: AgentOutcome;
  evidence?: string;
  previousEvidence?: string;
  disputedBy?: string;
}
export interface Workspace {
  workflows: Workflow[];
  audit: WorkspaceEvent[];
  cases: CaseDetails[];
  notes: Record<string, ReviewNote>;
}
export interface OrchestrationSummary {
  dispatched: number;
  reported: number;
  blocked: number;
  humanOwned: number;
}
export interface WorkspaceSnapshot {version: number; workspace: Workspace; notice?: string}
export interface WorkspaceResult extends WorkspaceSnapshot {
  saved?: boolean;
  caseId?: string;
  agentOutcome?: AgentOutcome;
  orchestration?: OrchestrationSummary;
}
export interface WorkspaceRepository {
  load(): Promise<WorkspaceSnapshot>;
  execute(input: unknown, expectedVersion: number): Promise<WorkspaceResult>;
  /** Local server mode only. Reads one case and changes nothing. */
  brief?(workflow: string, expectedVersion: number): Promise<BriefingReply>;
}

export function newWorkspace(seed: Seed): Workspace {
  return {workflows: structuredClone(seed.workflows), audit: [], cases: [], notes: {}};
}

export const taskKey = (workflow: string, task: string): string => `${workflow}/${task}`;
export const isDemoReference = (value: string): boolean =>
  DemoReferenceSchema.safeParse(value).success;
export const isReturnReason = (value: unknown): value is ReturnReason =>
  ReturnReasonSchema.safeParse(value).success;

export function playbookKinds(seed: Seed): string[] {
  return (seed.playbooks ?? seed.workflows).map(item => item.kind);
}

export function previewPlaybookTasks(seed: Seed, kind: string, employeeId: string, workMode: WorkMode = 'Hybrid'): Task[] {
  const template = seed.playbooks?.find(item => item.kind === kind)
    ?? seed.workflows.find(item => item.kind === kind);
  const employee = seed.employees.find(item => item.id === employeeId);
  if (!template || !employee) return [];
  return resolvePlaybookTasks(template.tasks, {employmentType: employee.type, workMode});
}

export function returnedTaskKeys(notes: Readonly<Record<string, ReviewNote>>): Set<string> {
  return new Set(Object.entries(notes).flatMap(([key, note]) => (note.reason ? [key] : [])));
}

export function submittedTaskKeys(notes: Readonly<Record<string, ReviewNote>>): Set<string> {
  return new Set(Object.entries(notes).flatMap(([key, note]) => (note.submitted ? [key] : [])));
}

function instantiate(seed: Seed, entry: CaseDetails): Workflow | undefined {
  const template = seed.playbooks?.find(item => item.kind === entry.kind)
    ?? seed.workflows.find(workflow => workflow.kind === entry.kind);
  const employee = seed.employees.find(item => item.id === entry.employee);
  if (!template || !employee) return;
  return {
    id: entry.id,
    employee: entry.employee,
    kind: entry.kind,
    tasks: resolvePlaybookTasks(template.tasks, {
      employmentType: employee.type,
      workMode: entry.workMode ?? 'Hybrid',
    }),
  };
}

export function createCase(
  seed: Seed,
  workspace: Workspace,
  kind: string,
  employee: string,
  date: string,
  workMode?: WorkMode,
): string {
  if (!CaseDetailsSchema.shape.date.safeParse(date).success) throw new Error('Choose a valid effective date.');
  if (workMode !== undefined && !WorkModeSchema.safeParse(workMode).success) throw new Error('Choose a valid work mode.');
  if (workspace.cases.length >= 100) throw new Error('This workspace holds up to 100 additional cases.');
  if (workspace.workflows.some(c => c.kind === kind && c.employee === employee)) {
    throw new Error('This person already has a case of that type.');
  }
  const id = `W${String(seed.workflows.length + workspace.cases.length + 1).padStart(2, '0')}`;
  const entry: CaseDetails = workMode ? {id, kind, employee, date, workMode} : {id, kind, employee, date};
  const workflow = instantiate(seed, entry);
  if (!workflow) throw new Error('Choose a workflow and a person from the synthetic directory.');
  workspace.cases.push(entry);
  workspace.workflows.push(workflow);
  return id;
}

export function restoreWorkspace(raw: unknown, seed: Seed): Workspace | null {
  const parsed = SavedWorkspaceSchema.safeParse(raw);
  if (!parsed.success) return null;
  const saved = parsed.data;
  const workspace = newWorkspace(seed);
  if (saved.cases !== undefined) {
    for (const entry of saved.cases) {
      try {
        if (createCase(seed, workspace, entry.kind, entry.employee, entry.date, entry.workMode) !== entry.id) return null;
      } catch {
        return null;
      }
    }
  }
  const workflows = restoreWorkflows(saved.workflows, workspace.workflows);
  if (!workflows) return null;
  // A verified task must carry a reference that live verification would accept.
  if (workflows.some(workflow => workflow.tasks.some(task => task.status === 'verified' && !isDemoReference(task.evidence ?? '')))) {
    return null;
  }
  workspace.workflows = workflows;
  const actors = new Set([
    'HR reviewer',
    ORCHESTRATOR_ACTOR,
    ...DepartmentSchema.options.map(department => `Simulated ${department} agent`),
    ...seed.workflows.flatMap(workflow => workflow.tasks.map(task => task.owner)),
    ...(seed.playbooks ?? []).flatMap(playbook => playbook.tasks.map(task => task.owner)),
  ]);
  if (Array.isArray(saved.audit)) workspace.audit = saved.audit.flatMap((entry: unknown) => {
    const parsedEvent = SavedEventSchema.safeParse(entry);
    if (!parsedEvent.success) return [];
    const {agentOutcome, evidence, previousEvidence, disputedBy, ...event} = parsedEvent.data;
    const outcome = AgentOutcomeSchema.safeParse(agentOutcome);
    const validEvidence = typeof evidence === 'string' && isDemoReference(evidence) ? evidence : undefined;
    const validPrevious = typeof previousEvidence === 'string' && isDemoReference(previousEvidence) ? previousEvidence : undefined;
    const validDisputedBy = typeof disputedBy === 'string' && disputedBy.trim().length > 0 && disputedBy.trim().length <= 40
      ? disputedBy.trim()
      : undefined;
    return [{
      ...event,
      actor: typeof event.actor === 'string' && actors.has(event.actor) ? event.actor : undefined,
      reason: isReturnReason(event.reason) ? event.reason : undefined,
      ...(outcome.success ? {agentOutcome: outcome.data} : {}),
      ...(validEvidence ? {evidence: validEvidence} : {}),
      ...(validPrevious ? {previousEvidence: validPrevious} : {}),
      ...(validDisputedBy ? {disputedBy: validDisputedBy} : {}),
    }];
  }).slice(-AUDIT_LIMIT);
  const parsedNotes = NotesSchema.safeParse(saved.notes);
  const notes = parsedNotes.success ? parsedNotes.data : {};
  for (const workflow of workflows) {
    for (const task of workflow.tasks) {
      const key = taskKey(workflow.id, task.id);
      const parsedNote = ReviewNoteSchema.safeParse(notes[key]);
      if (!parsedNote.success) continue;
      const note = parsedNote.data;
      if (task.status === 'reported' && typeof note.submitted === 'string' && isDemoReference(note.submitted)) {
        workspace.notes[key] = {submitted: note.submitted};
        const department = DepartmentSchema.safeParse(note.agent);
        if (department.success && department.data === task.owner) workspace.notes[key].agent = department.data;
      }
      if (task.status === 'pending' && isReturnReason(note.reason)) {
        const previousEvidence = typeof note.previousEvidence === 'string' && isDemoReference(note.previousEvidence)
          ? note.previousEvidence
          : undefined;
        const disputedBy = typeof note.disputedBy === 'string' && note.disputedBy.trim().length > 0 && note.disputedBy.trim().length <= 40
          ? note.disputedBy.trim()
          : undefined;
        workspace.notes[key] = {
          reason: note.reason,
          ...(previousEvidence ? {previousEvidence} : {}),
          ...(disputedBy ? {disputedBy} : {}),
        };
      }
    }
  }
  return workspace;
}

export type WorkspaceAction = 'submit' | 'verify' | 'return' | 'reopen';

export function recordEvent(workspace: Workspace, event: Omit<WorkspaceEvent, 'at'>): void {
  workspace.audit.push({...event, at: new Date().toISOString()});
  workspace.audit = workspace.audit.slice(-AUDIT_LIMIT);
}

export function actOnTask(
  workspace: Workspace,
  workflowId: string,
  taskId: string,
  action: WorkspaceAction,
  value: string,
  disputedBy?: string,
): void {
  const workflow = workspace.workflows.find(item => item.id === workflowId);
  const task = workflow?.tasks.find(item => item.id === taskId);
  if (!workflow || !task) throw new Error('Select a task.');
  const key = taskKey(workflowId, taskId);
  const submitted = workspace.notes[key]?.submitted;
  const priorEvidence = task.evidence ?? undefined;
  const reference = value.trim().toUpperCase();
  const cleanDisputedBy = disputedBy?.trim() ? disputedBy.trim().slice(0, 40) : undefined;
  let updated: Workflow;
  let note: ReviewNote | undefined;
  let eventEvidence: string | undefined;
  let previousEvidence: string | undefined;
  switch (action) {
    case 'submit':
      if (task.status === 'verified') throw new Error('HR must reopen this task before a new submission.');
      if (!isDemoReference(reference)) throw new Error('Enter a synthetic reference such as DEMO-IT-007.');
      updated = transitionTask(workflow, taskId, 'reported');
      note = {submitted: reference};
      eventEvidence = reference;
      break;
    case 'verify': {
      const evidence = submitted ?? reference;
      if (!evidence) throw new Error('Evidence reference required.');
      if (!isDemoReference(evidence)) throw new Error('Enter a synthetic reference such as DEMO-IT-007.');
      updated = transitionTask(workflow, taskId, 'verified', evidence);
      eventEvidence = evidence;
      break;
    }
    case 'return':
    case 'reopen':
      if (action === 'return' ? task.status !== 'reported' : task.status !== 'verified') {
        throw new Error('This task is no longer in the expected state.');
      }
      if (!isReturnReason(value)) throw new Error('Choose a review reason.');
      updated = transitionTask(workflow, taskId, 'pending');
      previousEvidence = action === 'reopen' ? priorEvidence : submitted;
      note = {
        reason: value,
        ...(previousEvidence ? {previousEvidence} : {}),
        ...(cleanDisputedBy ? {disputedBy: cleanDisputedBy} : {}),
      };
      break;
  }
  workspace.workflows = workspace.workflows.map(item => item.id === workflowId ? updated : item);
  if (note) workspace.notes[key] = note;
  else delete workspace.notes[key];
  recordEvent(workspace, {
    workflow: workflowId,
    task: taskId,
    actor: action === 'submit' ? task.owner : 'HR reviewer',
    from: task.status,
    to: updated.tasks.find(item => item.id === taskId)!.status,
    reason: note?.reason,
    ...(eventEvidence ? {evidence: eventEvidence} : {}),
    ...(previousEvidence ? {previousEvidence} : {}),
    ...(cleanDisputedBy && (action === 'reopen' || action === 'return') ? {disputedBy: cleanDisputedBy} : {}),
  });
}

export function loadDemoDisputeScenario(seed: Seed): {workspace: Workspace; caseId: string} {
  const workspace = newWorkspace(seed);
  const caseId = createCase(seed, workspace, 'Offboarding', 'E01', '2026-12-01', 'Remote');
  recordEvent(workspace, {workflow: caseId, task: 'case', from: 'draft', to: 'created', actor: 'HR reviewer'});
  actOnTask(workspace, caseId, 'T4', 'submit', 'DEMO-HR-401');
  actOnTask(workspace, caseId, 'T4', 'verify', '');
  actOnTask(workspace, caseId, 'T1', 'submit', 'DEMO-IT-401');
  actOnTask(workspace, caseId, 'T1', 'verify', '');
  actOnTask(workspace, caseId, 'T1', 'reopen', 'Evidence disputed', 'Security');
  actOnTask(workspace, caseId, 'T1', 'submit', 'DEMO-IT-402');
  actOnTask(workspace, caseId, 'T2', 'submit', 'DEMO-OPS-401');
  actOnTask(workspace, caseId, 'T2', 'return', 'Evidence incomplete', 'HR reviewer');
  actOnTask(workspace, caseId, 'T8', 'submit', 'DEMO-SEC-401');
  return {workspace, caseId};
}

export function applyWorkspaceCommand(seed: Seed, workspace: Workspace, input: unknown): {workspace: Workspace; caseId?: string} {
  const command = WorkspaceCommandSchema.parse(input);
  if (command.type === 'reset') return {workspace: newWorkspace(seed)};
  if (command.type === 'demo-scenario') return loadDemoDisputeScenario(seed);
  const updated = structuredClone(workspace);
  if (command.type === 'create') {
    const caseId = createCase(seed, updated, command.kind, command.employee, command.date, command.workMode);
    recordEvent(updated, {workflow: caseId, task: 'case', from: 'draft', to: 'created', actor: 'HR reviewer'});
    return {workspace: updated, caseId};
  }
  actOnTask(updated, command.workflow, command.task, command.action, command.value, command.disputedBy);
  return {workspace: updated};
}
