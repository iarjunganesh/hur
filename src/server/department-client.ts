import {A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER, AGENT_CARD_PATH, Role, TaskState} from '@a2a-js/sdk';
import type {AgentCard, Part} from '@a2a-js/sdk';
import {ClientFactory, JsonRpcTransportFactory} from '@a2a-js/sdk/client';
import {z} from 'zod';
import {DepartmentSchema} from '../web/lib/department-agents.ts';
import type {AgentOutcome, Department} from '../web/lib/department-agents.ts';
import {DemoReferenceSchema} from '../web/lib/schemas.ts';

export const agentPorts = {
  IT: 4311,
  Payroll: 4312,
  Operations: 4313,
  Security: 4314,
  Finance: 4315,
} satisfies Record<Department, number>;
export const departments = DepartmentSchema.options;
export const rpcPath = '/rpc';
const mediaType = 'application/json';
const identifier = z.string().regex(/^[A-Z][A-Z0-9-]{0,31}$/);
export const AssignmentSchema = z.strictObject({
  workflow: identifier,
  task: identifier,
  kind: z.enum(['Onboarding', 'Offboarding', 'Role change', 'HR operational case']),
});
export type Assignment = z.infer<typeof AssignmentSchema>;
export const receiptSchema = AssignmentSchema.extend({
  department: DepartmentSchema,
  requestId: z.uuid(),
  attempt: z.uuid(),
  reference: DemoReferenceSchema,
});
export type Receipt = z.infer<typeof receiptSchema>;
export type AgentReply = {outcome: 'reported'; receipt: Receipt}
  | {outcome: Exclude<AgentOutcome, 'reported' | 'replay'>; attempt?: string};

export function dataPart(value: unknown): Part {
  return {content: {$case: 'data', value}, mediaType, filename: '', metadata: undefined};
}

export function buildA2ACard(opts: {
  id: string;
  name: string;
  description: string;
  base: string;
  tags: string[];
}): AgentCard {
  return {
    name: opts.name,
    description: opts.description,
    version: '1.0.0',
    provider: undefined,
    supportedInterfaces: [{url: opts.base + rpcPath, protocolBinding: 'JSONRPC', protocolVersion: A2A_PROTOCOL_VERSION, tenant: ''}],
    capabilities: {extensions: []},
    securitySchemes: {},
    securityRequirements: [],
    signatures: [],
    defaultInputModes: [mediaType],
    defaultOutputModes: [mediaType],
    skills: [{
      id: opts.id,
      name: opts.name,
      description: opts.description,
      tags: opts.tags,
      examples: [],
      inputModes: [mediaType],
      outputModes: [mediaType],
      securityRequirements: [],
    }],
  };
}

export function departmentCard(department: Department, base: string): AgentCard {
  return buildA2ACard({
    id: department,
    name: `HuR simulated ${department} agent`,
    description: 'Reports fixed-rule receipts for synthetic lifecycle tasks.',
    base,
    tags: ['synthetic', 'lifecycle'],
  });
}

function createCardIdentity(skillIdSchema: z.ZodType<string>) {
  return z.object({
    name: z.string(),
    version: z.string(),
    supportedInterfaces: z.tuple([z.object({
      url: z.string(),
      protocolBinding: z.literal('JSONRPC'),
      protocolVersion: z.literal(A2A_PROTOCOL_VERSION),
      tenant: z.literal('').optional(),
    })]),
    skills: z.tuple([z.object({id: skillIdSchema})]),
  });
}

function createRpcResult<T>(artifactSchema: z.ZodType<T>) {
  return z.object({
    result: z.object({task: z.object({
      id: z.uuid(),
      contextId: z.uuid(),
      status: z.object({state: z.string().regex(/^TASK_STATE_[A-Z_]+$/)}),
      artifacts: z.array(z.object({
        artifactId: z.uuid(),
        parts: z.array(z.strictObject({data: artifactSchema, mediaType: z.literal(mediaType)})),
      })).optional(),
    })}),
  });
}

export async function boundedJson(response: Response, maxBytes: number, label: string): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error(`Empty ${label} response.`);
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  for (;;) {
    const {value, done} = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error(`${label} response is too large.`);
    }
    text += decoder.decode(value, {stream: true});
  }
}

const pendingOutcomes = new Map<TaskState, Exclude<AgentReply['outcome'], 'reported'>>([
  [TaskState.TASK_STATE_SUBMITTED, 'working'],
  [TaskState.TASK_STATE_WORKING, 'working'],
  [TaskState.TASK_STATE_INPUT_REQUIRED, 'input'],
  [TaskState.TASK_STATE_AUTH_REQUIRED, 'auth'],
  [TaskState.TASK_STATE_FAILED, 'failed'],
  [TaskState.TASK_STATE_REJECTED, 'rejected'],
  [TaskState.TASK_STATE_CANCELED, 'canceled'],
]);

