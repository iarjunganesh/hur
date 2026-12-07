import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AS_OF, COUNT, OUTPUT, SEED, TEAMS, generateWorkforce, toCsv, workforceProblems, type Person} from '../scripts/generate-workforce.ts';
import {loadNames, nameChecker, type NameList} from '../scripts/lib/names.ts';

const rows = generateWorkforce();
const edited = (id: string, change: Partial<Person>): Person[] => rows.map(r => (r.employee_id === id ? {...r, ...change} : r));
const find = (predicate: (r: Person) => boolean): Person => {
  const row = rows.find(predicate);
  assert.ok(row, 'the generated workforce has a row of this kind');
  return row;
};

test('the workforce is deterministic and the committed CSV is current', () => {
  assert.deepEqual(generateWorkforce(), rows);
  const committed = readFileSync(new URL(`../${OUTPUT}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  assert.equal(committed, toCsv(rows));
});

test('the workforce keeps every rule, for the shipped seed and for others', () => {
  assert.equal(rows.length, COUNT);
  assert.deepEqual(workforceProblems(rows), []);
  for (const {team, size} of TEAMS) assert.equal(rows.filter(r => r.team === team).length, size, team);
  for (let seed = 1; seed <= 25; seed++) assert.deepEqual(workforceProblems(generateWorkforce(seed)), [], `seed ${seed}`);
  assert.notDeepEqual(generateWorkforce(1), rows);
});

test('names are listed and unique, and no row carries a protected characteristic or pay', () => {
  const listed = nameChecker(loadNames());
  assert.ok(rows.every(r => listed(r.name)));
  assert.equal(new Set(rows.map(r => r.name)).size, COUNT);
  assert.deepEqual(Object.keys(rows[0]!).sort(), ['employee_id', 'employment_type', 'end_date', 'fte', 'level', 'location', 'manager_id', 'name', 'role', 'start_date', 'status', 'team']);
});

test('names depend on nothing else: another name list changes only the name column', () => {
  const tiny: NameList = {...loadNames(), women: [['Ada', 300]], men: [['Bo', 300]], surnames: Array.from({length: 60}, (_, i) => [`Surname${i}`, 300] as const)};
  const withoutName = (r: Person): Omit<Person, 'name'> => {
    const {name: _name, ...rest} = r;
    return rest;
  };
  assert.deepEqual(generateWorkforce(SEED, AS_OF, tiny).map(withoutName), rows.map(withoutName));
});

test('broken rows are reported', () => {
  const ic = find(r => r.level === 'L1' && r.status === 'Active' && r.employment_type === 'Permanent');
  const head = find(r => r.manager_id === '');
  const otherHead = find(r => r.manager_id === '' && r.team !== ic.team);
  const fixedTerm = find(r => r.employment_type === 'Fixed-term' && r.status === 'Active');
  const leaving = find(r => r.status === 'Leaving');
  const cases: [Person[], RegExp][] = [
    [edited(ic.employee_id, {name: 'Demo Person 001'}), /name "Demo Person 001" is not a listed first name and surname/],
    [edited(ic.employee_id, {name: 'Astrid Lindgren'}), /name "Astrid Lindgren" is not a listed/],
    [edited(ic.employee_id, {name: head.name}), /names are not unique/],
    [edited(ic.employee_id, {team: 'Legal'}), /unknown team "Legal"/],
    [edited(ic.employee_id, {role: 'Recruiter', team: 'Engineering'}), /role "Recruiter" is not a Engineering role|manager .* is in another team/],
    [edited(ic.employee_id, {level: 'L9'}), /level "L9" is not one of/],
    [edited(ic.employee_id, {fte: '1.5'}), /fte "1.5" is not one of/],
    [edited(ic.employee_id, {manager_id: 'E999'}), /manager E999 does not exist/],
    [edited(ic.employee_id, {manager_id: otherHead.employee_id}), /is in another team/],
    [edited(head.employee_id, {level: 'L3'}), /only a team head \(L5\) has no manager/],
    [edited(ic.employee_id, {level: 'L5'}), /must have a higher level/],
    [edited(ic.employee_id, {start_date: '2026-02-30'}), /start_date "2026-02-30" is not a date/],
    [edited(ic.employee_id, {end_date: 'soon'}), /end_date "soon" is not a date/],
    [edited(ic.employee_id, {status: 'Joining'}), /a joining person starts after/],
    [edited(ic.employee_id, {start_date: '2027-06-01'}), /has started by/],
    [edited(ic.employee_id, {end_date: '2027-12-31'}), /a permanent employee who is not leaving has no end_date/],
    [edited(ic.employee_id, {end_date: '2000-01-01'}), /end_date must be after start_date/],
    [edited(fixedTerm.employee_id, {end_date: ''}), /a fixed-term contract has an end_date/],
    [edited(fixedTerm.employee_id, {end_date: '2026-12-20'}), /means the person is leaving/],
    [edited(leaving.employee_id, {end_date: '2028-01-01'}), /a leaving person's end_date falls within/],
    [rows.slice(1), new RegExp(`expected ${COUNT} people, found ${COUNT - 1}`)],
    [[...rows.slice(0, -1), rows[0]!], /employee_id values are not unique/],
    [edited(ic.employee_id, {manager_id: ''}), /only a team head .* has no manager|expected exactly one team head, found 2/],
    [edited(ic.employee_id, {employee_id: 'X1'}), /employee_id must be E followed by three digits/],
  ];
  for (const [broken, expected] of cases) {
    const problems = workforceProblems(broken, AS_OF);
    assert.ok(problems.some(p => expected.test(p)), `${expected} in ${JSON.stringify(problems)}`);
  }
});

test('CSV cells with a comma, a quote or a line break are quoted', () => {
  const row = {...rows[0]!, role: 'Lead, "acting"'};
  assert.equal(toCsv([row]).split('\n')[1]!.split(',"')[1]?.startsWith('Lead, ""acting"""'), true);
  assert.ok(toCsv(rows).endsWith('\n'));
});
