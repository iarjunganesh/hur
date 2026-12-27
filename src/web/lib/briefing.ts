import {z} from 'zod';
import {BriefingDraftSchema} from './schemas.ts';

export const BriefingProviderSchema = z.enum(['local', 'nvidia']);
export type BriefingProvider = z.infer<typeof BriefingProviderSchema>;

/** What the reviewer is told about the model before and after a request. */
export const briefingSources: Record<BriefingProvider, {model: string; where: string; hint: string}> = {
  local: {
    model: 'Nemotron 3.5 Bolt E4B',
    where: 'on this computer',
    hint: 'Draft case briefing uses an AI model running on this computer.',
  },
  nvidia: {
    model: 'Nemotron 3.5 Lightning 30B',
    where: 'by NVIDIA’s hosted trial API',
    hint: 'Draft case briefing sends synthetic task details, without names, to NVIDIA’s hosted trial API, which records them.',
  },
};

export const briefingMessages = {
  drafted: 'AI draft ready. Check it against the tasks.',
  auth: 'The model service refused the API key. No briefing was drafted.',
  busy: 'The model service is busy or its rate limit was reached. Try again later.',
  failed: 'The model could not be reached or returned an error. No briefing was drafted.',
  invalid: 'The model’s reply failed HuR’s checks, so it was discarded.',
  unavailable: 'The briefing agent could not be reached. Check the local server.',
  timeout: 'The model took too long. No briefing was drafted.',
} as const;
export type BriefingOutcome = keyof typeof briefingMessages;

const failures = z.enum(['auth', 'busy', 'failed', 'invalid', 'unavailable', 'timeout']);
export const BriefingReplySchema = z.discriminatedUnion('outcome', [
  z.strictObject({outcome: z.literal('drafted'), provider: BriefingProviderSchema, draft: BriefingDraftSchema}),
  z.strictObject({outcome: failures, provider: BriefingProviderSchema}),
]);
export type BriefingReply = z.infer<typeof BriefingReplySchema>;
