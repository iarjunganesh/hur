import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createScopedTaskToken, redeemScopedTaskToken, verifyScopedTaskToken} from '../src/server/scoped-links.ts';
import {newWorkspace} from '../src/web/lib/workspace.ts';
import type {Seed} from '../src/web/lib/domain.ts';

const seed = JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')) as Seed;

test('scoped task tokens verify valid signatures and reject tampering, expiry and bad secrets', () => {
  const secret = 'local-scoped-link-secret';
  const payload = {
    tokenId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    workflow: 'W01',
    task: 'T3',
    owner: 'Payroll',
    expiresAt: '2026-12-20T00:00:00.000Z',
  };
  const token = createScopedTaskToken(payload, secret);
  assert.deepEqual(verifyScopedTaskToken(token, secret, '2026-12-19T00:00:00.000Z'), payload);
  assert.equal(verifyScopedTaskToken(token, secret, '2026-12-20T00:00:00.000Z'), null);
  assert.equal(verifyScopedTaskToken(token, 'wrong-secret', '2026-12-19T00:00:00.000Z'), null);
  assert.equal(verifyScopedTaskToken('tampered.' + token.split('.')[1], secret, '2026-12-19T00:00:00.000Z'), null);
  assert.equal(verifyScopedTaskToken('bad-token', secret, '2026-12-19T00:00:00.000Z'), null);
  assert.throws(() => createScopedTaskToken(payload, ''), /signing secret/);
});

test('redeemScopedTaskToken transitions strictly to reported, enforces owner match and blocks replay', () => {
  const secret = 'local-scoped-link-secret';
  const seen = new Set<string>();
  const workspace = newWorkspace(seed);
  const now = '2026-12-19T00:00:00.000Z';

  const payrollToken = createScopedTaskToken({
    tokenId: '11111111-2222-4333-8444-555555555555',
    workflow: 'W01',
    task: 'T3',
    owner: 'Payroll',
    expiresAt: '2026-12-20T00:00:00.000Z',
  }, secret);

  const ok = redeemScopedTaskToken(workspace, payrollToken, 'DEMO-PAY-777', secret, seen, now);
  assert.equal(ok.outcome, 'reported');
  seen.add(ok.tokenId!);

  const task = workspace.workflows.find(w => w.id === 'W01')!.tasks.find(t => t.id === 'T3')!;
  assert.equal(task.status, 'reported');
  assert.equal(task.evidence, null);
  assert.equal(workspace.notes['W01/T3']?.submitted, 'DEMO-PAY-777');
  assert.equal(workspace.audit.at(-1)?.actor, 'Scoped link (Payroll)');

  const replay = redeemScopedTaskToken(workspace, payrollToken, 'DEMO-PAY-778', secret, seen, now);
  assert.equal(replay.outcome, 'replay');

  const wrongOwnerToken = createScopedTaskToken({
    tokenId: '22222222-3333-4444-8555-666666666666',
    workflow: 'W01',
    task: 'T3',
    owner: 'IT',
    expiresAt: '2026-12-20T00:00:00.000Z',
  }, secret);
  assert.equal(redeemScopedTaskToken(workspace, wrongOwnerToken, 'DEMO-IT-777', secret, seen, now).outcome, 'invalid');
});
