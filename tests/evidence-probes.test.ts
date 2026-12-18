import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {listProbeDefinitions, runReadOnlyProbe} from '../src/server/evidence-probes.ts';
import {ingestAdapterReport} from '../src/server/evidence-adapters.ts';
import {newWorkspace} from '../src/web/lib/workspace.ts';
import type {Seed} from '../src/web/lib/domain.ts';

const seed = JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')) as Seed;

test('read-only probe registry covers all five operational departments and feeds ingestAdapterReport as reported only', () => {
  const defs = listProbeDefinitions();
  assert.deepEqual(defs.map(d => d.department), ['IT', 'Payroll', 'Operations', 'Security', 'Finance']);
  assert.ok(defs.every(d => d.mode === 'read-only'));

  const workspace = newWorkspace(seed);
  const seen = new Set<string>();
  const probePayload = runReadOnlyProbe({
    department: 'Payroll',
    workflow: 'W01',
    task: 'T3',
    attempt: '33333333-4444-4555-8666-777777777777',
    collectedAt: '2026-12-18T01:00:00.000Z',
  });
  assert.equal(probePayload.source, 'payroll-ack-probe');
  assert.match(probePayload.reference, /^DEMO-PAY-W01-T3-33333333$/);

  const ingested = ingestAdapterReport(workspace, probePayload, seen);
  assert.equal(ingested.outcome, 'reported');
  const task = workspace.workflows.find(w => w.id === 'W01')!.tasks.find(t => t.id === 'T3')!;
  assert.equal(task.status, 'reported');
  assert.equal(task.evidence, null);

  for (const dept of ['IT', 'Operations', 'Security', 'Finance'] as const) {
    const out = runReadOnlyProbe({
      department: dept,
      workflow: 'W02',
      task: 'T8',
      attempt: '44444444-5555-4666-8777-888888888888',
      collectedAt: '2026-12-18T01:00:00.000Z',
    });
    assert.match(out.reference, /^DEMO-/);
  }
});
