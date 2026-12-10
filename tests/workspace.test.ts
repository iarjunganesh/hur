import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {actOnTask, createCase, newWorkspace, restoreWorkspace} from '../src/web/lib/workspace.ts';
import type {Seed} from '../src/web/lib/domain.ts';

const seed = JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')) as Seed;

/** Saved state is untrusted input: tests build it as plain records, malformed on purpose. */
function saved(): Record<string, any> {
  const workspace = newWorkspace(seed);
  createCase(seed, workspace, 'Onboarding', 'E01', '2027-01-15');
  createCase(seed, workspace, 'Offboarding', 'E02', '2027-02-01');
  return JSON.parse(JSON.stringify(workspace));
}
const task = (state: Record<string, any>, workflow: string, id: string): Record<string, any> =>
  state.workflows.find((item: Record<string, any>) => item.id === workflow).tasks.find((item: Record<string, any>) => item.id === id);

test('a saved workspace with two added cases restores them in order', () => {
  const restored = restoreWorkspace(saved(), seed);
  assert.ok(restored);
  assert.deepEqual(restored.cases.map(entry => entry.id), ['W03', 'W04']);
  assert.deepEqual(restored.workflows.map(workflow => workflow.id), ['W01', 'W02', 'W03', 'W04']);
});

test('a verified reference that live verification rejects fails the restore closed', () => {
  const reference = 'NOT-A-DEMO-REFERENCE';
  assert.throws(() => actOnTask(newWorkspace(seed), 'W01', 'T2', 'verify', reference), /synthetic reference/);
  for (const [workflow, id] of [['W01', 'T1'], ['W03', 'T1']] as const) {
    const state = saved();
    Object.assign(task(state, workflow, id), {status: 'verified', evidence: reference});
    assert.equal(restoreWorkspace(state, seed), null, `${workflow} ${id}`);
  }
});

test('a verified reference must be stored in the form live verification stores', () => {
  const state = saved();
  task(state, 'W01', 'T1').evidence = 'demo-hr-001';
  assert.equal(restoreWorkspace(state, seed), null);
  task(state, 'W01', 'T1').evidence = 'DEMO-HR-001';
  assert.ok(restoreWorkspace(state, seed));
});

test('saved cases with an invalid date fail the restore closed', () => {
  for (const date of ['2027-02-30', '15/01/2027', '2027-1-15', 20270115, undefined]) {
    const state = saved();
    state.cases[1].date = date;
    assert.equal(restoreWorkspace(state, seed), null, String(date));
  }
});

test('saved cases with an unknown workflow type or person fail the restore closed', () => {
  for (const change of [{kind: 'Relocation'}, {employee: 'E99'}, {kind: 7}, {employee: null}]) {
    const state = saved();
    Object.assign(state.cases[1], change);
    assert.equal(restoreWorkspace(state, seed), null, JSON.stringify(change));
  }
});

test('a duplicate saved case fails the restore closed', () => {
  const repeated = saved();
  repeated.cases[1] = {...repeated.cases[0], id: 'W04'};
  assert.equal(restoreWorkspace(repeated, seed), null);
  const seeded = saved();
  Object.assign(seeded.cases[0], {kind: seed.workflows[0]!.kind, employee: seed.workflows[0]!.employee});
  assert.equal(restoreWorkspace(seeded, seed), null);
});

test('a saved case whose ID does not match its place fails the restore closed', () => {
  const renamed = saved();
  renamed.cases[1].id = 'W09';
  assert.equal(restoreWorkspace(renamed, seed), null);
  const swapped = saved();
  swapped.cases.reverse();
  assert.equal(restoreWorkspace(swapped, seed), null);
});

test('a malformed or oversized list of saved cases fails the restore closed', () => {
  const entry = (n: number) => ({id: `W${String(n + 3).padStart(2, '0')}`, kind: 'Onboarding', employee: 'E01', date: '2027-01-15'});
  for (const cases of [{}, 'W03', ['W03'], [null], Array.from({length: 101}, (_, n) => entry(n))]) {
    const state = saved();
    state.cases = cases;
    assert.equal(restoreWorkspace(state, seed), null, JSON.stringify(cases).slice(0, 40));
  }
});
