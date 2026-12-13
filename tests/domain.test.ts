import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getSimplePaths} from '@xstate/graph';
import {getNextSnapshot} from 'xstate';
import {workflowStatus, transitionTask, metrics, lexicalSearch, tokenize, dot, restoreWorkflows, restoreAudit, AUDIT_LIMIT, EVIDENCE_MAX_LENGTH} from '../src/web/lib/domain.ts';
import type {Seed, Workflow} from '../src/web/lib/domain.ts';
import {taskMachine} from '../src/web/lib/task-machine.ts';
import type {TaskEvent} from '../src/web/lib/task-machine.ts';

const seed = JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')) as Seed;
const w = (): Workflow => structuredClone(seed.workflows[0]!);
/** Saved state is untrusted input: tests build it as plain records, malformed on purpose. */
const saved = (): Array<Record<string, any>> => structuredClone(seed.workflows);

test('reported task is not independently complete', () => assert.equal(workflowStatus(w()), 'review'));
test('nothing reported or verified is pending', () => assert.equal(workflowStatus({tasks: [{required: true, status: 'pending'}]}), 'pending'));
test('optional tasks do not count towards completion', () => assert.equal(workflowStatus({tasks: [{required: false, status: 'verified', evidence: 'X'}]}), 'blocked'));
test('missing evidence blocks verified transition', () => assert.throws(() => transitionTask(w(), 'T2', 'verified', ' '), /Evidence/));
test('overlong evidence is refused', () => assert.throws(() => transitionTask(w(), 'T2', 'verified', 'E'.repeat(EVIDENCE_MAX_LENGTH + 1)), /at most/));
test('pending task cannot bypass reported status', () => assert.throws(() => transitionTask(w(), 'T3', 'verified', 'DEMO'), /Report/));
test('all required evidence yields complete and original stays unchanged', () => {
  let x = w();
  x = transitionTask(x, 'T2', 'verified', ' DEMO-2 ');
  assert.equal(x.tasks[1]!.evidence, 'DEMO-2');
  x = transitionTask(x, 'T3', 'reported');
  x = transitionTask(x, 'T3', 'verified', 'DEMO-3');
  assert.equal(workflowStatus(x), 'review');
  x = transitionTask(x, 'T5', 'reported');
  x = transitionTask(x, 'T5', 'verified', 'DEMO-5');
  assert.equal(workflowStatus(x), 'complete');
  assert.equal(workflowStatus(w()), 'review');
  const reopened = transitionTask(x, 'T3', 'pending');
  assert.equal(workflowStatus(reopened), 'review');
  assert.equal(reopened.tasks[2]!.evidence, null);
});
test('malformed verified status with no evidence fails closed', () => assert.notEqual(workflowStatus({tasks: [{required: true, status: 'verified', evidence: null}]}), 'complete'));
test('empty workflow fails closed', () => assert.equal(workflowStatus({tasks: []}), 'blocked'));
test('unknown task and invalid state rejected', () => {
  assert.throws(() => transitionTask(w(), 'no', 'pending'), /Unknown task/);
  assert.throws(() => transitionTask(w(), 'T2', 'bad'), /Invalid task status/);
});

