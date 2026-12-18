import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ingestAdapterReport, signAdapterPayload, verifyAdapterSignature} from '../src/server/evidence-adapters.ts';
import {newWorkspace} from '../src/web/lib/workspace.ts';
import type {Seed} from '../src/web/lib/domain.ts';

const seed = JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')) as Seed;

test('HMAC adapter signatures verify valid bodies and reject tampering or wrong secrets', () => {
  const body = JSON.stringify({workflow: 'W01', task: 'T3', reference: 'DEMO-PAY-009'});
  const secret = 'local-synthetic-secret';
  const sig = signAdapterPayload(body, secret);
  assert.equal(verifyAdapterSignature(body, sig, secret), true);
  assert.equal(verifyAdapterSignature(body, sig.toUpperCase(), secret), true);
  assert.equal(verifyAdapterSignature(body + ' ', sig, secret), false);
  assert.equal(verifyAdapterSignature(body, sig, 'wrong-secret'), false);
  assert.equal(verifyAdapterSignature(body, 'not-hex', secret), false);
  assert.throws(() => signAdapterPayload(body, ''), /signing secret/);
});

test('ingestAdapterReport transitions tasks only to reported and rejects replays', () => {
  const workspace = newWorkspace(seed);
  const seen = new Set<string>();
  const attempt = '11111111-2222-4333-8444-555555555555';
  const payload = {
    source: 'okta-sandbox',
    workflow: 'W01',
    task: 'T3',
    attempt,
    reference: 'DEMO-PAY-009',
    evidenceKind: 'payroll-ack',
    collectedAt: '2026-12-18T00:00:00.000Z',
  };
  const first = ingestAdapterReport(workspace, payload, seen);
  assert.equal(first.outcome, 'reported');
  seen.add(first.attempt);

  const task = workspace.workflows.find(w => w.id === 'W01')!.tasks.find(t => t.id === 'T3')!;
  assert.equal(task.status, 'reported');
  assert.equal(task.evidence, null);
  assert.equal(workspace.notes['W01/T3']?.submitted, 'DEMO-PAY-009');
  assert.equal(workspace.audit.at(-1)?.actor, 'Adapter (okta-sandbox)');

  const replay = ingestAdapterReport(workspace, {...payload, attempt: attempt.toUpperCase()}, seen);
  assert.equal(replay.outcome, 'replay');

  assert.throws(() => ingestAdapterReport(workspace, {...payload, reference: 'NOT-DEMO'}, seen));
});
