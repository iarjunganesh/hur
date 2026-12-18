import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {actOnTask, applyWorkspaceCommand, createCase, loadDemoDisputeScenario, newWorkspace, playbookKinds, previewPlaybookTasks, restoreWorkspace, submittedTaskKeys} from '../src/web/lib/workspace.ts';
import type {Seed} from '../src/web/lib/domain.ts';
import {DemoReferenceSchema, EvidenceReferenceSchema, SearchInputSchema, SeedSchema} from '../src/web/lib/schemas.ts';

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

test('workspace commands use the same evidence rules without mutating their input', () => {
  const initial = newWorkspace(seed);
  const snapshot = structuredClone(initial);
  const created = applyWorkspaceCommand(seed, initial, {type: 'create', kind: 'Onboarding', employee: 'E01', date: '2027-01-15'});
  assert.equal(created.caseId, 'W03');
  assert.equal(created.workspace.audit.at(-1)?.to, 'created');
  assert.deepEqual(initial, snapshot);
  const reported = applyWorkspaceCommand(seed, initial, {type: 'task', workflow: 'W02', task: 'T1', action: 'submit', value: 'DEMO-IT-007'}).workspace;
  assert.throws(() => applyWorkspaceCommand(seed, initial, {type: 'task', workflow: 'W02', task: 'T1', action: 'verify', value: 'invalid'}));
  assert.throws(() => applyWorkspaceCommand(seed, initial, {type: 'task', workflow: 'W02', task: 'T1', action: 'verify', value: 'x', extra: true}));
  const verified = applyWorkspaceCommand(seed, reported, {type: 'task', workflow: 'W02', task: 'T1', action: 'verify', value: ''}).workspace;
  assert.equal(verified.workflows.find(w => w.id === 'W02')?.tasks.find(t => t.id === 'T1')?.evidence, 'DEMO-IT-007');
  assert.deepEqual(applyWorkspaceCommand(seed, verified, {type: 'reset'}).workspace, initial);
});

test('verified work must be reopened before a task owner can resubmit or HR can verify it again', () => {
  const workspace = newWorkspace(seed);
  actOnTask(workspace, 'W02', 'T1', 'submit', 'DEMO-IT-007');
  actOnTask(workspace, 'W02', 'T1', 'verify', '');
  const verified = structuredClone(workspace);
  assert.throws(() => actOnTask(workspace, 'W02', 'T1', 'submit', 'DEMO-IT-008'), /reopen/);
  assert.throws(() => actOnTask(workspace, 'W02', 'T1', 'verify', 'DEMO-IT-008'), /Report/);
  assert.deepEqual(workspace, verified);
  actOnTask(workspace, 'W02', 'T1', 'reopen', 'Evidence disputed');
  assert.throws(() => actOnTask(workspace, 'W02', 'T1', 'verify', 'DEMO-IT-008'), /Report/);
  const currentTask = () => workspace.workflows.find(workflow => workflow.id === 'W02')!.tasks.find(task => task.id === 'T1')!;
  assert.equal(currentTask().evidence, null);
  actOnTask(workspace, 'W02', 'T1', 'submit', 'DEMO-IT-008');
  actOnTask(workspace, 'W02', 'T1', 'verify', '');
  assert.equal(currentTask().evidence, 'DEMO-IT-008');
});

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

test('seed validation rejects malformed shapes, missing evidence, duplicate IDs and unknown employees', () => {
  assert.deepEqual(SeedSchema.parse(seed), seed);
  const first = seed.workflows[0]!;
  for (const input of [
    {...seed, synthetic: false},
    {...seed, employees: [{...seed.employees[0], status: 'Unknown'}]},
    {...seed, employees: [...seed.employees, seed.employees[0]]},
    {...seed, policies: [{...seed.policies[0], language: 'de'}]},
    {...seed, workflows: [{...first, employee: 'E99'}]},
    {...seed, workflows: [{...first, tasks: [...first.tasks, first.tasks[0]]}]},
    {...seed, workflows: [{...first, tasks: [{...first.tasks[0], evidence: null}]}]},
    {...seed, workflows: [{...first, tasks: [{...first.tasks[1], evidence: 'DEMO-IT-001'}]}]},
  ]) assert.equal(SeedSchema.safeParse(input).success, false);
});