test('generated task-machine paths match domain transitions from every saved task state', () => {
  const events: TaskEvent[] = [{type: 'REPORT'}, {type: 'VERIFY', evidence: 'DEMO-IT-007'}, {type: 'RESET'}];
  const visited = new Set<string>();
  for (const initial of ['pending', 'reported', 'verified'] as const) {
    const evidence = initial === 'verified' ? 'DEMO-BASE' : null;
    const fromState = taskMachine.resolveState({value: initial, context: {evidence}});
    const paths = getSimplePaths(taskMachine, {events, fromState});
    assert.ok(paths.length > 0);
    for (const path of paths) {
      let workflow = w();
      workflow.tasks[1] = {...workflow.tasks[1]!, status: initial, evidence};
      for (const step of path.steps.slice(1)) {
        const before = workflow.tasks[1]!.status;
        switch (step.event.type) {
          case 'REPORT':
            workflow = transitionTask(workflow, 'T2', 'reported');
            break;
          case 'VERIFY':
            workflow = transitionTask(workflow, 'T2', 'verified', step.event.evidence);
            break;
          case 'RESET':
            workflow = transitionTask(workflow, 'T2', 'pending');
            break;
        }
        const task = workflow.tasks[1]!;
        visited.add(`${before}:${step.event.type}:${task.status}`);
        assert.equal(task.status, step.state.value);
        assert.equal(task.evidence, step.state.context.evidence);
      }
    }
  }
  assert.deepEqual([...visited].sort((a, b) => a.localeCompare(b)), [
    'pending:REPORT:reported', 'reported:RESET:pending', 'reported:VERIFY:verified',
    'verified:REPORT:reported', 'verified:RESET:pending',
  ]);
});

test('machine verification requires a prior report and evidence within the boundary', () => {
  const reported = taskMachine.resolveState({value: 'reported', context: {evidence: null}});
  for (const evidence of [null, '', ' ', 'E'.repeat(EVIDENCE_MAX_LENGTH + 1)]) {
    const event: TaskEvent = {type: 'VERIFY', evidence};
    assert.equal(reported.can(event), false);
    assert.equal(getNextSnapshot(taskMachine, reported, event).value, 'reported');
  }
  const event: TaskEvent = {type: 'VERIFY', evidence: ' ' + 'E'.repeat(EVIDENCE_MAX_LENGTH) + ' '};
  assert.equal(reported.can(event), true);
  const verified = getNextSnapshot(taskMachine, reported, event);
  assert.equal(verified.value, 'verified');
  assert.equal(verified.context.evidence, 'E'.repeat(EVIDENCE_MAX_LENGTH));
  for (const status of ['pending', 'verified'] as const) {
    const workflow = w();
    workflow.tasks[1] = {...workflow.tasks[1]!, status};
    assert.throws(() => transitionTask(workflow, 'T2', 'verified', 'DEMO-IT-007'), /Report/);
  }
});

test('resubmission and reset clear stale evidence without mutating the original task', () => {
  const workflow = w();
  workflow.tasks[1] = {...workflow.tasks[1]!, evidence: 'STRAY'};
  assert.equal(transitionTask(workflow, 'T2', 'reported').tasks[1]!.evidence, null);
  assert.equal(workflow.tasks[1]!.evidence, 'STRAY');
  const pending = transitionTask(workflow, 'T2', 'pending');
  assert.deepEqual(transitionTask(pending, 'T2', 'pending'), pending);
});

test('unknown states and non-string evidence cannot close a workflow', () => {
  for (const status of [undefined, 'unknown']) {
    assert.equal(workflowStatus({tasks: [{required: true, status, evidence: 'DEMO-IT-007'}]}), 'pending');
  }
  assert.equal(workflowStatus({tasks: [{required: true, status: 'verified', evidence: {reference: 'DEMO-IT-007'}}]}), 'review');
});

