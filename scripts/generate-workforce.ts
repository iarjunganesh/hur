/**
 * The synthetic workforce: 100 fictional people, generated from a fixed seed and a fixed date, so
 * the same code always writes the same file.
 *
 *   npm run generate:workforce                    write huggingface/dataset/workforce.csv
 *   node scripts/generate-workforce.ts --check    CI: the file matches the generator and every rule holds
 *
 * No real person is behind any row. Names are realistic and fictional (ADR-006): a first name and
 * a surname that at least 200 people in Sweden carry, drawn at random from their own seeded
 * sequence after everything else, so no other column depends on them. The data holds no protected
 * characteristics (age, gender, ethnicity, health, religion and the like), no pay and no identity
 * numbers: it is for workforce and lifecycle analytics, never for decisions about people. Change
 * the generator, then run `npm run generate:workforce`; never edit the CSV.
 */
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT, isMain, report} from './lib/repo.ts';
import {listProblems, loadNames, nameChecker, nameDrawer, type NameList} from './lib/names.ts';

export const OUTPUT = 'huggingface/dataset/workforce.csv';
/** The seed is 0x4852, the codename: the ASCII bytes of H and R. */
export const SEED = 0x4852;
/** Names come from their own sequence, the seed mixed with this constant, so drawing them shifts nothing else. */
export const NAME_STREAM = 0x4e414d45;
/** Statuses and dates are relative to this day, not to the clock, so the file never drifts. */
export const AS_OF = '2026-12-01';
export const COUNT = 100;

export const COLUMNS = ['employee_id', 'name', 'team', 'role', 'level', 'manager_id', 'employment_type', 'status', 'location', 'start_date', 'end_date', 'fte'] as const;
export type Person = Record<(typeof COLUMNS)[number], string>;

/** Each team's size, its head's role and its other roles. The sizes add up to COUNT. */
export const TEAMS = [
  {team: 'Engineering', size: 30, head: 'Engineering Manager', roles: ['Software Engineer', 'Platform Engineer', 'QA Engineer', 'Data Engineer']},
  {team: 'Operations', size: 18, head: 'Operations Manager', roles: ['Operations Specialist', 'Logistics Coordinator', 'Facilities Coordinator']},
  {team: 'Customer Support', size: 16, head: 'Support Manager', roles: ['Support Agent', 'Support Specialist']},
  {team: 'Sales', size: 14, head: 'Sales Manager', roles: ['Account Executive', 'Sales Development Representative']},
  {team: 'People', size: 12, head: 'People Manager', roles: ['HR Generalist', 'Recruiter', 'People Partner']},
  {team: 'Finance', size: 10, head: 'Finance Manager', roles: ['Accountant', 'Payroll Specialist', 'Financial Analyst']},
] as const;

export const LEVELS = ['L1', 'L2', 'L3', 'L4', 'L5'] as const;
export const EMPLOYMENT_TYPES = ['Permanent', 'Fixed-term'] as const;
export const STATUSES = ['Active', 'Joining', 'Leaving'] as const;
export const LOCATIONS = ['Stockholm', 'Göteborg', 'Malmö', 'Uppsala', 'Remote'] as const;
export const FTES = ['1.0', '0.8', '0.5'] as const;
/** Teams larger than this get two team leads between the head and everyone else. */
const LEADS_ABOVE = 15;
/** A person whose employment ends within this many days of AS_OF is leaving, not active. */
export const LEAVING_WINDOW_DAYS = 90;

/** Mulberry32: a small, well-known seeded generator. Not for anything secret. */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const toDay = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / DAY;
const toIso = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10);
const isIsoDate = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s) && toIso(toDay(s)) === s;

type Team = (typeof TEAMS)[number];
type Draft = Omit<Person, 'employee_id' | 'name' | 'manager_id'> & {manager: number | null};
type Weights<T> = readonly (readonly [T, number])[];

const STATUS_WEIGHTS: Weights<(typeof STATUSES)[number]> = [['Active', 88], ['Joining', 6], ['Leaving', 6]];
const TYPE_WEIGHTS: Weights<(typeof EMPLOYMENT_TYPES)[number]> = [['Permanent', 84], ['Fixed-term', 16]];
const LEVEL_WEIGHTS: Weights<string> = [['L1', 25], ['L2', 45], ['L3', 30]];
const LOCATION_WEIGHTS: Weights<string> = [['Stockholm', 45], ['Göteborg', 20], ['Malmö', 15], ['Uppsala', 8], ['Remote', 12]];
const FTE_WEIGHTS: Weights<string> = [['1.0', 80], ['0.8', 12], ['0.5', 8]];

