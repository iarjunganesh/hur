import type {Server} from 'node:http';
import {TaskState} from '@a2a-js/sdk';
import {briefingCard, briefingPort} from '../../src/server/briefing-client.ts';
import type {BriefingArtifact} from '../../src/server/briefing-client.ts';
import {draftBriefing} from '../../src/server/briefing-model.ts';
import type {ModelEndpoint, ModelReply} from '../../src/server/briefing-model.ts';
import type {BriefingProvider} from '../../src/web/lib/briefing.ts';
import {BriefingFactsSchema} from '../../src/web/lib/schemas.ts';
import {serveAgent} from './agent-server.ts';

/** A completed task without an artifact is how an A2A agent says its reply was unusable (ADR-008). */
const states: Record<ModelReply['outcome'], TaskState> = {
  drafted: TaskState.TASK_STATE_COMPLETED,
  invalid: TaskState.TASK_STATE_COMPLETED,
  auth: TaskState.TASK_STATE_AUTH_REQUIRED,
  busy: TaskState.TASK_STATE_REJECTED,
  timeout: TaskState.TASK_STATE_CANCELED,
  failed: TaskState.TASK_STATE_FAILED,
};

export function serveBriefingAgent(provider: BriefingProvider, endpoint: ModelEndpoint, port = briefingPort, timeout?: number): Server {
  return serveAgent({
    label: 'Case briefing',
    port,
    card: briefingCard,
    payload: BriefingFactsSchema,
    maxBytes: 16_384,
    requestTimeout: 8000,
    async execute(facts, ids) {
      const reply = await draftBriefing(facts, endpoint, timeout);
      if (reply.outcome !== 'drafted') return {state: states[reply.outcome]};
      const value: BriefingArtifact = {workflow: facts.case, ...ids, provider, draft: reply.draft};
      return {state: states.drafted, artifact: {name: 'AI-drafted case briefing', value}};
    },
  });
}
