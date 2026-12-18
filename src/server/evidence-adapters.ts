import {createHmac, timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {DemoReferenceSchema, EvidenceKindSchema} from '../web/lib/schemas.ts';
import {actOnTask} from '../web/lib/workspace.ts';
import type {Workspace} from '../web/lib/workspace.ts';

const identifier = z.string().regex(/^[A-Z][A-Z0-9-]{0,31}$/);

export const EvidenceIntakePayloadSchema = z.strictObject({
  source: z.string().trim().min(1).max(40),
  workflow: identifier,
  task: identifier,
  attempt: z.uuid(),
  reference: DemoReferenceSchema,
  evidenceKind: EvidenceKindSchema.optional(),
  collectedAt: z.iso.datetime(),
});

export type EvidenceIntakePayload = z.infer<typeof EvidenceIntakePayloadSchema>;

export function signAdapterPayload(body: string, secret: string): string {
  if (!secret) throw new Error('Adapter signing secret is required.');
  return createHmac('sha256', secret).update(body).digest('hex');
}

export function verifyAdapterSignature(body: string, signature: string, secret: string): boolean {
  if (!secret || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = Buffer.from(signAdapterPayload(body, secret), 'hex');
  const provided = Buffer.from(signature.toLowerCase(), 'hex');
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

/**
 * Ingests a signed external-system report into the workspace.
 * Enforces replay rejection by attempt UUID and transitions tasks strictly to `reported`, never `verified`.
 */
export function ingestAdapterReport(
  workspace: Workspace,
  rawPayload: unknown,
  seenAttempts: ReadonlySet<string>,
): {outcome: 'reported' | 'replay'; attempt: string} {
  const payload = EvidenceIntakePayloadSchema.parse(rawPayload);
  const attempt = payload.attempt.toLowerCase();
  if (seenAttempts.has(attempt)) return {outcome: 'replay', attempt};
  actOnTask(workspace, payload.workflow, payload.task, 'submit', payload.reference);
  const latest = workspace.audit.at(-1);
  if (latest) latest.actor = `Adapter (${payload.source})`;
  return {outcome: 'reported', attempt};
}