/** The draws the generator makes, all from one seeded sequence. */
class Draws {
  readonly next: () => number;
  constructor(seed: number) { this.next = random(seed); }
  int(min: number, max: number): number { return min + Math.floor(this.next() * (max - min + 1)); }
  pick<T>(items: readonly T[]): T { return items[Math.floor(this.next() * items.length)]!; }
  weighted<T>(pairs: Weights<T>): T {
    let r = this.next() * pairs.reduce((sum, [, w]) => sum + w, 0);
    for (const [value, w] of pairs) {
      r -= w;
      if (r < 0) return value;
    }
    return pairs.at(-1)![0];
  }
}

/** Fixed-term contracts started within the last 18 months, permanent staff up to ten years ago. */
function employmentDays(d: Draws, today: number, status: string, type: string): {start: number; end: number | null} {
  const fixedTerm = type === 'Fixed-term';
  let start = today + d.int(7, 75);
  if (status !== 'Joining') start = today - (fixedTerm ? d.int(30, 540) : d.int(60, 3600));
  if (status === 'Leaving') return {start, end: today + d.int(5, 60)};
  if (!fixedTerm) return {start, end: null};
  return {start, end: Math.max(start + d.pick([365, 548, 730]), today + LEAVING_WINDOW_DAYS + d.int(1, 120))};
}

function memberDraft(d: Draws, today: number, team: Team, manager: number): Draft {
  const status = d.weighted(STATUS_WEIGHTS);
  const type = d.weighted(TYPE_WEIGHTS);
  const {start, end} = employmentDays(d, today, status, type);
  return {
    team: team.team, role: d.pick(team.roles), level: d.weighted(LEVEL_WEIGHTS), manager,
    employment_type: type, status, location: d.weighted(LOCATION_WEIGHTS),
    start_date: toIso(start), end_date: end === null ? '' : toIso(end), fte: d.weighted(FTE_WEIGHTS),
  };
}

/** One team: its head (L5), two team leads (L4) in a large team, then everyone else. */
function teamDrafts(d: Draws, today: number, team: Team, first: number): Draft[] {
  const permanent = (role: string, level: string, manager: number | null, start: number): Draft => ({
    team: team.team, role, level, manager, employment_type: 'Permanent', status: 'Active',
    location: d.weighted(LOCATION_WEIGHTS), start_date: toIso(start), end_date: '', fte: '1.0',
  });
  const drafts = [permanent(team.head, 'L5', null, today - d.int(1800, 3900))];
  const leads = team.size > LEADS_ABOVE ? [first + 1, first + 2] : [];
  for (let i = 0; i < leads.length; i++) drafts.push(permanent('Team Lead', 'L4', first, today - d.int(900, 3000)));
  while (drafts.length < team.size) drafts.push(memberDraft(d, today, team, leads.length ? d.pick(leads) : first));
  return drafts;
}

