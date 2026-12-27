import {z} from 'zod';
import {checkBriefing} from '../web/lib/domain.ts';
import {BRIEFING_MAX_SENTENCES} from '../web/lib/schemas.ts';
import type {BriefingDraft, BriefingFacts} from '../web/lib/schemas.ts';
import type {BriefingProvider} from '../web/lib/briefing.ts';
import {boundedJson} from './department-client.ts';

export interface ModelEndpoint {url: string; model: string; apiKey?: string}
export type ModelReply = {outcome: 'drafted'; draft: BriefingDraft}
  | {outcome: 'auth' | 'busy' | 'failed' | 'invalid' | 'timeout'};

/** Fixed endpoints: configuration can choose a provider, never a host. */
export const modelEndpoints: Record<BriefingProvider, Omit<ModelEndpoint, 'apiKey'>> = {
  local: {url: 'http://127.0.0.1:8080/v1/chat/completions', model: 'nemotron-3.5-bolt-e4b'},
  nvidia: {url: 'https://integrate.api.nvidia.com/v1/chat/completions', model: 'nvidia/nemotron-3.5-lightning-30b-a3b'},
};

const instructions = [
  `Write a briefing for the HR reviewer in one to ${BRIEFING_MAX_SENTENCES} short English sentences.`,
  'Use only the JSON facts. "case" identifies a case file, not a person. "owner" is the team responsible for a task.',
  'Status "pending" means no evidence yet, "reported" means evidence awaits HR review, and "verified" means HR accepted it. Reported is not verified.',
  '"waitingOn" lists tasks that must be verified first; the dependency runs one way. "disputed" means earlier evidence was challenged.',
  '"returnReason" means HR sent the task back, so its owner must act next; it is not awaiting review.',
  'Only tasks with "required": true can block closure. When all of them are verified, say the case is ready to close.',
  '"groups" sorts the task IDs by state. Follow it exactly: a task in "awaitingReview" has been reported and is not pending.',
  'Lead with what blocks closure. List in "tasks" the ID of every task a sentence is about.',
  'Do not guess, give advice, judge people or say what the reviewer should decide.',
].join('\n');

/** Small models misread long task lists, so HuR sorts the task IDs by state for them. */
export function groupTasks(facts: BriefingFacts): Record<string, string[]> {
  const ids = (match: (task: BriefingFacts['tasks'][number]) => boolean) => facts.tasks.filter(match).map(task => task.id);
  return {
    verified: ids(task => task.status === 'verified'),
    awaitingReview: ids(task => task.status === 'reported'),
    returnedToOwner: ids(task => task.status === 'pending' && task.returnReason !== null),
    waitingOnOtherTasks: ids(task => task.status === 'pending' && task.waitingOn.length > 0),
    noEvidenceYet: ids(task => task.status === 'pending' && task.returnReason === null && task.waitingOn.length === 0),
    optional: ids(task => !task.required),
  };
}

function responseFormat(facts: BriefingFacts) {
  return {type: 'json_schema', json_schema: {name: 'briefing', strict: true, schema: {
    type: 'object', additionalProperties: false, required: ['sentences'],
    properties: {sentences: {type: 'array', minItems: 1, maxItems: BRIEFING_MAX_SENTENCES, items: {
      type: 'object', additionalProperties: false, required: ['text', 'tasks'],
      properties: {
        text: {type: 'string'},
        tasks: {type: 'array', minItems: 1, items: {type: 'string', enum: facts.tasks.map(task => task.id)}},
      },
    }}},
  }}};
}

const completionSchema = z.object({
  choices: z.tuple([z.object({finish_reason: z.literal('stop'), message: z.object({content: z.string()})})]),
});

/** One bounded model call. Upstream bodies and headers never reach the caller, logs or errors. */
export async function draftBriefing(facts: BriefingFacts, endpoint: ModelEndpoint, timeout = 25_000): Promise<ModelReply> {
  const signal = AbortSignal.timeout(timeout);
  let body: unknown;
  try {
    const response = await fetch(endpoint.url, {
      method: 'POST',
      signal,
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        ...(endpoint.apiKey ? {Authorization: `Bearer ${endpoint.apiKey}`} : {}),
      },
      body: JSON.stringify({
        model: endpoint.model,
        messages: [{role: 'system', content: instructions}, {role: 'user', content: JSON.stringify({...facts, groups: groupTasks(facts)})}],
        temperature: 0,
        max_tokens: 700,
        stream: false,
        chat_template_kwargs: {enable_thinking: false},
        response_format: responseFormat(facts),
      }),
    });
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 401 || response.status === 403) return {outcome: 'auth'};
      return {outcome: response.status === 429 || response.status === 503 ? 'busy' : 'failed'};
    }
    body = await boundedJson(response, 65_536, 'Model');
  } catch (error) {
    if (signal.aborted) return {outcome: 'timeout'};
    return {outcome: error instanceof TypeError ? 'failed' : 'invalid'};
  }
  const completion = completionSchema.safeParse(body);
  if (!completion.success) return {outcome: 'invalid'};
  try {
    const draft = checkBriefing(facts, JSON.parse(completion.data.choices[0].message.content));
    return draft ? {outcome: 'drafted', draft} : {outcome: 'invalid'};
  } catch {
    return {outcome: 'invalid'};
  }
}
