import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {briefingFacts, canPerformRoleAction, checkBriefing} from '../src/web/lib/domain.ts';
import type {Seed, Workflow} from '../src/web/lib/domain.ts';

const seed = JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')) as Seed;
const workflow: Workflow = {
  id: 'W30', employee: 'E01', kind: 'Offboarding',
  tasks: [
    {id: 'T1', label: 'Disable accounts', owner: 'IT', required: true, status: 'reported', evidence: null},
    {id: 'T2', label: 'Collect laptop', owner: 'Operations', required: true, status: 'pending', evidence: null},
    {id: 'T3', label: 'Final pay', owner: 'Payroll', required: false, status: 'pending', evidence: null, dependsOn: ['T1']},
  ],
};
const facts = briefingFacts({
  workflow,
  notes: {'W30/T1': {submitted: 'DEMO-IT-1'}, 'W30/T2': {reason: 'Evidence disputed'}, 'W30/T3': {reason: 'Call me on Monday'}},
  audit: [
    {at: '2026-12-01T00:00:00.000Z', workflow: 'W30', task: 'T2', from: 'verified', to: 'pending', previousEvidence: 'DEMO-OPS-1', disputedBy: 'Security'},
    {at: '2026-12-01T00:00:00.000Z', workflow: 'W31', task: 'T1', from: 'verified', to: 'pending', disputedBy: 'Finance'},
  ],
});

test('briefing facts carry task state and nothing that identifies a person or evidence', () => {
  assert.deepEqual(facts, {
    case: 'W30', kind: 'Offboarding',
    tasks: [
      {id: 'T1', label: 'Disable accounts', owner: 'IT', required: true, status: 'reported', waitingOn: [], returnReason: null, disputed: false},
      {id: 'T2', label: 'Collect laptop', owner: 'Operations', required: true, status: 'pending', waitingOn: [], returnReason: 'Evidence disputed', disputed: true},
      {id: 'T3', label: 'Final pay', owner: 'Payroll', required: false, status: 'pending', waitingOn: ['T1'], returnReason: null, disputed: false},
    ],
  });
  for (const item of seed.workflows) {
    const text = JSON.stringify(briefingFacts({workflow: item, notes: {}, audit: []}));
    const person = seed.employees.find(employee => employee.id === item.employee)!;
    assert.ok(!text.includes(person.name) && !text.includes(person.id) && !text.includes('DEMO-'));
  }
});

test('a briefing must cite known tasks and mention no other case or task', () => {
  const sentence = (text: string, tasks: unknown = ['T1']) => ({sentences: [{text, tasks}]});
  const good = sentence('T1 is reported and awaits review in W30.');
  assert.deepEqual(checkBriefing(facts, good), good);
  const plain = sentence('IT has reported its work.');
  assert.deepEqual(checkBriefing(facts, plain), plain, 'the text itself need not repeat an ID');
  for (const bad of [
    null,
    {sentences: []},
    {...good, verdict: 'approve'},
    sentence(' '),
    sentence('x'.repeat(401)),
    sentence('No citation.', []),
    sentence('Unknown citation.', ['T9']),
    sentence('Repeated citation.', ['T1', 'T1']),
    sentence('T9 is overdue.'),
    sentence('W31 is closed.'),
    {sentences: Array.from({length: 5}, () => good.sentences[0])},
  ]) assert.equal(checkBriefing(facts, bad), null, JSON.stringify(bad));
});

test('only the reviewer can request a briefing', () => {
  assert.equal(canPerformRoleAction('reviewer', 'brief'), true);
  assert.equal(canPerformRoleAction('auditor', 'brief'), false);
  assert.equal(canPerformRoleAction('owner', 'brief', {taskOwner: 'IT', actorOwner: 'IT'}), false);
});
