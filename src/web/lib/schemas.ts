import {z} from 'zod';

// The static export's CSP forbids eval, including Zod's JIT capability probe.
z.config({jitless: true});

export const TASK_STATES = ['pending', 'reported', 'verified'] as const;
export const RETURN_REASONS = ['Evidence missing', 'Evidence incomplete', 'Evidence disputed'] as const;
export const WORK_MODES = ['Onsite', 'Hybrid', 'Remote'] as const;
export const WORKSPACE_ROLES = ['reviewer', 'owner', 'auditor'] as const;
export const EVIDENCE_KINDS = [
  'handoff-receipt',
  'access-log',
  'asset-receipt',
  'payroll-ack',
  'manager-checklist',
] as const;
export const EVIDENCE_MAX_LENGTH = 120;
export const AUDIT_LIMIT = 200;

export const TaskStateSchema = z.enum(TASK_STATES);
export const ReturnReasonSchema = z.enum(RETURN_REASONS);
export const WorkModeSchema = z.enum(WORK_MODES);
export const WorkspaceRoleSchema = z.enum(WORKSPACE_ROLES);
export const EvidenceKindSchema = z.enum(EVIDENCE_KINDS);
export const EvidenceReferenceSchema = z.string({error: 'Evidence reference required'})
  .trim().min(1, 'Evidence reference required')
  .max(EVIDENCE_MAX_LENGTH, `Evidence reference must be at most ${EVIDENCE_MAX_LENGTH} characters`);
export const DemoReferenceSchema = z.string().max(EVIDENCE_MAX_LENGTH).regex(/^DEMO-[A-Z0-9]+(?:-[A-Z0-9]+)*$/);
export const SearchQuerySchema = z.string().max(250, 'Search questions must be at most 250 characters.');
export const SearchInputSchema = z.object({
  query: SearchQuerySchema.trim().min(1, 'Enter a policy question.'),
  mode: z.enum(['lexical', 'semantic'], {error: 'Choose a valid search method.'}),
});
export const WorkspaceCommandSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('create'), kind: z.string(), employee: z.string(), date: z.string(),
    workMode: WorkModeSchema.optional(),
  }),
  z.strictObject({
    type: z.literal('task'), workflow: z.string(), task: z.string(),
    action: z.enum(['submit', 'verify', 'return', 'reopen']), value: z.string(),
    disputedBy: z.string().trim().min(1).max(40).optional(),
  }),
  z.strictObject({type: z.literal('demo-scenario')}),
  z.strictObject({type: z.literal('reset')}),
]);
export const AgentCommandSchema = z.strictObject({
  type: z.literal('agent'), workflow: z.string().max(32), task: z.string().max(32),
});
export const OrchestrateCommandSchema = z.strictObject({
  type: z.literal('orchestrate'), workflow: z.string().max(32),
});
const text = z.string().trim().min(1);

export const BriefingFactsSchema = z.strictObject({
  case: text.max(32),
  kind: text.max(40),
  tasks: z.array(z.strictObject({
    id: text.max(32),
    label: text.max(120),
    owner: text.max(40),
    required: z.boolean(),
    status: TaskStateSchema,
    waitingOn: z.array(text.max(32)).max(20),
    returnReason: ReturnReasonSchema.nullable(),
    disputed: z.boolean(),
  })).min(1).max(20),
});
export type BriefingFacts = z.infer<typeof BriefingFactsSchema>;
export const BRIEFING_MAX_SENTENCES = 4;
export const BRIEFING_MAX_TEXT = 400;
export const BriefingDraftSchema = z.strictObject({
  sentences: z.array(z.strictObject({
    text: text.max(BRIEFING_MAX_TEXT),
    tasks: z.array(text.max(32)).min(1).max(20),
  })).min(1).max(BRIEFING_MAX_SENTENCES),
});
export type BriefingDraft = z.infer<typeof BriefingDraftSchema>;

export const TaskConditionSchema = z.strictObject({
  employmentTypes: z.array(text).min(1).optional(),
  workModes: z.array(WorkModeSchema).min(1).optional(),
});

export const TaskSchema = z.strictObject({
  id: text,
  label: text,
  owner: text,
  required: z.boolean(),
  status: TaskStateSchema,
  evidence: DemoReferenceSchema.nullable(),
  guidance: text.optional(),
  dependsOn: z.array(text).min(1).optional(),
  dueOffsetDays: z.number().int().min(-90).max(90).optional(),
  evidenceKind: EvidenceKindSchema.optional(),
  condition: TaskConditionSchema.optional(),
  verifier: text.optional(),
  escalateTo: text.optional(),
  escalationAfterDays: z.number().int().min(0).max(30).optional(),
}).refine(task => task.status === 'verified' ? task.evidence !== null : task.evidence === null,
  {message: 'Only a verified task may carry evidence.'});
export const WorkflowSchema = z.strictObject({
  id: text,
  employee: text,
  kind: text,
  tasks: z.array(TaskSchema).min(1),
});
export const PlaybookSchema = z.strictObject({
  kind: text,
  description: text.optional(),
  tasks: z.array(TaskSchema).min(1),
});
export const EmployeeSchema = z.strictObject({
  id: text,
  name: text,
  team: text,
  status: z.enum(['Active', 'Joining', 'Leaving']),
  type: text,
});
export const PolicySchema = z.strictObject({
  id: text,
  language: z.enum(['en', 'sv']),
  title: text,
  text,
});

