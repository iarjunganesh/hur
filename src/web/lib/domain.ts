/** Pure domain rules. No network, UI or persistence dependencies. */
import {getNextSnapshot} from 'xstate';
import {AUDIT_LIMIT, AuditEntrySchema, BriefingDraftSchema, EvidenceReferenceSchema, ReturnReasonSchema, SavedWorkflowsSchema, SearchQuerySchema, TaskStateSchema} from './schemas.ts';
import type {AuditEntry, BriefingDraft, BriefingFacts, Employee, EvidenceKind, Playbook, Policy, Task, WorkMode, Workflow, WorkspaceRole} from './schemas.ts';
import {taskMachine} from './task-machine.ts';
import type {TaskEvent} from './task-machine.ts';
export {AUDIT_LIMIT, EVIDENCE_KINDS, EVIDENCE_MAX_LENGTH, TASK_STATES, WORK_MODES, WORKSPACE_ROLES} from './schemas.ts';
export type {AuditEntry, Employee, EvidenceKind, Playbook, Policy, Seed, Task, TaskCondition, TaskState, WorkMode, Workflow, WorkspaceRole} from './schemas.ts';
export type WorkflowStatus = 'blocked' | 'pending' | 'review' | 'complete';
export type ScheduleState = 'complete' | 'overdue' | 'due-soon' | 'on-track' | 'unscheduled';
export type Scored<T> = T & {score: number};

const DAY_MS = 86_400_000;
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

export function resolvePlaybookTasks(
  templateTasks: readonly Task[],
  context: {employmentType: string; workMode: WorkMode},
): Task[] {
  const selected = templateTasks.filter(task => {
    const types = task.condition?.employmentTypes;
    if (types && !types.includes(context.employmentType)) return false;
    const modes = task.condition?.workModes;
    if (modes && !modes.includes(context.workMode)) return false;
    return true;
  });
  const activeIds = new Set(selected.map(task => task.id));
  return selected.map(task => {
    const {dependsOn, ...rest} = task;
    const filteredDeps = (dependsOn ?? []).filter(id => activeIds.has(id));
    return {
      ...rest,
      status: 'pending' as const,
      evidence: null,
      ...(filteredDeps.length ? {dependsOn: filteredDeps} : {}),
    };
  });
}

export function blockingDependencies(workflow: Pick<Workflow, 'tasks'>, taskId: string): Task[] {
  const task = workflow.tasks.find(item => item.id === taskId);
  if (!task?.dependsOn?.length) return [];
  return task.dependsOn.flatMap(depId => {
    const dep = workflow.tasks.find(item => item.id === depId);
    return dep && !(dep.status === 'verified' && isEvidence(dep.evidence)) ? [dep] : [];
  });
}

function parseIsoDay(date: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error('Invalid effective date');
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const parsed = new Date(ms);
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() + 1 !== month || parsed.getUTCDate() !== day) {
    throw new Error('Invalid effective date');
  }
  return Math.floor(ms / DAY_MS);
}

export function computeDueDate(effectiveDate: string, dueOffsetDays: number): string {
  const ms = (parseIsoDay(effectiveDate) + dueOffsetDays) * DAY_MS;
  return new Date(ms).toISOString().slice(0, 10);
}

