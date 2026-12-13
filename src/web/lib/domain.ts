/** Pure domain rules. No network, UI or persistence dependencies. */
import {getNextSnapshot} from 'xstate';
import {AUDIT_LIMIT, AuditEntrySchema, EvidenceReferenceSchema, SavedWorkflowsSchema, SearchQuerySchema, TaskStateSchema} from './schemas.ts';
import type {AuditEntry, Employee, Policy, Workflow} from './schemas.ts';
import {taskMachine} from './task-machine.ts';
import type {TaskEvent} from './task-machine.ts';
export {AUDIT_LIMIT, EVIDENCE_MAX_LENGTH, TASK_STATES} from './schemas.ts';
export type {AuditEntry, Employee, Policy, Seed, Task, TaskState, Workflow} from './schemas.ts';
export type WorkflowStatus = 'blocked' | 'pending' | 'review' | 'complete';
export type Scored<T> = T & {score: number};

const isEvidence = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

/** Only the fields the rule reads, so malformed records can be passed in and fail closed. */
type StatusInput = {tasks: Array<{required?: boolean; status?: unknown; evidence?: unknown}>};

export function workflowStatus(workflow: StatusInput): WorkflowStatus {
  const required = workflow.tasks.filter(t => t.required);
  if (!required.length) return 'blocked';
  const snapshots = required.map(task => {
    const status = TaskStateSchema.safeParse(task.status);
    if (!status.success) return null;
    return taskMachine.resolveState({
      value: status.data,
      context: {evidence: typeof task.evidence === 'string' ? task.evidence : null},
    });
  });
  if (snapshots.every(task => task?.matches('verified') && isEvidence(task.context.evidence))) return 'complete';
  if (snapshots.some(task => task?.matches('reported') || task?.matches('verified'))) return 'review';
  return 'pending';
}

export function transitionTask(workflow: Workflow, taskId: string, status: string, evidence: string | null = null): Workflow {
  const state = TaskStateSchema.safeParse(status);
  if (!state.success) throw new Error('Invalid task status');
  const task = workflow.tasks.find(t => t.id === taskId);
  if (!task) throw new Error('Unknown task');
  let event: TaskEvent;
  switch (state.data) {
    case 'verified': {
      const parsed = EvidenceReferenceSchema.safeParse(evidence);
      if (!parsed.success) throw new Error(parsed.error.issues[0]!.message);
      event = {type: 'VERIFY', evidence: parsed.data};
      break;
    }
    case 'reported':
      event = {type: 'REPORT'};
      break;
    case 'pending':
      event = {type: 'RESET'};
      break;
  }
  const current = taskMachine.resolveState({value: task.status, context: {evidence: task.evidence}});
  if (!current.can(event)) throw new Error('Report task before verifying');
  const next = getNextSnapshot(taskMachine, current, event);
  const nextState = TaskStateSchema.parse(next.value);
  return {...workflow, tasks: workflow.tasks.map(t => (t.id === taskId ? {...t, status: nextState, evidence: next.context.evidence} : t))};
}

/**
 * Saved workflow state is untrusted: browser storage can be edited or left over from an older
 * seed. Only the status and evidence of each seed task are taken from it; labels, owners and the
 * required flag always come from the seed. Anything that does not match the seed's workflows and
 * tasks exactly returns null, so the caller falls back to the seed (fail closed).
 */
export function restoreWorkflows(saved: unknown, seedWorkflows: Workflow[]): Workflow[] | null {
  const parsed = SavedWorkflowsSchema.safeParse(saved);
  if (!parsed.success || parsed.data.length !== seedWorkflows.length) return null;
  const restored: Workflow[] = [];
  for (const base of seedWorkflows) {
    const workflow = parsed.data.find(item => item.id === base.id);
    if (!workflow || workflow.tasks.length !== base.tasks.length) return null;
    const tasks: Workflow['tasks'] = [];
    for (const baseTask of base.tasks) {
      const task = workflow.tasks.find(item => item.id === baseTask.id);
      if (!task) return null;
      tasks.push({...baseTask, status: task.status, evidence: task.evidence});
    }
    restored.push({...base, tasks});
  }
  return restored;
}

/** Keeps the well-formed entries of a saved event history, newest last, at most AUDIT_LIMIT. */
export function restoreAudit(saved: unknown): AuditEntry[] {
  if (!Array.isArray(saved)) return [];
  return saved
    .flatMap((entry: unknown) => {
      const parsed = AuditEntrySchema.safeParse(entry);
      return parsed.success ? [parsed.data] : [];
    })
    .slice(-AUDIT_LIMIT);
}

export interface Metrics {
  total: number;
  active: number;
  joining: number;
  leaving: number;
  complete: number;
  teams: Record<string, number>;
}

export function metrics(employees: Employee[], workflows: Workflow[]): Metrics {
  const teams: Record<string, number> = {};
  for (const e of employees) teams[e.team] = (teams[e.team] ?? 0) + 1;
  return {
    total: employees.length,
    active: employees.filter(e => e.status === 'Active').length,
    joining: employees.filter(e => e.status === 'Joining').length,
    leaving: employees.filter(e => e.status === 'Leaving').length,
    complete: workflows.filter(w => workflowStatus(w) === 'complete').length,
    teams,
  };
}

const stop = new Set(['the', 'an', 'is', 'how', 'do', 'to', 'and', 'in', 'of', 'my', 'what', 'for', 'can', 'does', 'hur', 'jag', 'en', 'ett', 'och', 'att', 'på', 'vad', 'är', 'för', 'ska', 'min']);

export function tokenize(text: string): string[] {
  return [...new Set(text.toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+/gu) ?? [])].filter(t => t.length > 1 && !stop.has(t));
}

/** Keyword baseline. The score is the share of query terms found in a passage: overlap, not similarity or confidence. */
export function lexicalSearch(query: string, policies: Policy[], limit = 3): Array<Scored<Policy>> {
  const terms = tokenize(SearchQuerySchema.parse(query));
  if (!terms.length) return [];
  return policies
    .map(p => {
      const tokens = new Set(tokenize(p.title + ' ' + p.text));
      return {...p, score: terms.filter(t => tokens.has(t)).length / terms.length};
    })
    .filter(p => p.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, limit);
}

export function dot(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) throw new Error('Embedding dimension mismatch');
  // Same length, checked above: every index of `a` is an index of `b`.
  return a.reduce((sum, value, i) => sum + value * b[i]!, 0);
}
