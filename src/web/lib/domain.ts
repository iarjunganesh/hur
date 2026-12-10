/** Pure domain rules. No network, UI or persistence dependencies. */
export const TASK_STATES = ['pending', 'reported', 'verified'] as const;
export type TaskState = (typeof TASK_STATES)[number];
export type WorkflowStatus = 'blocked' | 'pending' | 'review' | 'complete';
export const EVIDENCE_MAX_LENGTH = 120;
export const AUDIT_LIMIT = 200;

export interface Task {
  id: string;
  label: string;
  owner: string;
  required: boolean;
  status: TaskState;
  evidence: string | null;
  guidance?: string;
}
export interface Workflow {
  id: string;
  employee: string;
  kind: string;
  tasks: Task[];
}
export interface Employee {
  id: string;
  name: string;
  team: string;
  status: 'Active' | 'Joining' | 'Leaving';
  type: string;
}
export interface Policy {
  id: string;
  language: 'en' | 'sv';
  title: string;
  text: string;
}
export interface Seed {
  synthetic: true;
  employees: Employee[];
  workflows: Workflow[];
  policies: Policy[];
}
export interface AuditEntry {
  at: string;
  workflow: string;
  task: string;
  from: string;
  to: string;
}
export type Scored<T> = T & {score: number};

const isEvidence = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isTaskState = (value: unknown): value is TaskState => TASK_STATES.includes(value as TaskState);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Only the fields the rule reads, so malformed records can be passed in and fail closed. */
type StatusInput = {tasks: Array<{required?: boolean; status?: unknown; evidence?: unknown}>};

export function workflowStatus(workflow: StatusInput): WorkflowStatus {
  const required = workflow.tasks.filter(t => t.required);
  if (!required.length) return 'blocked';
  if (required.every(t => t.status === 'verified' && isEvidence(t.evidence))) return 'complete';
  if (required.some(t => t.status === 'reported' || t.status === 'verified')) return 'review';
  return 'pending';
}

export function transitionTask(workflow: Workflow, taskId: string, status: string, evidence: string | null = null): Workflow {
  if (!isTaskState(status)) throw new Error('Invalid task status');
  const task = workflow.tasks.find(t => t.id === taskId);
  if (!task) throw new Error('Unknown task');
  let reference: string | null = null;
  if (status === 'verified') {
    if (!isEvidence(evidence)) throw new Error('Evidence reference required');
    reference = evidence.trim();
    if (reference.length > EVIDENCE_MAX_LENGTH) throw new Error(`Evidence reference must be at most ${EVIDENCE_MAX_LENGTH} characters`);
    if (task.status !== 'reported') throw new Error('Report task before verifying');
  }
  return {...workflow, tasks: workflow.tasks.map(t => (t.id === taskId ? {...t, status, evidence: reference} : t))};
}

/**
 * Saved workflow state is untrusted: browser storage can be edited or left over from an older
 * seed. Only the status and evidence of each seed task are taken from it; labels, owners and the
 * required flag always come from the seed. Anything that does not match the seed's workflows and
 * tasks exactly returns null, so the caller falls back to the seed (fail closed).
 */
export function restoreWorkflows(saved: unknown, seedWorkflows: Workflow[]): Workflow[] | null {
  if (!Array.isArray(saved) || saved.length !== seedWorkflows.length) return null;
  const restored: Workflow[] = [];
  for (const base of seedWorkflows) {
    const workflow: unknown = saved.find((w: unknown) => isRecord(w) && w.id === base.id);
    if (!isRecord(workflow) || !Array.isArray(workflow.tasks) || workflow.tasks.length !== base.tasks.length) return null;
    const savedTasks: unknown[] = workflow.tasks;
    const tasks = base.tasks.map(baseTask => restoreTask(savedTasks.find(t => isRecord(t) && t.id === baseTask.id), baseTask));
    if (tasks.includes(null)) return null;
    restored.push({...base, tasks: tasks as Task[]});
  }
  return restored;
}

/** One seed task with the status and evidence of its saved copy, or null if that copy is malformed. */
function restoreTask(saved: unknown, base: Task): Task | null {
  if (!isRecord(saved) || !isTaskState(saved.status)) return null;
  if (saved.status !== 'verified') return {...base, status: saved.status, evidence: null};
  if (!isEvidence(saved.evidence) || saved.evidence.trim().length > EVIDENCE_MAX_LENGTH) return null;
  return {...base, status: 'verified', evidence: saved.evidence.trim()};
}

const AUDIT_FIELDS = ['at', 'workflow', 'task', 'from', 'to'] as const;

/** Keeps the well-formed entries of a saved event history, newest last, at most AUDIT_LIMIT. */
export function restoreAudit(saved: unknown): AuditEntry[] {
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((entry: unknown): entry is Record<string, string> => isRecord(entry) && AUDIT_FIELDS.every(f => typeof entry[f] === 'string'))
    .map(entry => ({at: entry.at, workflow: entry.workflow, task: entry.task, from: entry.from, to: entry.to}) as AuditEntry)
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
  const terms = tokenize(query);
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
