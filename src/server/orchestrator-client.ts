import type {AgentCard} from '@a2a-js/sdk';
import {z} from 'zod';
import type {AgentOutcome, Department} from '../web/lib/department-agents.ts';
import {DepartmentSchema} from '../web/lib/department-agents.ts';
import {buildA2ACard, receiptSchema, sendA2ADataRequest} from './department-client.ts';
import type {Receipt} from './department-client.ts';

export const orchestratorPort = 4310;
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
  return buildA2ACard({
    id: 'Orchestrator',
    name: 'HuR simulated Orchestrator agent',
    description: 'Dispatches eligible unblocked department tasks over A2A and returns synthetic receipts for HR review.',
    base,
    tags: ['synthetic', 'lifecycle', 'orchestration'],
  });
}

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
  const result = await sendA2ADataRequest({
    expectedCard: orchestratorCard(base),
    skillId: 'Orchestrator',
    base,
    payload: parsedAssignment,
    requestId,
    artifactSchema: OrchestrationArtifactSchema,
    timeout,
    maxBytes: 65_536,
    label: 'Orchestrator',
  });
  if (result.outcome !== 'completed') return result;
  if (!validateArtifactTargets(result.value, parsedAssignment, requestId, result.attempt)) {
    return {outcome: 'invalid', attempt: result.attempt};
  }
  return {outcome: 'completed', artifact: result.value};
}

export type OrchestratedDepartment = Department;