test('reference and search schemas enforce their boundaries without changing valid input', () => {
  const reference = 'DEMO-' + 'A'.repeat(115);
  assert.equal(DemoReferenceSchema.parse(reference), reference);
  assert.equal(DemoReferenceSchema.safeParse(reference + 'A').success, false);
  assert.equal(DemoReferenceSchema.safeParse('demo-it-001').success, false);
  assert.equal(EvidenceReferenceSchema.parse(' DEMO-IT-001 '), 'DEMO-IT-001');
  assert.equal(EvidenceReferenceSchema.safeParse(' ').success, false);
  assert.deepEqual(SearchInputSchema.parse({query: ' semester ', mode: 'lexical'}), {query: 'semester', mode: 'lexical'});
  for (const input of [
    {query: ' '.repeat(251), mode: 'lexical'}, {query: ' ', mode: 'semantic'},
    {query: 'semester', mode: 'unknown'}, {query: 7, mode: 'lexical'},
  ]) assert.equal(SearchInputSchema.safeParse(input).success, false);
});

test('schema-based restore retains valid history and notes while discarding malformed optional metadata', () => {
  const workspace = newWorkspace(seed);
  actOnTask(workspace, 'W02', 'T1', 'submit', 'DEMO-IT-007');
  const valid = workspace.audit[0]!;
  const restored = restoreWorkspace({
    ...workspace,
    audit: [null, valid, {...valid, actor: 'Unknown', reason: 'Unknown'}],
    notes: {...workspace.notes, 'W01/T3': {reason: 'Evidence missing'}, 'W02/T2': {submitted: 7}},
  }, seed);
  assert.ok(restored);
  assert.equal(restored.audit.length, 2);
  assert.equal(restored.audit[0]?.actor, 'IT');
  assert.equal(restored.audit[1]?.actor, undefined);
  assert.equal(restored.audit[1]?.reason, undefined);
  assert.equal(restored.notes['W02/T1']?.submitted, 'DEMO-IT-007');
  assert.equal(restored.notes['W01/T3']?.reason, 'Evidence missing');
  assert.equal(restored.notes['W02/T2'], undefined);
});

test('playbooks adapt tasks by employment type and work mode and support Role change cases', () => {
  assert.deepEqual(playbookKinds(seed), ['Onboarding', 'Offboarding', 'Role change', 'HR operational case']);
  assert.equal(previewPlaybookTasks(seed, 'Unknown', 'E01', 'Hybrid').length, 0);
  const remoteFixed = previewPlaybookTasks(seed, 'Onboarding', 'E02', 'Remote');
  assert.ok(remoteFixed.some(item => item.id === 'T7'));
  assert.ok(remoteFixed.some(item => item.id === 'T8'));

  const workspace = newWorkspace(seed);
  const caseId = createCase(seed, workspace, 'Role change', 'E01', '2027-03-01', 'Onsite');
  assert.equal(caseId, 'W03');
  const created = workspace.workflows.find(item => item.id === 'W03')!;
  assert.equal(created.kind, 'Role change');
  assert.ok(created.tasks.some(item => item.id === 'T5'));
  assert.ok(created.tasks.some(item => item.owner === 'Security'));
  assert.ok(created.tasks.some(item => item.owner === 'Finance'));

  const offboarding = previewPlaybookTasks(seed, 'Offboarding', 'E01', 'Hybrid');
  assert.ok(offboarding.some(item => item.owner === 'Security'));
  assert.ok(offboarding.some(item => item.owner === 'Finance'));

  actOnTask(workspace, 'W03', 'T2', 'submit', 'DEMO-IT-101');
  assert.deepEqual([...submittedTaskKeys(workspace.notes)], ['W03/T2']);
  assert.throws(() => actOnTask(workspace, 'W03', 'T2', 'verify', ''), /Verify prerequisite tasks first/);
  actOnTask(workspace, 'W03', 'T1', 'submit', 'DEMO-HR-101');
  actOnTask(workspace, 'W03', 'T1', 'verify', '');
  actOnTask(workspace, 'W03', 'T2', 'verify', '');
  assert.equal(workspace.workflows.find(item => item.id === 'W03')?.tasks.find(item => item.id === 'T2')?.evidence, 'DEMO-IT-101');

  workspace.audit.push({at: '2027-03-01T00:00:00.000Z', workflow: 'W03', task: 'case', from: 'orchestrate', to: 'completed', actor: 'Simulated Orchestrator agent'});
  const restored = restoreWorkspace(JSON.parse(JSON.stringify(workspace)), seed);
  assert.ok(restored);
  assert.equal(restored.cases[0]?.workMode, 'Onsite');
  assert.equal(restored.workflows.find(item => item.id === 'W03')?.tasks.find(item => item.id === 'T2')?.status, 'verified');
  assert.equal(restored.audit.at(-1)?.actor, 'Simulated Orchestrator agent');
});

