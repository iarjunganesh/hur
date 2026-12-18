import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getSimplePaths} from '@xstate/graph';
import {getNextSnapshot} from 'xstate';
import {
  workflowStatus, transitionTask, metrics, lexicalSearch, tokenize, dot, restoreWorkflows, restoreAudit,
  resolvePlaybookTasks, blockingDependencies, computeDueDate, taskScheduleState,
  stakeholderQueue, handoffBottlenecks, buildEvidencePacket,
  canPerformRoleAction, planOrchestration,
  evidenceHistory, escalationAlerts, caseExecutiveSummary,
  AUDIT_LIMIT, EVIDENCE_MAX_LENGTH,
} from '../src/web/lib/domain.ts';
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

test('resolvePlaybookTasks filters conditions and strips dependencies on excluded tasks', () => {
  const onboarding = seed.playbooks![0]!.tasks;
  const remoteFixed = resolvePlaybookTasks(onboarding, {employmentType: 'Fixed-term', workMode: 'Remote'});
  assert.ok(remoteFixed.some(t => t.id === 'T7'));
  assert.ok(remoteFixed.some(t => t.id === 'T8'));
  assert.ok(remoteFixed.every(t => t.status === 'pending' && t.evidence === null));
  const hybridPermanent = resolvePlaybookTasks(onboarding, {employmentType: 'Permanent', workMode: 'Hybrid'});
  assert.equal(hybridPermanent.some(t => t.id === 'T7' || t.id === 'T8'), false);
  const custom = [
    {id: 'A', label: 'A', owner: 'HR', required: true, status: 'verified' as const, evidence: 'DEMO-1', condition: {workModes: ['Remote' as const]}},
    {id: 'B', label: 'B', owner: 'IT', required: true, status: 'pending' as const, evidence: null, dependsOn: ['A']},
  ];
  const resolved = resolvePlaybookTasks(custom, {employmentType: 'Permanent', workMode: 'Onsite'});
  assert.equal(resolved.length, 1);
  assert.equal(resolved[0]?.dependsOn, undefined);
});

test('blockingDependencies and transitionTask enforce prerequisite verification order', () => {
  const workflow = w();
  workflow.tasks[0] = {...workflow.tasks[0]!, status: 'pending', evidence: null};
  assert.deepEqual(blockingDependencies(workflow, 'T1'), []);
  assert.deepEqual(blockingDependencies(workflow, 'NO_SUCH_TASK'), []);
  assert.deepEqual(blockingDependencies(workflow, 'T2').map(t => t.id), ['T1']);
  assert.throws(() => transitionTask(workflow, 'T2', 'verified', 'DEMO-IT-001'), /Verify prerequisite tasks first/);
});

test('computeDueDate and taskScheduleState calculate deterministic UTC deadlines', () => {
  assert.equal(computeDueDate('2026-12-15', -7), '2026-12-08');
  assert.equal(computeDueDate('2026-12-30', 5), '2027-01-04');
  assert.throws(() => computeDueDate('not-a-date', 0), /Invalid effective date/);
  assert.throws(() => computeDueDate('2026-02-30', 0), /Invalid effective date/);
  assert.equal(taskScheduleState({status: 'verified', evidence: 'DEMO-1'}, '2026-12-01', '2026-12-10'), 'complete');
  assert.equal(taskScheduleState({status: 'pending', evidence: null}, null, '2026-12-10'), 'unscheduled');
  assert.equal(taskScheduleState({status: 'pending', evidence: null}, '2026-12-09', '2026-12-10'), 'overdue');
  assert.equal(taskScheduleState({status: 'pending', evidence: null}, '2026-12-12', '2026-12-10'), 'due-soon');
  assert.equal(taskScheduleState({status: 'pending', evidence: null}, '2026-12-20', '2026-12-10'), 'on-track');
});

