import {AUDIT_LIMIT, EVIDENCE_MAX_LENGTH, restoreAudit, restoreWorkflows, transitionTask} from './domain.ts';
import type {AuditEntry, Seed, Workflow} from './domain.ts';

export const RETURN_REASONS = ['Evidence missing', 'Evidence incomplete', 'Evidence disputed'] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];
export interface CaseDetails { id: string; kind: string; employee: string; date: string }
export interface ReviewNote { submitted?: string; reason?: ReturnReason }
interface WorkspaceEvent extends AuditEntry { actor?: string; reason?: ReturnReason }
export interface Workspace {
  workflows: Workflow[];
  audit: WorkspaceEvent[];
  cases: CaseDetails[];
  notes: Record<string, ReviewNote>;
}

export function newWorkspace(seed: Seed): Workspace {
  return {workflows: structuredClone(seed.workflows), audit: [], cases: [], notes: {}};
}

export const taskKey = (workflow: string, task: string): string => `${workflow}/${task}`;
export const isDemoReference = (value: string): boolean =>
  value.length <= EVIDENCE_MAX_LENGTH && /^DEMO-[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(value);
export const isReturnReason = (value: unknown): value is ReturnReason =>
  RETURN_REASONS.some(reason => reason === value);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function instantiate(seed: Seed, entry: CaseDetails): Workflow | undefined {
  const template = seed.workflows.find(workflow => workflow.kind === entry.kind);
  if (!template || !seed.employees.some(employee => employee.id === entry.employee)) return;
  return {
    ...template, id: entry.id, employee: entry.employee,
    tasks: template.tasks.map(task => ({...task, status: 'pending', evidence: null})),
  };
}

export function createCase(seed: Seed, workspace: Workspace, kind: string, employee: string, date: string): string {
  if (!isDate(date)) throw new Error('Choose a valid effective date.');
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
  if (!isRecord(raw)) return null;
  const workspace = newWorkspace(seed);
  if (raw.cases !== undefined) {
    if (!Array.isArray(raw.cases) || raw.cases.length > 100) return null;
    for (const entry of raw.cases) {
      if (!isRecord(entry) || typeof entry.kind !== 'string' || typeof entry.employee !== 'string'
        || !isDate(entry.date)) return null;
      try {
        if (createCase(seed, workspace, entry.kind, entry.employee, entry.date) !== entry.id) return null;
      } catch {
        return null;
      }
    }
  }
  const workflows = restoreWorkflows(raw.workflows, workspace.workflows);
  if (!workflows) return null;
  // A verified task must carry a reference that live verification would accept.
  if (workflows.some(workflow => workflow.tasks.some(task => task.status === 'verified' && !isDemoReference(task.evidence ?? '')))) {
    return null;
  }
  workspace.workflows = workflows;
  const actors = new Set(['HR reviewer', ...seed.workflows.flatMap(workflow => workflow.tasks.map(task => task.owner))]);
  if (Array.isArray(raw.audit)) workspace.audit = raw.audit.flatMap((entry: unknown) => {
    const event = restoreAudit([entry])[0];
    if (!event || !isRecord(entry)) return [];
    return [{
      ...event,
      actor: typeof entry.actor === 'string' && actors.has(entry.actor) ? entry.actor : undefined,
      reason: isReturnReason(entry.reason) ? entry.reason : undefined,
    }];
  }).slice(-AUDIT_LIMIT);
  const notes = isRecord(raw.notes) ? raw.notes : {};
  for (const workflow of workflows) {
    for (const task of workflow.tasks) {
      const key = taskKey(workflow.id, task.id);
      const note = notes[key];
      if (!isRecord(note)) continue;
      if (task.status === 'reported' && typeof note.submitted === 'string' && isDemoReference(note.submitted)) {
        workspace.notes[key] = {submitted: note.submitted};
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
