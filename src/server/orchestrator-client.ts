import {A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER, AGENT_CARD_PATH, Role, TaskState} from '@a2a-js/sdk';
import type {AgentCard} from '@a2a-js/sdk';
import {ClientFactory, JsonRpcTransportFactory} from '@a2a-js/sdk/client';
import {z} from 'zod';
import type {AgentOutcome, Department} from '../web/lib/department-agents.ts';
import {DepartmentSchema} from '../web/lib/department-agents.ts';
import {dataPart, receiptSchema, rpcPath} from './department-client.ts';
import type {Receipt} from './department-client.ts';

export const orchestratorPort = 4310;
const mediaType = 'application/json';
const identifier = z.string().regex(/^[A-Z][A-Z0-9-]{0,31}$/);

export const OrchestrationTargetSchema = z.strictObject({
  task: identifier,
  department: DepartmentSchema,
});
export const OrchestrationAssignmentSchema = z.strictObject({
  workflow: identifier,
  kind: z.enum(['Onboarding', 'Offboarding', 'Role change', 'HR operational case']),
  targets: z.array(OrchestrationTargetSchema).min(1).max(20),
});
export type OrchestrationAssignment = z.infer<typeof OrchestrationAssignmentSchema>;

export const OrchestrationItemResultSchema = z.discriminatedUnion('outcome', [
  z.strictObject({
    outcome: z.literal('reported'),
    task: identifier,
    department: DepartmentSchema,
    receipt: receiptSchema,
  }),
  z.strictObject({
    outcome: z.enum(['working', 'input', 'auth', 'failed', 'rejected', 'canceled', 'invalid', 'unavailable', 'timeout']),
    task: identifier,
    department: DepartmentSchema,
    attempt: z.uuid().optional(),
  }),
]);
export type OrchestrationItemResult = z.infer<typeof OrchestrationItemResultSchema>;

export const OrchestrationArtifactSchema = z.strictObject({
  workflow: identifier,
  kind: z.enum(['Onboarding', 'Offboarding', 'Role change', 'HR operational case']),
  requestId: z.uuid(),
  attempt: z.uuid(),
  results: z.array(OrchestrationItemResultSchema).min(1),
});
export type OrchestrationArtifact = z.infer<typeof OrchestrationArtifactSchema>;

export type OrchestrationReply =
  | {outcome: 'completed'; artifact: OrchestrationArtifact}
  | {outcome: Exclude<AgentOutcome, 'reported' | 'replay'>; attempt?: string};

export function orchestratorCard(base: string): AgentCard {
  const name = 'HuR simulated Orchestrator agent';
  const description = 'Dispatches eligible unblocked department tasks over A2A and returns synthetic receipts for HR review.';
  return {
    name, description, version: '1.0.0', provider: undefined,
    supportedInterfaces: [{url: base + rpcPath, protocolBinding: 'JSONRPC', protocolVersion: A2A_PROTOCOL_VERSION, tenant: ''}],
    capabilities: {extensions: []}, securitySchemes: {}, securityRequirements: [], signatures: [],
    defaultInputModes: [mediaType], defaultOutputModes: [mediaType],
    skills: [{
      id: 'Orchestrator', name, description, tags: ['synthetic', 'lifecycle', 'orchestration'], examples: [],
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
  skills: z.tuple([z.object({id: z.literal('Orchestrator')})]),
});

const rpcResult = z.object({
  result: z.object({task: z.object({
    id: z.uuid(),
    contextId: z.uuid(),
    status: z.object({state: z.string().regex(/^TASK_STATE_[A-Z_]+$/)}),
    artifacts: z.array(z.object({
      artifactId: z.uuid(),
      parts: z.array(z.strictObject({data: OrchestrationArtifactSchema, mediaType: z.literal(mediaType)})),
    })).optional(),
  })}),
});

async function boundedJson(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Empty orchestrator response.');
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  for (;;) {
    const {value, done} = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    size += value.byteLength;
    if (size > 65_536) {
      await reader.cancel();
      throw new Error('Orchestrator response is too large.');
    }
    text += decoder.decode(value, {stream: true});
  }
}

const pendingOutcomes = new Map<TaskState, Exclude<OrchestrationReply['outcome'], 'completed'>>([
  [TaskState.TASK_STATE_SUBMITTED, 'working'],
  [TaskState.TASK_STATE_WORKING, 'working'],
  [TaskState.TASK_STATE_INPUT_REQUIRED, 'input'],
  [TaskState.TASK_STATE_AUTH_REQUIRED, 'auth'],
  [TaskState.TASK_STATE_FAILED, 'failed'],
  [TaskState.TASK_STATE_REJECTED, 'rejected'],
  [TaskState.TASK_STATE_CANCELED, 'canceled'],
]);

function validateArtifactTargets(
  artifact: OrchestrationArtifact,
  assignment: OrchestrationAssignment,
  requestId: string,
  attempt: string,
): boolean {
  if (artifact.workflow !== assignment.workflow || artifact.kind !== assignment.kind
      || artifact.requestId !== requestId || artifact.attempt !== attempt) {
    return false;
  }
  if (artifact.results.length !== assignment.targets.length) return false;
  const expected = new Set(assignment.targets.map(target => `${target.task}:${target.department}`));
  const seen = new Set<string>();
  for (const item of artifact.results) {
    const key = `${item.task}:${item.department}`;
    if (!expected.has(key) || seen.has(key)) return false;
    seen.add(key);
    if (item.outcome === 'reported') {
      const receipt: Receipt = item.receipt;
      if (receipt.workflow !== assignment.workflow || receipt.kind !== assignment.kind
          || receipt.task !== item.task || receipt.department !== item.department) {
        return false;
      }
    }
  }
  return seen.size === expected.size;
}

export async function requestCaseOrchestration(
  assignment: OrchestrationAssignment,
  requestId: string,
  port = orchestratorPort,
  timeout = 5000,
): Promise<OrchestrationReply> {
  const parsedAssignment = OrchestrationAssignmentSchema.parse(assignment);
  const base = `http://127.0.0.1:${port}`;
  const expected = orchestratorCard(base);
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
        || card.data.supportedInterfaces[0].url !== base + rpcPath) {
      return {outcome: 'invalid'};
    }

    const factory = new ClientFactory({transports: [new JsonRpcTransportFactory({
      fetchImpl: async (input, init) => {
        const reply = await fetch(input, {...init, signal, redirect: 'error'});
        if (!reply.ok) {
          await reply.body?.cancel();
          throw new Error('Orchestrator RPC request failed.');
        }
        const json = await boundedJson(reply);
        rpcResult.parse(json);
        return Response.json(json);
      },
    })]});
    const client = await factory.createFromAgentCard(expected);
    const task = await client.sendMessage({
      tenant: '', metadata: undefined, configuration: undefined,
      message: {messageId: requestId, role: Role.ROLE_USER, parts: [dataPart(parsedAssignment)],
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
    const parsedArtifact = OrchestrationArtifactSchema.safeParse(part.value);
    if (!parsedArtifact.success || !validateArtifactTargets(parsedArtifact.data, parsedAssignment, requestId, attempt)) {
      return {outcome: 'invalid', attempt};
    }
    return {outcome: 'completed', artifact: parsedArtifact.data};
  } catch (error) {
    if (signal.aborted) return {outcome: 'timeout'};
    if (error instanceof TypeError && error.message === 'fetch failed') return {outcome: 'unavailable'};
    return {outcome: 'invalid'};
  }
}

export type OrchestratedDepartment = Department;
