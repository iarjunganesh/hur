/**
 * Draft briefings for eight fixed synthetic cases and print them for a person to mark.
 *
 *   node scripts/evaluate-briefing.ts local
 *   node scripts/evaluate-briefing.ts nvidia
 *
 * It counts replies that pass HuR's checks and measures latency. It cannot tell whether a sentence is
 * true: read each one against its facts. This is an observation, not a benchmark, and no part of CI.
 */
import {modelEndpoints, draftBriefing} from '../src/server/briefing-model.ts';
import {BriefingProviderSchema} from '../src/web/lib/briefing.ts';
import {BriefingFactsSchema} from '../src/web/lib/schemas.ts';
import type {BriefingFacts} from '../src/web/lib/schemas.ts';

type Task = BriefingFacts['tasks'][number];
const task = (id: string, label: string, owner: string, status: Task['status'], extra: Partial<Task> = {}): Task =>
  ({id, label, owner, required: true, status, waitingOn: [], returnReason: null, disputed: false, ...extra});

const cases: Array<{about: string; facts: BriefingFacts}> = [
  {about: 'nothing started', facts: {case: 'W81', kind: 'Onboarding', tasks: [
    task('T1', 'Confirm start date', 'HR', 'pending'),
    task('T2', 'Create accounts', 'IT', 'pending', {waitingOn: ['T1']}),
    task('T3', 'Register payroll', 'Payroll', 'pending', {waitingOn: ['T1']})]}},
  {about: 'reported, not verified', facts: {case: 'W82', kind: 'Offboarding', tasks: [
    task('T1', 'Disable accounts', 'IT', 'reported'),
    task('T2', 'Confirm asset return', 'Operations', 'reported'),
    task('T3', 'Prepare final pay', 'Payroll', 'verified')]}},
  {about: 'returned for incomplete evidence', facts: {case: 'W83', kind: 'Offboarding', tasks: [
    task('T1', 'Disable accounts', 'IT', 'verified'),
    task('T2', 'Confirm asset return', 'Operations', 'pending', {returnReason: 'Evidence incomplete'})]}},
  {about: 'disputed and reopened', facts: {case: 'W84', kind: 'Role change', tasks: [
    task('T1', 'Approve new role', 'Line manager', 'verified'),
    task('T2', 'Remove old access', 'Security', 'pending', {returnReason: 'Evidence disputed', disputed: true}),
    task('T3', 'Move budget authority', 'Finance', 'pending', {waitingOn: ['T2']})]}},
  {about: 'all required work verified', facts: {case: 'W85', kind: 'Onboarding', tasks: [
    task('T1', 'Confirm start date', 'HR', 'verified'),
    task('T2', 'Create accounts', 'IT', 'verified'),
    task('T3', 'Welcome lunch', 'Line manager', 'pending', {required: false})]}},
  {about: 'chain of blockers', facts: {case: 'W86', kind: 'Role change', tasks: [
    task('T1', 'Approve new role', 'Line manager', 'reported'),
    task('T2', 'Update access', 'IT', 'pending', {waitingOn: ['T1']}),
    task('T3', 'Update salary record', 'Payroll', 'pending', {waitingOn: ['T1', 'T2']})]}},
  {about: 'single operational task', facts: {case: 'W87', kind: 'HR operational case', tasks: [
    task('T1', 'Send corrected certificate', 'External provider', 'pending')]}},
  {about: 'mixed states, nine tasks', facts: {case: 'W88', kind: 'Offboarding', tasks: [
    task('T1', 'Disable accounts', 'IT', 'reported'),
    task('T2', 'Confirm asset return', 'Operations', 'pending', {returnReason: 'Evidence missing'}),
    task('T3', 'Prepare final pay', 'Payroll', 'pending', {waitingOn: ['T2']}),
    task('T4', 'Hold exit conversation', 'HR', 'verified'),
    task('T5', 'Hand over work', 'Line manager', 'verified'),
    task('T6', 'Return personal items', 'Employee', 'pending', {required: false}),
    task('T7', 'Close desk booking', 'Operations', 'reported'),
    task('T8', 'Revoke VPN access', 'Security', 'pending', {waitingOn: ['T1'], disputed: true}),
    task('T9', 'Cancel corporate card', 'Finance', 'reported')]}},
];

const provider = BriefingProviderSchema.parse(process.argv[2]);
const apiKey = provider === 'nvidia' ? process.env.NVIDIA_API_KEY?.trim() : undefined;
if (provider === 'nvidia' && !apiKey) throw new Error('Set NVIDIA_API_KEY before evaluating the hosted model.');
const times: number[] = [];
let passed = 0;
for (const {about, facts} of cases) {
  const started = performance.now();
  const reply = await draftBriefing(BriefingFactsSchema.parse(facts), {...modelEndpoints[provider], apiKey});
  const ms = Math.round(performance.now() - started);
  times.push(ms);
  console.log(`\n${facts.case} ${about}: ${reply.outcome} in ${ms} ms`);
  if (reply.outcome !== 'drafted') continue;
  passed += 1;
  for (const sentence of reply.draft.sentences) console.log(`  - ${sentence.text} [${sentence.tasks.join(', ')}]`);
}
times.sort((a, b) => a - b);
console.log(`\n${modelEndpoints[provider].model}: ${passed}/${cases.length} replies passed HuR's checks.`
  + ` Latency ${times[0]}-${times.at(-1)} ms, median ${Math.round((times[3]! + times[4]!) / 2)} ms. Mark factual errors by hand.`);