/** The workforce, in employee_id order. The same seed, date and name list always give the same rows. */
export function generateWorkforce(seed = SEED, asOf = AS_OF, names: NameList = loadNames()): Person[] {
  const d = new Draws(seed);
  const today = toDay(asOf);
  const drafts: Draft[] = [];
  for (const team of TEAMS) drafts.push(...teamDrafts(d, today, team, drafts.length));
  // Shuffle so that identifiers do not group people by team, then number them.
  const order = drafts.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(d.next() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const idOf = new Map(order.map((draftIndex, position) => [draftIndex, `E${String(position + 1).padStart(3, '0')}`]));
  const name = nameDrawer(names, random(seed ^ NAME_STREAM));
  return order.map(draftIndex => {
    const {manager, ...rest} = drafts[draftIndex]!;
    return {employee_id: idOf.get(draftIndex)!, name: name(), ...rest, manager_id: manager === null ? '' : idOf.get(manager)!};
  });
}

const csvCell = (value: string): string => (/[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

/** RFC 4180 CSV with a header row, LF line endings and a final newline. */
export function toCsv(rows: readonly Person[]): string {
  return [COLUMNS.join(','), ...rows.map(row => COLUMNS.map(c => csvCell(row[c])).join(','))].join('\n') + '\n';
}

const broken = (id: string, rules: readonly (readonly [boolean, string])[]): string[] =>
  rules.filter(([fails]) => fails).map(([, message]) => `${id}: ${message}`);

const ENUMS: readonly (readonly [keyof Person, readonly string[]])[] = [
  ['level', LEVELS], ['employment_type', EMPLOYMENT_TYPES], ['status', STATUSES], ['location', LOCATIONS], ['fte', FTES],
];

function fieldProblems(r: Person, listed: (name: string) => boolean): string[] {
  const id = r.employee_id;
  const team = TEAMS.find(t => t.team === r.team);
  const roles: readonly string[] = team ? [team.head, 'Team Lead', ...team.roles] : [];
  return broken(id, [
    [!/^E\d{3}$/.test(id), 'employee_id must be E followed by three digits'],
    [!listed(r.name), `name "${r.name}" is not a listed first name and surname (ADR-006)`],
    [!team, `unknown team "${r.team}"`],
    [!!team && !roles.includes(r.role), `role "${r.role}" is not a ${r.team} role`],
    ...ENUMS.map(([column, allowed]) => [!allowed.includes(r[column]), `${column} "${r[column]}" is not one of ${allowed.join(', ')}`] as const),
  ]);
}

const rank = (level: string): number => (LEVELS as readonly string[]).indexOf(level);

function managerProblems(r: Person, byId: ReadonlyMap<string, Person>): string[] {
  if (r.manager_id === '') return broken(r.employee_id, [[r.level !== 'L5', 'only a team head (L5) has no manager']]);
  const manager = byId.get(r.manager_id);
  if (!manager) return [`${r.employee_id}: manager ${r.manager_id} does not exist`];
  return broken(r.employee_id, [
    [manager.team !== r.team, `manager ${r.manager_id} is in another team`],
    [rank(manager.level) <= rank(r.level), `manager ${r.manager_id} must have a higher level`],
  ]);
}

function dateProblems(r: Person, asOf: string): string[] {
  const id = r.employee_id;
  if (!isIsoDate(r.start_date)) return [`${id}: start_date "${r.start_date}" is not a date`];
  if (r.end_date !== '' && !isIsoDate(r.end_date)) return [`${id}: end_date "${r.end_date}" is not a date`];
  const today = toDay(asOf);
  const start = toDay(r.start_date);
  const end = r.end_date === '' ? null : toDay(r.end_date);
  const leaving = r.status === 'Leaving';
  const endsSoon = end !== null && end > today && end <= today + LEAVING_WINDOW_DAYS;
  return broken(id, [
    [end !== null && end <= start, 'end_date must be after start_date'],
    [r.status === 'Joining' && start <= today, `a joining person starts after ${asOf}`],
    [r.status !== 'Joining' && start > today, `a person who is not joining has started by ${asOf}`],
    [leaving && !endsSoon, `a leaving person's end_date falls within ${LEAVING_WINDOW_DAYS} days after ${asOf}`],
    [!leaving && end !== null && end <= today + LEAVING_WINDOW_DAYS, `an end_date within ${LEAVING_WINDOW_DAYS} days of ${asOf} means the person is leaving`],
    [r.employment_type === 'Fixed-term' && end === null, 'a fixed-term contract has an end_date'],
    [r.employment_type === 'Permanent' && !leaving && end !== null, 'a permanent employee who is not leaving has no end_date'],
  ]);
}

/** Every rule the dataset keeps. An empty list means the rows are valid. */
export function workforceProblems(rows: readonly Person[], asOf = AS_OF, names: NameList = loadNames()): string[] {
  const byId = new Map(rows.map(r => [r.employee_id, r]));
  const listed = nameChecker(names);
  const problems = [
    ...(rows.length === COUNT ? [] : [`expected ${COUNT} people, found ${rows.length}`]),
    ...(byId.size === rows.length ? [] : ['employee_id values are not unique']),
    ...(new Set(rows.map(r => r.name)).size === rows.length ? [] : ['names are not unique']),
    ...rows.flatMap(r => [...fieldProblems(r, listed), ...managerProblems(r, byId), ...dateProblems(r, asOf)]),
  ];
  for (const {team} of TEAMS) {
    const heads = rows.filter(r => r.team === team && r.manager_id === '').length;
    if (heads !== 1) problems.push(`${team}: expected exactly one team head, found ${heads}`);
  }
  return problems;
}

if (isMain(import.meta.url)) {
  const check = process.argv.includes('--check');
  const names = loadNames();
  const rows = generateWorkforce(SEED, AS_OF, names);
  const expected = toCsv(rows);
  const problems = [...listProblems(names), ...workforceProblems(rows, AS_OF, names)];
  if (check) {
    let actual: string | null = null;
    try { actual = readFileSync(join(ROOT, OUTPUT), 'utf8').replaceAll('\r\n', '\n'); } catch { /* reported below */ }
    if (actual !== expected) problems.push(`${OUTPUT} is missing or does not match the generator: run npm run generate:workforce`);
  } else if (!problems.length) {
    writeFileSync(join(ROOT, OUTPUT), expected);
  }
  report(problems, `Synthetic workforce: ${rows.length} people, every rule holds; ${OUTPUT} ${check ? 'current' : 'written'}.`);
}