export type A2ADataResult<T> =
  | {outcome: 'completed'; value: T; attempt: string}
  | {outcome: Exclude<AgentOutcome, 'reported' | 'replay'>; attempt?: string};

/** Shared bounded loopback A2A 1.0 JSON-RPC exchange with card identity and artifact schema validation. */
export async function sendA2ADataRequest<T>(opts: {
  expectedCard: AgentCard;
  skillId: string;
  base: string;
  payload: unknown;
  requestId: string;
  artifactSchema: z.ZodType<T>;
  timeout: number;
  maxBytes: number;
  label: string;
}): Promise<A2ADataResult<T>> {
  const signal = AbortSignal.timeout(opts.timeout);
  try {
    const response = await fetch(new URL(AGENT_CARD_PATH, opts.base), {
      signal,
      redirect: 'error',
      headers: {[A2A_VERSION_HEADER]: A2A_PROTOCOL_VERSION},
    });
    if (!response.ok) {
      await response.body?.cancel();
      return {outcome: 'unavailable'};
    }
    const card = createCardIdentity(z.literal(opts.skillId)).safeParse(await boundedJson(response, opts.maxBytes, opts.label));
    if (!card.success || card.data.name !== opts.expectedCard.name
        || card.data.version !== opts.expectedCard.version
        || card.data.supportedInterfaces[0].url !== opts.base + rpcPath) {
      return {outcome: 'invalid'};
    }

    // Only the pinned loopback endpoint and local card metadata reach the transport.
    const rpcResult = createRpcResult(opts.artifactSchema);
    const factory = new ClientFactory({transports: [new JsonRpcTransportFactory({
      fetchImpl: async (input, init) => {
        const reply = await fetch(input, {...init, signal, redirect: 'error'});
        if (!reply.ok) {
          await reply.body?.cancel();
          throw new Error(`${opts.label} RPC request failed.`);
        }
        const json = await boundedJson(reply, opts.maxBytes, opts.label);
        rpcResult.parse(json);
        return Response.json(json);
      },
    })]});
    const client = await factory.createFromAgentCard(opts.expectedCard);
    const task = await client.sendMessage({
      tenant: '',
      metadata: undefined,
      configuration: undefined,
      message: {
        messageId: opts.requestId,
        role: Role.ROLE_USER,
        parts: [dataPart(opts.payload)],
        contextId: '',
        taskId: '',
        metadata: undefined,
        extensions: [],
        referenceTaskIds: [],
      },
    });
    if (!('status' in task) || !task.status || !z.uuid().safeParse(task.id).success) return {outcome: 'invalid'};
    const attempt = task.id;
    if (task.status.state !== TaskState.TASK_STATE_COMPLETED) {
      return {outcome: pendingOutcomes.get(task.status.state) ?? 'invalid', attempt};
    }
    const artifact = task.artifacts[0];
    const part = artifact?.parts[0]?.content;
    if (task.artifacts.length !== 1 || artifact?.parts.length !== 1 || part?.$case !== 'data') {
      return {outcome: 'invalid', attempt};
    }
    const parsed = opts.artifactSchema.safeParse(part.value);
    if (!parsed.success) return {outcome: 'invalid', attempt};
    return {outcome: 'completed', value: parsed.data, attempt};
  } catch (error) {
    if (signal.aborted) return {outcome: 'timeout'};
    if (error instanceof TypeError && error.message === 'fetch failed') return {outcome: 'unavailable'};
    return {outcome: 'invalid'};
  }
}

export async function requestAgentReport(
  department: Department,
  assignment: Assignment,
  requestId: string,
  port = agentPorts[department],
  timeout = 2500,
): Promise<AgentReply> {
  const base = `http://127.0.0.1:${port}`;
  const result = await sendA2ADataRequest({
    expectedCard: departmentCard(department, base),
    skillId: department,
    base,
    payload: assignment,
    requestId,
    artifactSchema: receiptSchema,
    timeout,
    maxBytes: 16_384,
    label: 'Agent',
  });
  if (result.outcome !== 'completed') return result;
  const receipt = result.value;
  if (receipt.workflow !== assignment.workflow || receipt.task !== assignment.task
      || receipt.kind !== assignment.kind || receipt.department !== department
      || receipt.requestId !== requestId || receipt.attempt !== result.attempt) {
    return {outcome: 'invalid', attempt: result.attempt};
  }
  return {outcome: 'reported', receipt};
}
