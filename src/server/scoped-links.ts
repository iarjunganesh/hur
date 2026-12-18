import {createHmac, timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {actOnTask} from '../web/lib/workspace.ts';
import type {Workspace} from '../web/lib/workspace.ts';

const identifier = z.string().regex(/^[A-Z][A-Z0-9-]{0,31}$/);

export const ScopedTaskTokenSchema = z.strictObject({
  tokenId: z.uuid(),
  workflow: identifier,
  task: identifier,
  owner: z.string().trim().min(1).max(40),
  expiresAt: z.iso.datetime(),
});
export type ScopedTaskToken = z.infer<typeof ScopedTaskTokenSchema>;

export function createScopedTaskToken(payload: ScopedTaskToken, secret: string): string {
  if (!secret) throw new Error('Scoped token signing secret is required.');
  const parsed = ScopedTaskTokenSchema.parse(payload);
  const body = Buffer.from(JSON.stringify(parsed), 'utf8').toString('base64url');
  const signature = createHmac('sha256', secret).update(body).digest('hex');
  return `${body}.${signature}`;
}

export function verifyScopedTaskToken(
  token: string,
  secret: string,
  nowIso = new Date().toISOString(),
): ScopedTaskToken | null {
  if (!secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, signature] = parts;
  if (!body || !signature || !/^[0-9a-f]{64}$/i.test(signature)) return null;
  const expected = Buffer.from(createHmac('sha256', secret).update(body).digest('hex'), 'hex');
  const provided = Buffer.from(signature.toLowerCase(), 'hex');
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return null;
  try {
    const raw: unknown = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    const parsed = ScopedTaskTokenSchema.safeParse(raw);
    if (!parsed.success) return null;
    const nowMs = Date.parse(nowIso);
    const expMs = Date.parse(parsed.data.expiresAt);
    if (!Number.isFinite(nowMs) || !Number.isFinite(expMs) || expMs <= nowMs) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export type ScopedRedemptionResult =
  | {outcome: 'reported'; tokenId: string; payload: ScopedTaskToken}
  | {outcome: 'replay'; tokenId: string}
  | {outcome: 'invalid'; tokenId?: string};

/**
 * Redeems an expiring single-task stakeholder link token.
 * Enforces owner match and replay rejection, and moves the task strictly to `reported`, never `verified`.
 */
export function redeemScopedTaskToken(
  workspace: Workspace,
  token: string,
  reference: string,
  secret: string,
  seenTokenIds: ReadonlySet<string>,
  nowIso = new Date().toISOString(),
): ScopedRedemptionResult {
  const payload = verifyScopedTaskToken(token, secret, nowIso);
  if (!payload) return {outcome: 'invalid'};
  const tokenId = payload.tokenId.toLowerCase();
  if (seenTokenIds.has(tokenId)) return {outcome: 'replay', tokenId};
  const workflow = workspace.workflows.find(item => item.id === payload.workflow);
  const task = workflow?.tasks.find(item => item.id === payload.task);
  if (!workflow || !task || task.owner !== payload.owner) return {outcome: 'invalid', tokenId};
  actOnTask(workspace, payload.workflow, payload.task, 'submit', reference);
  const latest = workspace.audit.at(-1);
  if (latest) latest.actor = `Scoped link (${payload.owner})`;
  return {outcome: 'reported', tokenId, payload};
}
