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

export function departmentCard(department: Department, base: string): AgentCard {
  const name = `HuR simulated ${department} agent`;
  const description = 'Reports fixed-rule receipts for synthetic lifecycle tasks.';
  return {
    name, description, version: '1.0.0', provider: undefined,
    supportedInterfaces: [{url: base + rpcPath, protocolBinding: 'JSONRPC', protocolVersion: A2A_PROTOCOL_VERSION, tenant: ''}],
    capabilities: {extensions: []}, securitySchemes: {}, securityRequirements: [], signatures: [],
    defaultInputModes: [mediaType], defaultOutputModes: [mediaType],
    skills: [{
      id: department, name, description, tags: ['synthetic', 'lifecycle'], examples: [],
      inputModes: [mediaType], outputModes: [mediaType], securityRequirements: [],
    }],
  };
}

const cardIdentity = z.object({
  name: z.string(),
  version: z.string(),
  supportedInterfaces: z.tuple([z.object({
    url: z.string(), protocolBinding: z.literal('JSONRPC'), protocolVersion: z.literal(A2A_PROTOCOL_VERSION),
    tenant: z.literal('').optional(),
  })]),
  skills: z.tuple([z.object({id: DepartmentSchema})]),
});
const rpcResult = z.object({
  result: z.object({task: z.object({
    id: z.uuid(),
    contextId: z.uuid(),
    status: z.object({state: z.string().regex(/^TASK_STATE_[A-Z_]+$/)}),
    artifacts: z.array(z.object({
      artifactId: z.uuid(),
      parts: z.array(z.strictObject({data: receiptSchema, mediaType: z.literal(mediaType)})),
    })).optional(),
  })}),
});

async function boundedJson(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Empty agent response.');
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  for (;;) {
    const {value, done} = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    size += value.byteLength;
    if (size > 16_384) {
      await reader.cancel();
      throw new Error('Agent response is too large.');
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

export async function requestAgentReport(
  department: Department, assignment: Assignment, requestId: string, port = agentPorts[department], timeout = 2500,
): Promise<AgentReply> {
  const base = `http://127.0.0.1:${port}`;
  const expected = departmentCard(department, base);
  const signal = AbortSignal.timeout(timeout);
  try {
    const response = await fetch(new URL(AGENT_CARD_PATH, base), {
      signal, redirect: 'error', headers: {[A2A_VERSION_HEADER]: A2A_PROTOCOL_VERSION},
    });
    if (!response.ok) {
      await response.body?.cancel();
      return {outcome: 'unavailable'};
    }
    const card = cardIdentity.safeParse(await boundedJson(response));
    if (!card.success || card.data.name !== expected.name || card.data.version !== expected.version
        || card.data.skills[0].id !== department || card.data.supportedInterfaces[0].url !== base + rpcPath) {
      return {outcome: 'invalid'};
    }

    // Only the pinned loopback endpoint and local card metadata reach the transport.
    const factory = new ClientFactory({transports: [new JsonRpcTransportFactory({
      fetchImpl: async (input, init) => {
        const reply = await fetch(input, {...init, signal, redirect: 'error'});
        if (!reply.ok) {
          await reply.body?.cancel();
          throw new Error('Agent RPC request failed.');
        }
        const json = await boundedJson(reply);
        rpcResult.parse(json);
        return Response.json(json);
      },
    })]});
    const client = await factory.createFromAgentCard(expected);
    const task = await client.sendMessage({
      tenant: '', metadata: undefined, configuration: undefined,
      message: {messageId: requestId, role: Role.ROLE_USER, parts: [dataPart(assignment)],
        contextId: '', taskId: '', metadata: undefined, extensions: [], referenceTaskIds: []},
    });
    if (!('status' in task) || !task.status || !z.uuid().safeParse(task.id).success) return {outcome: 'invalid'};
    const attempt = task.id;
    if (task.status.state !== TaskState.TASK_STATE_COMPLETED) {
      return {outcome: pendingOutcomes.get(task.status.state) ?? 'invalid', attempt};
    }
    const artifact = task.artifacts[0];
    const part = artifact?.parts[0]?.content;
    if (task.artifacts.length !== 1 || artifact?.parts.length !== 1 || part?.$case !== 'data') return {outcome: 'invalid', attempt};
    const receipt = receiptSchema.safeParse(part.value);
    if (!receipt.success || receipt.data.workflow !== assignment.workflow || receipt.data.task !== assignment.task
        || receipt.data.kind !== assignment.kind || receipt.data.department !== department
        || receipt.data.requestId !== requestId || receipt.data.attempt !== attempt) {
      return {outcome: 'invalid', attempt};
    }
    return {outcome: 'reported', receipt: receipt.data};
  } catch (error) {
    if (signal.aborted) return {outcome: 'timeout'};
    if (error instanceof TypeError && error.message === 'fetch failed') return {outcome: 'unavailable'};
    return {outcome: 'invalid'};
  }
}