function validateTaskGraph(
  tasks: ReadonlyArray<{id: string; dependsOn?: readonly string[]}>,
  pathPrefix: Array<string | number>,
  context: z.RefinementCtx,
): void {
  const byId = new Map(tasks.map(task => [task.id, task]));
  for (const [taskIndex, task] of tasks.entries()) {
    for (const dep of task.dependsOn ?? []) {
      if (dep === task.id || !byId.has(dep)) {
        context.addIssue({
          code: 'custom',
          path: [...pathPrefix, taskIndex, 'dependsOn'],
          message: `Invalid task dependency "${dep}".`,
        });
      }
    }
  }
  const color = new Map<string, 0 | 1 | 2>();
  const visit = (id: string): boolean => {
    const state = color.get(id) ?? 0;
    if (state === 1) return true;
    if (state === 2) return false;
    color.set(id, 1);
    for (const dep of byId.get(id)?.dependsOn ?? []) {
      if (byId.has(dep) && visit(dep)) return true;
    }
    color.set(id, 2);
    return false;
  };
  for (const [taskIndex, task] of tasks.entries()) {
    if (visit(task.id)) {
      context.addIssue({
        code: 'custom',
        path: [...pathPrefix, taskIndex, 'dependsOn'],
        message: 'Task dependencies must form an acyclic graph.',
      });
      break;
    }
  }
}

export const SeedSchema = z.strictObject({
  synthetic: z.literal(true),
  employees: z.array(EmployeeSchema).min(1),
  workflows: z.array(WorkflowSchema).min(1),
  playbooks: z.array(PlaybookSchema).min(1).optional(),
  policies: z.array(PolicySchema).min(1),
}).superRefine((seed, context) => {
  const unique = (ids: string[], path: Array<string | number>) => {
    if (new Set(ids).size !== ids.length) context.addIssue({code: 'custom', path, message: 'IDs must be unique.'});
  };
  unique(seed.employees.map(employee => employee.id), ['employees']);
  unique(seed.workflows.map(workflow => workflow.id), ['workflows']);
  unique(seed.policies.map(policy => policy.id), ['policies']);
  for (const [index, workflow] of seed.workflows.entries()) {
    unique(workflow.tasks.map(task => task.id), ['workflows', index, 'tasks']);
    validateTaskGraph(workflow.tasks, ['workflows', index, 'tasks'], context);
    if (!seed.employees.some(employee => employee.id === workflow.employee)) {
      context.addIssue({code: 'custom', path: ['workflows', index, 'employee'], message: 'Unknown synthetic employee.'});
    }
  }
  if (seed.playbooks) {
    unique(seed.playbooks.map(playbook => playbook.kind), ['playbooks']);
    for (const [index, playbook] of seed.playbooks.entries()) {
      unique(playbook.tasks.map(task => task.id), ['playbooks', index, 'tasks']);
      validateTaskGraph(playbook.tasks, ['playbooks', index, 'tasks'], context);
    }
  }
});

// Restore only progress; seed-owned labels, owners and required flags are ignored.
export const SavedTaskSchema = z.discriminatedUnion('status', [
  z.object({id: z.string(), status: z.literal('verified'), evidence: EvidenceReferenceSchema}),
  z.object({id: z.string(), status: z.enum(['pending', 'reported'])})
    .transform(task => ({...task, evidence: null})),
]);
export const SavedWorkflowSchema = z.object({id: z.string(), tasks: z.array(SavedTaskSchema)});
export const SavedWorkflowsSchema = z.array(SavedWorkflowSchema);
export const CaseDetailsSchema = z.object({
  id: z.string(),
  kind: z.string(),
  employee: z.string(),
  date: z.iso.date(),
  workMode: WorkModeSchema.optional(),
});
export const SavedWorkspaceSchema = z.object({
  workflows: SavedWorkflowsSchema,
  cases: z.array(CaseDetailsSchema).max(100).optional(),
  audit: z.unknown().optional(),
  notes: z.unknown().optional(),
});
export const AuditEntrySchema = z.object({
  at: z.string(), workflow: z.string(), task: z.string(), from: z.string(), to: z.string(),
});
export const SavedEventSchema = AuditEntrySchema.extend({
  actor: z.unknown().optional(),
  reason: z.unknown().optional(),
  agentOutcome: z.unknown().optional(),
  evidence: z.unknown().optional(),
  previousEvidence: z.unknown().optional(),
  disputedBy: z.unknown().optional(),
});
export const ReviewNoteSchema = z.object({
  submitted: z.unknown().optional(),
  reason: z.unknown().optional(),
  agent: z.unknown().optional(),
  disputedBy: z.unknown().optional(),
  previousEvidence: z.unknown().optional(),
});
export const NotesSchema = z.record(z.string(), z.unknown());

export type TaskState = z.infer<typeof TaskStateSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type Workflow = z.infer<typeof WorkflowSchema>;
export type Playbook = z.infer<typeof PlaybookSchema>;
export type Employee = z.infer<typeof EmployeeSchema>;
export type Policy = z.infer<typeof PolicySchema>;
export type Seed = z.infer<typeof SeedSchema>;
export type AuditEntry = z.infer<typeof AuditEntrySchema>;
export type CaseDetails = z.infer<typeof CaseDetailsSchema>;
export type ReturnReason = z.infer<typeof ReturnReasonSchema>;
export type WorkMode = z.infer<typeof WorkModeSchema>;
export type WorkspaceRole = z.infer<typeof WorkspaceRoleSchema>;
export type EvidenceKind = z.infer<typeof EvidenceKindSchema>;
export type TaskCondition = z.infer<typeof TaskConditionSchema>;
export type WorkspaceCommand =
  | z.infer<typeof WorkspaceCommandSchema>
  | z.infer<typeof AgentCommandSchema>
  | z.infer<typeof OrchestrateCommandSchema>;