test('stakeholderQueue, handoffBottlenecks and buildEvidencePacket cover open, returned, blocked and exported state', () => {
  const w1 = w();
  const w2 = structuredClone(seed.workflows[1]!);
  const w3: Workflow = {
    id: 'W03',
    employee: 'E01',
    kind: 'Onboarding',
    tasks: [
      {id: 'T1', label: 'Start', owner: 'HR', required: true, status: 'pending', evidence: null, dueOffsetDays: -5},
      {id: 'T2', label: 'Access', owner: 'IT', required: true, status: 'pending', evidence: null, dependsOn: ['T1'], dueOffsetDays: 0},
      {id: 'T3', label: 'Due soon', owner: 'IT', required: true, status: 'pending', evidence: null, dueOffsetDays: 2},
      {id: 'T4', label: 'Later', owner: 'IT', required: true, status: 'pending', evidence: null, dueOffsetDays: 10},
      {id: 'T5', label: 'Returned', owner: 'IT', required: true, status: 'pending', evidence: null},
      {id: 'T6', label: 'Done', owner: 'IT', required: true, status: 'verified', evidence: 'DEMO-IT-6'},
      {id: 'T7', label: 'Ready A', owner: 'IT', required: true, status: 'pending', evidence: null, dueOffsetDays: 10},
      {id: 'T8', label: 'Ready No Due', owner: 'IT', required: true, status: 'pending', evidence: null},
    ],
  };
  const w4: Workflow = {
    id: 'W04',
    employee: 'E01',
    kind: 'Onboarding',
    tasks: [
      {id: 'T4', label: 'Same due', owner: 'IT', required: true, status: 'pending', evidence: null, dueOffsetDays: 10},
    ],
  };
  const queue = stakeholderQueue([w1, w2, w3, w4], 'IT', {
    returnedKeys: new Set(['W03/T5', 'W02/T1']),
    caseDates: new Map([['W02', '2026-12-01'], ['W03', '2026-12-10'], ['W04', '2026-12-10']]),
    referenceDate: '2026-12-10',
  });
  assert.equal(queue[0]?.task.id, 'T5');
  assert.equal(queue[0]?.returned, true);
  assert.equal(queue[1]?.workflowId, 'W02');
  assert.equal(queue[1]?.schedule, 'overdue');
  assert.equal(queue[2]?.task.id, 'T3');
  assert.equal(queue[2]?.schedule, 'due-soon');
  assert.equal(queue.some(item => item.task.id === 'T6'), false);
  assert.equal(queue.at(-1)?.task.id, 'T2');
  assert.equal(queue.at(-1)?.blockedBy[0]?.id, 'T1');

  const bottlenecks = handoffBottlenecks([w1, w2, w3, w4], new Set(['W03/T5']));
  const itRow = bottlenecks.find(row => row.owner === 'IT')!;
  assert.equal(itRow.open, 9);
  assert.equal(itRow.awaitingReview, 2);
  assert.equal(itRow.returned, 1);
  assert.equal(itRow.blocked, 1);

  const packet = buildEvidencePacket({
    workflow: w1,
    employee: seed.employees[5]!,
    effectiveDate: '2026-12-15',
    workMode: 'Remote',
    notes: {'W01/T2': {submitted: 'DEMO-IT-001', agent: 'IT'}},
    audit: [{at: '2026-12-15T10:00:00.000Z', workflow: 'W01', task: 'T2', from: 'pending', to: 'reported', actor: 'IT'}],
    generatedAt: '2026-12-15T12:00:00.000Z',
  });
  const parsed = JSON.parse(packet.json) as {synthetic: boolean; case: {workMode: string}; tasks: Array<{id: string; dueDate: string | null}>};
  assert.equal(parsed.synthetic, true);
  assert.equal(parsed.case.workMode, 'Remote');
  assert.equal(parsed.tasks[0]?.dueDate, '2026-12-08');
  assert.match(packet.markdown, /# Case evidence packet: W01 \(Onboarding\)/);
  assert.match(packet.markdown, /DEMO-IT-001/);

  const barePacket = buildEvidencePacket({
    workflow: {id: 'W99', employee: 'E01', kind: 'Onboarding', tasks: [{id: 'T1', label: 'Start', owner: 'HR', required: true, status: 'pending', evidence: null}]},
    employee: seed.employees[0]!,
    notes: {},
    audit: [{at: '2026-12-15T10:00:00.000Z', workflow: 'W99', task: 'T1', from: 'pending', to: 'reported', reason: 'Evidence missing'}],
    generatedAt: '2026-12-15T12:00:00.000Z',
  });
  assert.match(barePacket.markdown, /Not specified/);
  assert.match(barePacket.markdown, /Evidence missing/);

  const emptyPacket = buildEvidencePacket({
    workflow: {id: 'W98', employee: 'E01', kind: 'Onboarding', tasks: [{id: 'T1', label: 'Start', owner: 'HR', required: true, status: 'pending', evidence: null}]},
    employee: seed.employees[0]!,
    notes: {},
    audit: [],
    generatedAt: '2026-12-15T12:00:00.000Z',
  });
  assert.match(emptyPacket.markdown, /No transitions recorded yet/);
});

test('canPerformRoleAction enforces reviewer, owner and read-only auditor boundaries', () => {
  for (const role of ['reviewer', 'owner', 'auditor'] as const) {
    assert.equal(canPerformRoleAction(role, 'export'), true);
  }
  for (const action of ['create', 'submit', 'verify', 'return', 'reopen', 'orchestrate', 'reset'] as const) {
    assert.equal(canPerformRoleAction('auditor', action), false);
  }
  assert.equal(canPerformRoleAction('reviewer', 'create'), true);
  assert.equal(canPerformRoleAction('reviewer', 'verify'), true);
  assert.equal(canPerformRoleAction('reviewer', 'orchestrate'), true);
  assert.equal(canPerformRoleAction('reviewer', 'submit'), false);

  assert.equal(canPerformRoleAction('owner', 'submit', {taskOwner: 'IT', actorOwner: 'IT'}), true);
  assert.equal(canPerformRoleAction('owner', 'submit', {taskOwner: 'IT', actorOwner: 'Security'}), false);
  assert.equal(canPerformRoleAction('owner', 'submit'), false);
  assert.equal(canPerformRoleAction('owner', 'verify', {taskOwner: 'IT', actorOwner: 'IT'}), false);
});

test('planOrchestration separates dispatchable, blocked, awaitingReview, humanOwned and verified tasks', () => {
  const departments = new Set(['IT', 'Payroll', 'Operations', 'Security', 'Finance']);
  const workflow: Workflow = {
    id: 'W10',
    employee: 'E01',
    kind: 'Offboarding',
    tasks: [
      {id: 'T4', label: 'HR departure', owner: 'HR', required: true, status: 'pending', evidence: null},
      {id: 'T5', label: 'Manager handover', owner: 'Line manager', required: true, status: 'pending', evidence: null},
      {id: 'T1', label: 'IT revoke', owner: 'IT', required: true, status: 'pending', evidence: null, dependsOn: ['T4']},
      {id: 'T8', label: 'Security revoke', owner: 'Security', required: true, status: 'pending', evidence: null},
      {id: 'T9', label: 'Finance clear', owner: 'Finance', required: true, status: 'reported', evidence: null},
      {id: 'T2', label: 'Ops asset', owner: 'Operations', required: true, status: 'pending', evidence: null},
      {id: 'T3', label: 'Payroll done', owner: 'Payroll', required: true, status: 'verified', evidence: 'DEMO-PAY-1'},
    ],
  };
  const plan = planOrchestration(workflow, departments, new Set(['W10/T2']));
  assert.deepEqual(plan.alreadyVerified, ['T3']);
  assert.deepEqual(plan.awaitingReview, ['T9', 'T2']);
  assert.deepEqual(plan.humanOwned, ['T4', 'T5']);
  assert.deepEqual(plan.blocked, [{taskId: 'T1', owner: 'IT', waitingOn: ['T4']}]);
  assert.deepEqual(plan.dispatchable, [{taskId: 'T8', owner: 'Security'}]);
});

test('evidenceHistory, escalationAlerts, caseExecutiveSummary and packet annotations cover all branches', () => {
  const audit = [
    {at: '2026-12-01T00:00:00.000Z', workflow: 'W20', task: 'case', from: 'draft', to: 'created', actor: 'HR reviewer'},
    {at: '2026-12-01T01:00:00.000Z', workflow: 'W20', task: 'T1', from: 'reported', to: 'verified', actor: 'HR reviewer', evidence: 'DEMO-IT-1'},
    {at: '2026-12-02T01:00:00.000Z', workflow: 'W20', task: 'T1', from: 'verified', to: 'pending', actor: 'HR reviewer', reason: 'Evidence disputed', previousEvidence: 'DEMO-IT-1', disputedBy: 'Security'},
  ];
  const hist = evidenceHistory('W20', 'T1', audit);
  assert.equal(hist.length, 2);
  assert.equal(hist[0]?.evidence, 'DEMO-IT-1');
  assert.equal(hist[1]?.previousEvidence, 'DEMO-IT-1');
  assert.equal(hist[1]?.disputedBy, 'Security');

  const wf: Workflow = {
    id: 'W20',
    employee: 'E01',
    kind: 'Offboarding',
    tasks: [
      {id: 'T0', label: 'Verified', owner: 'HR', required: true, status: 'verified', evidence: 'DEMO-HR-1', dueOffsetDays: -5},
      {id: 'T1', label: 'Overdue escalate', owner: 'IT', required: true, status: 'pending', evidence: null, dueOffsetDays: 0, escalationAfterDays: 2, escalateTo: 'IT Manager'},
      {id: 'T1b', label: 'Overdue escalate tie', owner: 'IT', required: true, status: 'pending', evidence: null, dueOffsetDays: 0, escalationAfterDays: 2, escalateTo: 'IT Manager'},
      {id: 'T2', label: 'Overdue remind', owner: 'Operations', required: true, status: 'pending', evidence: null, dueOffsetDays: 4, escalationAfterDays: 3},
      {id: 'T3', label: 'Returned no due', owner: 'Payroll', required: true, status: 'pending', evidence: null},
      {id: 'T4', label: 'On track', owner: 'Security', required: true, status: 'pending', evidence: null, dueOffsetDays: 20},
      {id: 'T5', label: 'Blocked', owner: 'Finance', required: true, status: 'pending', evidence: null, dependsOn: ['T1']},
    ],
  };
  const alerts = escalationAlerts([wf, {...wf, id: 'W21', tasks: [{id: 'T1', label: 'Same', owner: 'IT', required: true, status: 'pending', evidence: null, dueOffsetDays: 0, escalationAfterDays: 2}]}], {
    caseDates: new Map([['W20', '2026-12-01'], ['W21', '2026-12-01']]),
    referenceDate: '2026-12-06',
    returnedKeys: new Set(['W20/T3']),
  });
  assert.equal(alerts[0]?.severity, 'escalate');
  assert.equal(alerts[0]?.escalateTo, 'IT Manager');
  assert.equal(alerts.some(a => a.taskId === 'T2' && a.severity === 'remind' && a.reason === 'Past due date'), true);
  assert.equal(alerts.some(a => a.taskId === 'T3' && a.severity === 'remind' && a.reason === 'Returned for rework' && a.escalateTo === 'HR reviewer'), true);

  const escalatedSummary = caseExecutiveSummary({workflow: wf, effectiveDate: '2026-12-01', referenceDate: '2026-12-06', notes: {'W20/T3': {reason: 'Evidence missing'}}, audit});
  assert.equal(escalatedSummary.recommendedAction, 'Resolve escalated overdue tasks before closure.');
  assert.equal(escalatedSummary.disputedHistoryCount, 1);

  const reviewSummary = caseExecutiveSummary({
    workflow: {id: 'W22', employee: 'E01', kind: 'Onboarding', tasks: [{id: 'T1', label: 'R', owner: 'IT', required: true, status: 'reported', evidence: null}]},
    referenceDate: '2026-12-06',
    notes: {},
    audit: [],
  });
  assert.equal(reviewSummary.recommendedAction, 'Review reported evidence awaiting verification.');

  const pendingSummary = caseExecutiveSummary({
    workflow: {id: 'W23', employee: 'E01', kind: 'Onboarding', tasks: [{id: 'T1', label: 'P', owner: 'IT', required: true, status: 'pending', evidence: null}]},
    referenceDate: '2026-12-06',
    notes: {},
    audit: [],
  });
  assert.equal(pendingSummary.recommendedAction, 'Follow up with task owners to submit missing evidence.');

  const completeSummary = caseExecutiveSummary({
    workflow: {id: 'W24', employee: 'E01', kind: 'Onboarding', tasks: [{id: 'T1', label: 'V', owner: 'IT', required: true, status: 'verified', evidence: 'DEMO-1'}]},
    referenceDate: '2026-12-06',
    notes: {},
    audit: [],
  });
  assert.equal(completeSummary.recommendedAction, 'All required evidence verified; case complete.');
  assert.deepEqual(completeSummary.nextOwners, []);

  const packet = buildEvidencePacket({
    workflow: wf,
    employee: seed.employees[0]!,
    effectiveDate: '2026-12-01',
    notes: {'W20/T1': {reason: 'Evidence disputed', disputedBy: 'Security'}},
    audit,
    generatedAt: '2026-12-06T00:00:00.000Z',
  });
  assert.match(packet.markdown, /\[evidence: DEMO-IT-1\]/);
  assert.match(packet.markdown, /\[superseded: DEMO-IT-1\]/);
  assert.match(packet.markdown, /\[disputed by: Security\]/);
});
