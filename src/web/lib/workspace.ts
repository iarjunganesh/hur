import {AUDIT_LIMIT, restoreWorkflows, transitionTask} from './domain.ts';
import type {AuditEntry, Seed, Workflow} from './domain.ts';
import {CaseDetailsSchema, DemoReferenceSchema, NotesSchema, ReturnReasonSchema, ReviewNoteSchema, SavedEventSchema, SavedWorkspaceSchema, WorkspaceCommandSchema} from './schemas.ts';
import type {CaseDetails, ReturnReason} from './schemas.ts';
import {AgentOutcomeSchema, DepartmentSchema} from './department-agents.ts';
import type {AgentOutcome, Department} from './department-agents.ts';

export {RETURN_REASONS} from './schemas.ts';
export type {CaseDetails, ReturnReason} from './schemas.ts';
export interface ReviewNote { submitted?: string; reason?: ReturnReason; agent?: Department }
interface WorkspaceEvent extends AuditEntry { actor?: string; reason?: ReturnReason; agentOutcome?: AgentOutcome }
export interface Workspace {
  workflows: Workflow[];
  audit: WorkspaceEvent[];
  cases: CaseDetails[];
  notes: Record<string, ReviewNote>;
}
export interface WorkspaceSnapshot {version: number; workspace: Workspace; notice?: string}
export interface WorkspaceResult extends WorkspaceSnapshot {saved?: boolean; caseId?: string; agentOutcome?: AgentOutcome}
export interface WorkspaceRepository {
  load(): Promise<WorkspaceSnapshot>;
  execute(input: unknown, expectedVersion: number): Promise<WorkspaceResult>;
}

export function newWorkspace(seed: Seed): Workspace {
  return {workflows: structuredClone(seed.workflows), audit: [], cases: [], notes: {}};
}

export const taskKey = (workflow: string, task: string): string => `${workflow}/${task}`;
export const isDemoReference = (value: string): boolean =>
  DemoReferenceSchema.safeParse(value).success;
export const isReturnReason = (value: unknown): value is ReturnReason =>
  ReturnReasonSchema.safeParse(value).success;

function instantiate(seed: Seed, entry: CaseDetails): Workflow | undefined {
  const template = seed.workflows.find(workflow => workflow.kind === entry.kind);
  if (!template || !seed.employees.some(employee => employee.id === entry.employee)) return;
  return {
    ...template, id: entry.id, employee: entry.employee,
    tasks: template.tasks.map(task => ({...task, status: 'pending', evidence: null})),
  };
}

export function createCase(seed: Seed, workspace: Workspace, kind: string, employee: string, date: string): string {
  if (!CaseDetailsSchema.shape.date.safeParse(date).success) throw new Error('Choose a valid effective date.');
  if (workspace.cases.length >= 100) throw new Error('This workspace holds up to 100 additional cases.');
  if (workspace.workflows.some(c => c.kind === kind && c.employee === employee)) {
    throw new Error('This person already has a case of that type.');
  }
  const id = `W${String(seed.workflows.length + workspace.cases.length + 1).padStart(2, '0')}`;
  const entry = {id, kind, employee, date};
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
        if (createCase(seed, workspace, entry.kind, entry.employee, entry.date) !== entry.id) return null;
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
  const actors = new Set(['HR reviewer', ...DepartmentSchema.options.map(department => `Simulated ${department} agent`),
    ...seed.workflows.flatMap(workflow => workflow.tasks.map(task => task.owner))]);
  if (Array.isArray(saved.audit)) workspace.audit = saved.audit.flatMap((entry: unknown) => {
    const parsedEvent = SavedEventSchema.safeParse(entry);
    if (!parsedEvent.success) return [];
    const {agentOutcome, ...event} = parsedEvent.data;
    const outcome = AgentOutcomeSchema.safeParse(agentOutcome);
    return [{
      ...event,
      actor: typeof event.actor === 'string' && actors.has(event.actor) ? event.actor : undefined,
      reason: isReturnReason(event.reason) ? event.reason : undefined,
      ...(outcome.success ? {agentOutcome: outcome.data} : {}),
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
      if (task.status === 'pending' && isReturnReason(note.reason)) workspace.notes[key] = {reason: note.reason};
    }
  }
  return workspace;
}

export type WorkspaceAction = 'submit' | 'verify' | 'return' | 'reopen';

export function recordEvent(workspace: Workspace, event: Omit<WorkspaceEvent, 'at'>): void {
  workspace.audit.push({...event, at: new Date().toISOString()});
  workspace.audit = workspace.audit.slice(-AUDIT_LIMIT);
}

export function actOnTask(workspace: Workspace, workflowId: string, taskId: string, action: WorkspaceAction, value: string): void {
  const workflow = workspace.workflows.find(item => item.id === workflowId);
  const task = workflow?.tasks.find(item => item.id === taskId);
  if (!workflow || !task) throw new Error('Select a task.');
  const key = taskKey(workflowId, taskId);
  const submitted = workspace.notes[key]?.submitted;
  const reference = value.trim().toUpperCase();
  let updated: Workflow;
  let note: ReviewNote | undefined;
  switch (action) {
    case 'submit':
      if (task.status === 'verified') throw new Error('HR must reopen this task before a new submission.');
      if (!isDemoReference(reference)) throw new Error('Enter a synthetic reference such as DEMO-IT-007.');
      updated = transitionTask(workflow, taskId, 'reported');
      note = {submitted: reference};
      break;
    case 'verify': {
      const evidence = submitted ?? reference;
      if (!evidence) throw new Error('Evidence reference required.');
      if (!isDemoReference(evidence)) throw new Error('Enter a synthetic reference such as DEMO-IT-007.');
      updated = transitionTask(workflow, taskId, 'verified', evidence);
      break;
    }
    case 'return':
    case 'reopen':
      if (action === 'return' ? task.status !== 'reported' : task.status !== 'verified') {
        throw new Error('This task is no longer in the expected state.');
      }
      if (!isReturnReason(value)) throw new Error('Choose a review reason.');
      updated = transitionTask(workflow, taskId, 'pending');
      note = {reason: value};
      break;
  }
  workspace.workflows = workspace.workflows.map(item => item.id === workflowId ? updated : item);
  if (note) workspace.notes[key] = note;
  else delete workspace.notes[key];
  recordEvent(workspace, {
    workflow: workflowId, task: taskId, actor: action === 'submit' ? task.owner : 'HR reviewer',
    from: task.status, to: updated.tasks.find(item => item.id === taskId)!.status,
    reason: note?.reason,
  });
}

export function applyWorkspaceCommand(seed: Seed, workspace: Workspace, input: unknown): {workspace: Workspace; caseId?: string} {
  const command = WorkspaceCommandSchema.parse(input);
  if (command.type === 'reset') return {workspace: newWorkspace(seed)};
  const updated = structuredClone(workspace);
  if (command.type === 'create') {
    const caseId = createCase(seed, updated, command.kind, command.employee, command.date);
    recordEvent(updated, {workflow: caseId, task: 'case', from: 'draft', to: 'created', actor: 'HR reviewer'});
    return {workspace: updated, caseId};
  }
  actOnTask(updated, command.workflow, command.task, command.action, command.value);
  return {workspace: updated};
}