test('seed validation rejects unknown dependencies, self-dependencies, cycles and duplicate playbook kinds', () => {
  const baseTasks = structuredClone(seed.playbooks![0]!.tasks);
  for (const input of [
    {...seed, playbooks: [{kind: 'Onboarding', tasks: [{...baseTasks[0]!, dependsOn: ['MISSING']}]}]},
    {...seed, playbooks: [{kind: 'Onboarding', tasks: [{...baseTasks[0]!, dependsOn: [baseTasks[0]!.id]}]}]},
    {...seed, playbooks: [{kind: 'Onboarding', tasks: [
      {...baseTasks[0]!, id: 'A', dependsOn: ['B']},
      {...baseTasks[1]!, id: 'B', dependsOn: ['A']},
    ]}]},
    {...seed, playbooks: [seed.playbooks![0]!, seed.playbooks![0]!]},
  ]) {
    assert.equal(SeedSchema.safeParse(input).success, false);
  }
});

test('reopen preserves superseded evidence and disputedBy across restore and demo-scenario loads preloaded disputes', () => {
  const scenario = applyWorkspaceCommand(seed, newWorkspace(seed), {type: 'demo-scenario'});
  assert.equal(scenario.caseId, 'W03');
  const direct = loadDemoDisputeScenario(seed);
  assert.equal(direct.caseId, 'W03');
  const w03 = scenario.workspace.workflows.find(item => item.id === 'W03')!;
  const t1 = w03.tasks.find(item => item.id === 'T1')!;
  assert.equal(t1.status, 'reported');
  assert.equal(scenario.workspace.notes['W03/T1']?.submitted, 'DEMO-IT-402');
  assert.equal(scenario.workspace.notes['W03/T2']?.reason, 'Evidence incomplete');
  const reopenEvent = scenario.workspace.audit.find(event => event.workflow === 'W03' && event.task === 'T1' && event.from === 'verified');
  assert.equal(reopenEvent?.previousEvidence, 'DEMO-IT-401');
  assert.equal(reopenEvent?.disputedBy, 'Security');

  const restored = restoreWorkspace(JSON.parse(JSON.stringify(scenario.workspace)), seed);
  assert.ok(restored);
  const restoredReopen = restored.audit.find(event => event.workflow === 'W03' && event.task === 'T1' && event.from === 'verified');
  assert.equal(restoredReopen?.previousEvidence, 'DEMO-IT-401');
  assert.equal(restoredReopen?.disputedBy, 'Security');

  const caseId = createCase(seed, restored, 'HR operational case', 'E02', '2026-12-20', 'Hybrid');
  assert.equal(caseId, 'W04');
  const hrCase = restored.workflows.find(item => item.id === 'W04')!;
  assert.ok(hrCase.tasks.some(item => item.owner === 'Employee'));
});
