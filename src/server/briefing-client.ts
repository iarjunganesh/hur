import type {AgentCard} from '@a2a-js/sdk';
import {z} from 'zod';
import {BriefingProviderSchema} from '../web/lib/briefing.ts';
import type {BriefingOutcome, BriefingProvider, BriefingReply} from '../web/lib/briefing.ts';
import type {AgentOutcome} from '../web/lib/department-agents.ts';
import {checkBriefing} from '../web/lib/domain.ts';
import {BriefingDraftSchema, BriefingFactsSchema} from '../web/lib/schemas.ts';
import type {BriefingFacts} from '../web/lib/schemas.ts';
import {buildA2ACard, sendA2ADataRequest} from './department-client.ts';

export const briefingPort = 4316;
export const BriefingArtifactSchema = z.strictObject({
  workflow: z.string().max(32),
  requestId: z.uuid(),
  attempt: z.uuid(),
  provider: BriefingProviderSchema,
  draft: BriefingDraftSchema,
});
export type BriefingArtifact = z.infer<typeof BriefingArtifactSchema>;

export function briefingCard(base: string): AgentCard {
  return buildA2ACard({
    id: 'Briefing',
    name: 'HuR Case briefing agent',
    description: 'Drafts a short AI summary of synthetic case facts for the HR reviewer. It cannot change or verify a task.',
    base,
    tags: ['synthetic', 'lifecycle', 'generated-text'],
  });
}

const outcomes: Record<Exclude<AgentOutcome, 'reported' | 'replay'>, Exclude<BriefingOutcome, 'drafted'>> = {
  auth: 'auth', rejected: 'busy', canceled: 'timeout', timeout: 'timeout', unavailable: 'unavailable',
  invalid: 'invalid', failed: 'failed', working: 'failed', input: 'failed',
};

export async function requestBriefing(
  facts: BriefingFacts,
  provider: BriefingProvider,
  requestId: string,
  port = briefingPort,
  timeout = 30_000,
): Promise<BriefingReply> {
  const base = `http://127.0.0.1:${port}`;
  const result = await sendA2ADataRequest({
    expectedCard: briefingCard(base),
    skillId: 'Briefing',
    base,
    payload: BriefingFactsSchema.parse(facts),
    requestId,
    artifactSchema: BriefingArtifactSchema,
    timeout,
    maxBytes: 16_384,
    label: 'Briefing',
  });
  if (result.outcome !== 'completed') return {outcome: outcomes[result.outcome], provider};
  const artifact = result.value;
  const draft = checkBriefing(facts, artifact.draft);
  if (!draft || artifact.workflow !== facts.case || artifact.provider !== provider
      || artifact.requestId !== requestId || artifact.attempt !== result.attempt) {
    return {outcome: 'invalid', provider};
  }
  return {outcome: 'drafted', provider, draft};
}