test('saved state restores status and evidence only, from the seed shape', () => {
  const state = saved();
  state[0]!.tasks[1] = {...state[0]!.tasks[1], status: 'verified', evidence: ' DEMO-9 ', label: 'Injected label', required: false, guidance: 'Injected guidance'};
  const task = restoreWorkflows(state, seed.workflows)?.[0]?.tasks[1];
  assert.equal(task?.status, 'verified');
  assert.equal(task?.evidence, 'DEMO-9');
  assert.equal(task?.label, seed.workflows[0]!.tasks[1]!.label);
  assert.equal(task?.guidance, seed.workflows[0]!.tasks[1]!.guidance);
  assert.equal(task?.required, true);
});
test('saved evidence on a task that is not verified is dropped', () => {
  const state = saved();
  state[0]!.tasks[2] = {...state[0]!.tasks[2], status: 'reported', evidence: 'STRAY'};
  assert.equal(restoreWorkflows(state, seed.workflows)?.[0]?.tasks[2]?.evidence, null);
});
test('malformed or stale saved state fails closed', () => {
  const variants: unknown[] = [
    null, 'text', [], [{}], seed.workflows.map(() => null),
    seed.workflows.map(x => ({...x, tasks: x.tasks.map(() => null)})),
    seed.workflows.map(x => ({...x, id: x.id + 'X'})),
    seed.workflows.map(x => ({...x, tasks: 'none'})),
    seed.workflows.map(x => ({...x, tasks: x.tasks.slice(1)})),
    seed.workflows.map(x => ({...x, tasks: x.tasks.map(t => ({...t, id: t.id + 'X'}))})),
    seed.workflows.map(x => ({...x, tasks: x.tasks.map(t => ({...t, status: 'done'}))})),
    seed.workflows.map(x => ({...x, tasks: x.tasks.map(t => ({...t, status: 'verified', evidence: ''}))})),
    seed.workflows.map(x => ({...x, tasks: x.tasks.map(t => ({...t, status: 'verified', evidence: 'E'.repeat(EVIDENCE_MAX_LENGTH + 1)}))})),
  ];
  for (const state of variants) assert.equal(restoreWorkflows(state, seed.workflows), null);
});
test('saved history keeps well-formed entries only, capped', () => {
  const good = {at: '2026-12-05T00:00:00.000Z', workflow: 'W01', task: 'T2', from: 'reported', to: 'verified'};
  assert.deepEqual(restoreAudit('nope'), []);
  assert.deepEqual(restoreAudit([null, 7, {...good, to: 3}, {...good, extra: '<b>'}]), [good]);
  assert.equal(restoreAudit(Array.from({length: AUDIT_LIMIT + 5}, () => good)).length, AUDIT_LIMIT);
});

test('metrics reconcile', () => {
  const m = metrics(seed.employees, seed.workflows);
  assert.equal(m.total, 8);
  assert.equal(m.active + m.joining + m.leaving, m.total);
  assert.equal(Object.values(m.teams).reduce((a, b) => a + b), m.total);
  assert.equal(m.complete, 0);
});

test('tokenize lowercases, deduplicates and drops stop words and single letters', () => assert.deepEqual(tokenize('How do I take Annual leave, annual LEAVE? Hur får jag semester i år'), ['take', 'annual', 'leave', 'får', 'semester', 'år']));
test('English retrieval', () => assert.equal(lexicalSearch('annual leave', seed.policies)[0]?.id, 'P01-EN'));
test('Swedish retrieval', () => assert.equal(lexicalSearch('semester', seed.policies)[0]?.id, 'P01-SV'));
test('Swedish offboarding policy states the evidence rule', () => assert.equal(lexicalSearch('rapporterad framgång underlag', seed.policies)[0]?.id, 'P03-SV'));
test('equal scores are ordered by policy ID and limited', () => {
  const [first, second, ...rest] = lexicalSearch('hr', seed.policies, 2);
  assert.ok(first && second && !rest.length);
  assert.ok(first.id.localeCompare(second.id) < 0);
});
test('no arbitrary baseline hit', () => assert.deepEqual(lexicalSearch('zebra xylophone', seed.policies), []));
test('a query of stop words or punctuation only finds nothing', () => {
  assert.deepEqual(lexicalSearch('how do I', seed.policies), []);
  assert.deepEqual(lexicalSearch('?! —', seed.policies), []);
});
test('keyword queries enforce the 250-character boundary without truncation', () => {
  assert.deepEqual(lexicalSearch('z'.repeat(250), seed.policies), []);
  assert.throws(() => lexicalSearch('z'.repeat(251), seed.policies), /at most 250/);
});
test('dot product', () => { assert.equal(dot([1, 0], [1, 1]), 1); assert.throws(() => dot([1], [1, 2]), /dimension/); });