export function taskScheduleState(
  task: Pick<Task, 'status' | 'evidence'>,
  dueDate: string | null,
  referenceDate: string,
): ScheduleState {
  if (task.status === 'verified' && isEvidence(task.evidence)) return 'complete';
  if (!dueDate) return 'unscheduled';
  const delta = parseIsoDay(dueDate) - parseIsoDay(referenceDate);
  if (delta < 0) return 'overdue';
  if (delta <= 3) return 'due-soon';
  return 'on-track';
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
  if (state.data === 'verified' && blockingDependencies(workflow, taskId).length) {
    throw new Error('Verify prerequisite tasks first');
  }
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

export interface StakeholderQueueItem {
  workflowId: string;
  workflowKind: string;
  employeeId: string;
  task: Task;
  dueDate: string | null;
  schedule: ScheduleState;
  blockedBy: Task[];
  returned: boolean;
  priority: number;
}

export function stakeholderQueue(
  workflows: readonly Workflow[],
  owner: string,
  options: {returnedKeys: ReadonlySet<string>; caseDates: ReadonlyMap<string, string>; referenceDate: string},
): StakeholderQueueItem[] {
  const items: StakeholderQueueItem[] = [];
  for (const workflow of workflows) {
    const effectiveDate = options.caseDates.get(workflow.id);
    for (const task of workflow.tasks) {
      if (task.owner !== owner || (task.status === 'verified' && isEvidence(task.evidence))) continue;
      const returned = task.status === 'pending' && options.returnedKeys.has(`${workflow.id}/${task.id}`);
      const blockedBy = blockingDependencies(workflow, task.id);
      const dueDate = effectiveDate !== undefined && task.dueOffsetDays !== undefined
        ? computeDueDate(effectiveDate, task.dueOffsetDays)
        : null;
      const schedule = taskScheduleState(task, dueDate, options.referenceDate);
      let priority = 3;
      if (returned) priority = 0;
      else if (blockedBy.length) priority = 4;
      else if (schedule === 'overdue') priority = 1;
      else if (schedule === 'due-soon') priority = 2;
      items.push({
        workflowId: workflow.id,
        workflowKind: workflow.kind,
        employeeId: workflow.employee,
        task,
        dueDate,
        schedule,
        blockedBy,
        returned,
        priority,
      });
    }
  }
  return items.sort((a, b) =>
    a.priority - b.priority
    || (a.dueDate ?? '9999-99-99').localeCompare(b.dueDate ?? '9999-99-99')
    || a.workflowId.localeCompare(b.workflowId)
    || a.task.id.localeCompare(b.task.id));
}

export interface TeamBottleneck {
  owner: string;
  open: number;
  awaitingReview: number;
  returned: number;
  blocked: number;
}

export function handoffBottlenecks(
  workflows: readonly Workflow[],
  returnedKeys: ReadonlySet<string>,
): TeamBottleneck[] {
  const map = new Map<string, TeamBottleneck>();
  for (const workflow of workflows) {
    for (const task of workflow.tasks) {
      const entry = map.get(task.owner) ?? {owner: task.owner, open: 0, awaitingReview: 0, returned: 0, blocked: 0};
      map.set(task.owner, entry);
      if (task.status === 'verified' && isEvidence(task.evidence)) continue;
      entry.open += 1;
      if (task.status === 'reported') entry.awaitingReview += 1;
      if (task.status === 'pending' && returnedKeys.has(`${workflow.id}/${task.id}`)) entry.returned += 1;
      if (blockingDependencies(workflow, task.id).length) entry.blocked += 1;
    }
  }
  return [...map.values()].sort((a, b) => b.open - a.open || a.owner.localeCompare(b.owner));
}

export interface EvidencePacketNote {
  submitted?: string;
  reason?: string;
  agent?: string;
  disputedBy?: string;
  previousEvidence?: string;
}

export interface EvidencePacketAudit extends AuditEntry {
  actor?: string;
  reason?: string;
  evidence?: string;
  previousEvidence?: string;
  disputedBy?: string;
}

export function evidenceHistory(
  workflowId: string,
  taskId: string,
  audit: readonly EvidencePacketAudit[],
): Array<{
  at: string;
  from: string;
  to: string;
  actor: string | null;
  evidence: string | null;
  previousEvidence: string | null;
  reason: string | null;
  disputedBy: string | null;
}> {
  return audit
    .filter(entry => entry.workflow === workflowId && entry.task === taskId
      && (entry.evidence !== undefined || entry.previousEvidence !== undefined
        || entry.reason !== undefined || entry.disputedBy !== undefined))
    .map(entry => ({
      at: entry.at,
      from: entry.from,
      to: entry.to,
      actor: entry.actor ?? null,
      evidence: entry.evidence ?? null,
      previousEvidence: entry.previousEvidence ?? null,
      reason: entry.reason ?? null,
      disputedBy: entry.disputedBy ?? null,
    }));
}

export interface EscalationAlert {
  workflowId: string;
  workflowKind: string;
  employeeId: string;
  taskId: string;
  taskLabel: string;
  owner: string;
  dueDate: string | null;
  escalateTo: string;
  severity: 'escalate' | 'remind';
  reason: string;
  daysOverdue: number;
}

export function escalationAlerts(
  workflows: readonly Workflow[],
  options: {caseDates: ReadonlyMap<string, string>; referenceDate: string; returnedKeys: ReadonlySet<string>},
): EscalationAlert[] {
  const alerts: EscalationAlert[] = [];
  const refDay = parseIsoDay(options.referenceDate);
  for (const workflow of workflows) {
    const effectiveDate = options.caseDates.get(workflow.id);
    for (const task of workflow.tasks) {
      if (task.status === 'verified' && isEvidence(task.evidence)) continue;
      const dueDate = effectiveDate !== undefined && task.dueOffsetDays !== undefined
        ? computeDueDate(effectiveDate, task.dueOffsetDays)
        : null;
      const daysOverdue = dueDate ? refDay - parseIsoDay(dueDate) : 0;
      const returned = task.status === 'pending' && options.returnedKeys.has(`${workflow.id}/${task.id}`);
      if (daysOverdue <= 0 && !returned) continue;
      const threshold = task.escalationAfterDays ?? 1;
      const escalate = daysOverdue > 0 && daysOverdue >= threshold;
      alerts.push({
        workflowId: workflow.id,
        workflowKind: workflow.kind,
        employeeId: workflow.employee,
        taskId: task.id,
        taskLabel: task.label,
        owner: task.owner,
        dueDate,
        escalateTo: task.escalateTo ?? 'HR reviewer',
        severity: escalate ? 'escalate' : 'remind',
        reason: escalate ? 'Overdue past escalation threshold' : daysOverdue > 0 ? 'Past due date' : 'Returned for rework',
        daysOverdue: Math.max(daysOverdue, 0),
      });
    }
  }
  return alerts.sort((a, b) =>
    (a.severity === 'escalate' ? 0 : 1) - (b.severity === 'escalate' ? 0 : 1)
    || b.daysOverdue - a.daysOverdue
    || a.workflowId.localeCompare(b.workflowId)
    || a.taskId.localeCompare(b.taskId));
}

export interface CaseSummary {
  requiredVerified: number;
  requiredTotal: number;
  awaitingReview: number;
  returnedCount: number;
  blockedCount: number;
  disputedHistoryCount: number;
  escalatedCount: number;
  nextOwners: string[];
  recommendedAction: string;
}

export function caseExecutiveSummary(input: {
  workflow: Workflow;
  effectiveDate?: string;
  referenceDate: string;
  notes: Readonly<Record<string, EvidencePacketNote>>;
  audit: readonly EvidencePacketAudit[];
}): CaseSummary {
  const {workflow, effectiveDate, referenceDate, notes, audit} = input;
  const required = workflow.tasks.filter(task => task.required);
  const requiredVerified = required.filter(task => task.status === 'verified' && isEvidence(task.evidence)).length;
  const open = workflow.tasks.filter(task => !(task.status === 'verified' && isEvidence(task.evidence)));
  const awaitingReview = open.filter(task => task.status === 'reported').length;
  const returnedKeys = new Set(
    open.flatMap(task => (task.status === 'pending' && notes[`${workflow.id}/${task.id}`]?.reason ? [`${workflow.id}/${task.id}`] : [])),
  );
  const blockedCount = open.filter(task => blockingDependencies(workflow, task.id).length > 0).length;
  const disputedHistoryCount = audit.filter(
    entry => entry.workflow === workflow.id && (entry.previousEvidence !== undefined || entry.disputedBy !== undefined),
  ).length;
  const caseDates = new Map(effectiveDate ? [[workflow.id, effectiveDate]] : []);
  const escalatedCount = escalationAlerts([workflow], {caseDates, referenceDate, returnedKeys})
    .filter(alert => alert.severity === 'escalate').length;
  const nextOwners = [...new Set(
    open.filter(task => blockingDependencies(workflow, task.id).length === 0).map(task => task.owner),
  )].sort((a, b) => a.localeCompare(b));
  let recommendedAction = 'Follow up with task owners to submit missing evidence.';
  if (workflowStatus(workflow) === 'complete') recommendedAction = 'All required evidence verified; case complete.';
  else if (escalatedCount > 0) recommendedAction = 'Resolve escalated overdue tasks before closure.';
  else if (awaitingReview > 0) recommendedAction = 'Review reported evidence awaiting verification.';
  return {
    requiredVerified,
    requiredTotal: required.length,
    awaitingReview,
    returnedCount: returnedKeys.size,
    blockedCount,
    disputedHistoryCount,
    escalatedCount,
    nextOwners,
    recommendedAction,
  };
}

export interface EvidencePacketInput {
  workflow: Workflow;
  employee: Employee;
  effectiveDate?: string;
  workMode?: WorkMode;
  notes: Readonly<Record<string, EvidencePacketNote>>;
  audit: readonly EvidencePacketAudit[];
  generatedAt: string;
}

export interface EvidencePacket {
  json: string;
  markdown: string;
}

export function buildEvidencePacket(input: EvidencePacketInput): EvidencePacket {
  const {workflow, employee, effectiveDate, workMode, notes, audit, generatedAt} = input;
  const notice = 'Synthetic demo packet only. References are not independently verified and are not tamper-proof.';
  const status = workflowStatus(workflow);
  const events = audit.filter(entry => entry.workflow === workflow.id);
  const tasks = workflow.tasks.map(task => {
    const note = notes[`${workflow.id}/${task.id}`];
    const dueDate = effectiveDate !== undefined && task.dueOffsetDays !== undefined
      ? computeDueDate(effectiveDate, task.dueOffsetDays)
      : null;
    return {
      id: task.id,
      label: task.label,
      owner: task.owner,
      verifier: task.verifier ?? 'HR reviewer',
      escalateTo: task.escalateTo ?? null,
      required: task.required,
      status: task.status,
      verifiedEvidence: task.evidence,
      submittedReference: note?.submitted ?? null,
      evidenceKind: (task.evidenceKind ?? null) as EvidenceKind | null,
      dueDate,
      dependsOn: task.dependsOn ?? [],
      blockedBy: blockingDependencies(workflow, task.id).map(dep => dep.id),
      returnReason: note?.reason ?? null,
      disputedBy: note?.disputedBy ?? null,
      reportedByAgent: note?.agent ?? null,
      evidenceHistory: evidenceHistory(workflow.id, task.id, events),
    };
  });
  const payload = {
    synthetic: true as const,
    notice,
    generatedAt,
    case: {
      id: workflow.id,
      kind: workflow.kind,
      status,
      effectiveDate: effectiveDate ?? null,
      workMode: workMode ?? null,
      employee: {id: employee.id, name: employee.name, team: employee.team, type: employee.type},
    },
    tasks,
    events,
  };
  const taskLines = tasks.map(t =>
    `| ${t.id} | ${t.label} | ${t.owner} | ${t.verifier} | ${t.required ? 'Required' : 'Optional'} | ${t.status} | ${t.verifiedEvidence ?? t.submittedReference ?? '-'} | ${t.dueDate ?? '-'} | ${t.dependsOn.join(', ') || '-'} |`);
  const eventLines = events.length
    ? events.map(e =>
      `- ${e.at} · ${e.task}: ${e.from} -> ${e.to}${e.actor ? ` (${e.actor})` : ''}${e.reason ? ` — ${e.reason}` : ''}`
      + `${e.evidence ? ` [evidence: ${e.evidence}]` : ''}`
      + `${e.previousEvidence ? ` [superseded: ${e.previousEvidence}]` : ''}`
      + `${e.disputedBy ? ` [disputed by: ${e.disputedBy}]` : ''}`)
    : ['- No transitions recorded yet.'];
  const markdown = [
    `# Case evidence packet: ${workflow.id} (${workflow.kind})`,
    '',
    `> ${notice}`,
    '',
    `- **Employee:** ${employee.name} (${employee.id}, ${employee.team}, ${employee.type})`,
    `- **Case status:** ${status}`,
    `- **Effective date:** ${effectiveDate ?? 'Not specified'}`,
    `- **Work mode:** ${workMode ?? 'Not specified'}`,
    `- **Generated at:** ${generatedAt}`,
    '',
    '## Tasks and evidence',
    '',
    '| ID | Task | Owner | Verifier | Requirement | Status | Reference | Due date | Prerequisites |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...taskLines,
    '',
    '## Activity log',
    '',
    ...eventLines,
  ].join('\n');
  return {json: JSON.stringify(payload, null, 2), markdown};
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

export type RoleAction = 'create' | 'submit' | 'verify' | 'return' | 'reopen' | 'orchestrate' | 'brief' | 'export' | 'reset';

export function canPerformRoleAction(
  role: WorkspaceRole,
  action: RoleAction,
  context?: {taskOwner?: string; actorOwner?: string},
): boolean {
  if (action === 'export') return true;
  if (role === 'auditor') return false;
  if (role === 'reviewer') return action !== 'submit';
  return action === 'submit' && context?.taskOwner !== undefined && context.taskOwner === context.actorOwner;
}

export interface OrchestrationPlan {
  dispatchable: Array<{taskId: string; owner: string}>;
  blocked: Array<{taskId: string; owner: string; waitingOn: string[]}>;
  awaitingReview: string[];
  humanOwned: string[];
  alreadyVerified: string[];
}

export function planOrchestration(
  workflow: Workflow,
  eligibleDepartments: ReadonlySet<string>,
  submittedKeys: ReadonlySet<string>,
): OrchestrationPlan {
  const plan: OrchestrationPlan = {
    dispatchable: [],
    blocked: [],
    awaitingReview: [],
    humanOwned: [],
    alreadyVerified: [],
  };
  for (const task of workflow.tasks) {
    if (task.status === 'verified' && isEvidence(task.evidence)) {
      plan.alreadyVerified.push(task.id);
      continue;
    }
    if (task.status === 'reported' || submittedKeys.has(`${workflow.id}/${task.id}`)) {
      plan.awaitingReview.push(task.id);
      continue;
    }
    if (!eligibleDepartments.has(task.owner)) {
      plan.humanOwned.push(task.id);
      continue;
    }
    const deps = blockingDependencies(workflow, task.id);
    if (deps.length) {
      plan.blocked.push({taskId: task.id, owner: task.owner, waitingOn: deps.map(dep => dep.id)});
    } else {
      plan.dispatchable.push({taskId: task.id, owner: task.owner});
    }
  }
  return plan;
}

/**
 * The only case data a briefing model receives. Employee names and IDs, dates, evidence references
 * and free text stay out.
 */
export function briefingFacts(input: {
  workflow: Workflow;
  notes: Readonly<Record<string, EvidencePacketNote>>;
  audit: readonly EvidencePacketAudit[];
}): BriefingFacts {
  const {workflow, notes, audit} = input;
  return {
    case: workflow.id,
    kind: workflow.kind,
    tasks: workflow.tasks.map(task => ({
      id: task.id,
      label: task.label,
      owner: task.owner,
      required: task.required,
      status: task.status,
      waitingOn: blockingDependencies(workflow, task.id).map(item => item.id),
      returnReason: ReturnReasonSchema.safeParse(notes[`${workflow.id}/${task.id}`]?.reason).data ?? null,
      disputed: audit.some(entry => entry.workflow === workflow.id && entry.task === task.id && entry.disputedBy !== undefined),
    })),
  };
}

/**
 * Accepts a model draft only when its shape is exact, every sentence cites known tasks, and its text
 * names no other task or case. It cannot prove that a sentence is true.
 */
export function checkBriefing(facts: BriefingFacts, raw: unknown): BriefingDraft | null {
  const parsed = BriefingDraftSchema.safeParse(raw);
  if (!parsed.success) return null;
  const tasks = new Set(facts.tasks.map(task => task.id));
  const known = new Set([...tasks, facts.case]);
  const valid = parsed.data.sentences.every(sentence =>
    new Set(sentence.tasks).size === sentence.tasks.length
    && sentence.tasks.every(id => tasks.has(id))
    && (sentence.text.match(/\b[TW]\d+\b/g) ?? []).every(id => known.has(id)));
  return valid ? parsed.data : null;
}
