import {z} from 'zod';

// The static export's CSP forbids eval, including Zod's JIT capability probe.
z.config({jitless: true});

export const TASK_STATES = ['pending', 'reported', 'verified'] as const;
export const RETURN_REASONS = ['Evidence missing', 'Evidence incomplete', 'Evidence disputed'] as const;
export const EVIDENCE_MAX_LENGTH = 120;
export const AUDIT_LIMIT = 200;

export const TaskStateSchema = z.enum(TASK_STATES);
export const ReturnReasonSchema = z.enum(RETURN_REASONS);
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
  z.strictObject({type: z.literal('create'), kind: z.string(), employee: z.string(), date: z.string()}),
  z.strictObject({
    type: z.literal('task'), workflow: z.string(), task: z.string(),
    action: z.enum(['submit', 'verify', 'return', 'reopen']), value: z.string(),
  }),
  z.strictObject({type: z.literal('reset')}),
]);
export const AgentCommandSchema = z.strictObject({
  type: z.literal('agent'), workflow: z.string().max(32), task: z.string().max(32),
});
const text = z.string().trim().min(1);

export const TaskSchema = z.strictObject({
  id: text,
  label: text,
  owner: text,
  required: z.boolean(),
  status: TaskStateSchema,
  evidence: DemoReferenceSchema.nullable(),
  guidance: text.optional(),
}).refine(task => task.status === 'verified' ? task.evidence !== null : task.evidence === null,
  {message: 'Only a verified task may carry evidence.'});
export const WorkflowSchema = z.strictObject({
  id: text,
  employee: text,
  kind: text,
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
export const SeedSchema = z.strictObject({
  synthetic: z.literal(true),
  employees: z.array(EmployeeSchema).min(1),
  workflows: z.array(WorkflowSchema).min(1),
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
    if (!seed.employees.some(employee => employee.id === workflow.employee)) {
      context.addIssue({code: 'custom', path: ['workflows', index, 'employee'], message: 'Unknown synthetic employee.'});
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
  actor: z.unknown().optional(), reason: z.unknown().optional(), agentOutcome: z.unknown().optional(),
});
export const ReviewNoteSchema = z.object({
  submitted: z.unknown().optional(), reason: z.unknown().optional(), agent: z.unknown().optional(),
});
export const NotesSchema = z.record(z.string(), z.unknown());

export type TaskState = z.infer<typeof TaskStateSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type Workflow = z.infer<typeof WorkflowSchema>;
export type Employee = z.infer<typeof EmployeeSchema>;
export type Policy = z.infer<typeof PolicySchema>;
export type Seed = z.infer<typeof SeedSchema>;
export type AuditEntry = z.infer<typeof AuditEntrySchema>;
export type CaseDetails = z.infer<typeof CaseDetailsSchema>;
export type ReturnReason = z.infer<typeof ReturnReasonSchema>;
export type WorkspaceCommand = z.infer<typeof WorkspaceCommandSchema> | z.infer<typeof AgentCommandSchema>;
