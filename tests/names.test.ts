import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {EXCLUDED_NAMES, MINIMUM_CARRIERS, MINIMUM_SHARED_ON_SITE, NAMES_FILE, SITE_NAME_SEED, listProblems, loadNames, nameChecker, nameDrawer, sharedBy, type NameList} from '../scripts/lib/names.ts';
import {METADATA, parseWide, renderNames, sourceFolder} from '../scripts/derive-names.ts';
import {random} from '../scripts/generate-workforce.ts';

const names = loadNames();
const small: NameList = {
  ...METADATA,
  carriersInSource: {women: 1000, men: 400, surnames: 3000},
  women: [['Anna Karin', 600], ['Eva', 200]],
  men: [['Lars', 200]],
  surnames: [['von Essen', 300], ['Ali', 900]],
};
/** A uniform source that replays fixed draws. */
const replay = (...draws: number[]): (() => number) => () => draws.shift() ?? 0;

test('the committed name list is Statistics Sweden\'s, above the threshold, without repeats', () => {
  assert.deepEqual(listProblems(names), []);
  assert.deepEqual([names.women.length, names.men.length, names.surnames.length], [1729, 1670, 4384]);
  assert.deepEqual([names.women[0], names.men[0], names.surnames[0]], [['Anna', 97287], ['Lars', 83360], ['Andersson', 223428]]);
  assert.deepEqual(names.carriersInSource, {women: 4956445, men: 5053993, surnames: 9460833});
  assert.equal(readFileSync(new URL(`../${NAMES_FILE}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n'), renderNames(names));
});

test('every excluded name is made of listed parts, so excluding it matters', () => {
  const firsts = new Set([...names.women, ...names.men].map(([n]) => n));
  const lasts = new Set(names.surnames.map(([n]) => n));
  const drawable = (full: string): boolean => [...full.matchAll(/ /g)].some(({index}) => firsts.has(full.slice(0, index)) && lasts.has(full.slice(index + 1)));
  for (const name of EXCLUDED_NAMES) {
    assert.ok(drawable(name), `${name} could never be drawn`);
    assert.ok(!nameChecker(names)(name), `${name} passes the check`);
  }
});

test('names are drawn in proportion to their carriers, without repeats or excluded names', () => {
  // Women carry 800 of 1000 first-name carriers: a draw below 0.8 picks the women's list.
  const draw = nameDrawer(small, replay(0.1, 0.5, 0.1, 0.9, 0.99, 0.99, 0.1, 0.5, 0.1, 0.1, 0.5, 0.9));
  assert.equal(draw(), 'Anna Karin von Essen');
  assert.equal(draw(), 'Lars Ali');
  assert.equal(draw(), 'Anna Karin Ali'); // first the draws of a name already given, then fresh ones
  const famous: NameList = {...small, women: [['Astrid', 300]], men: [['Lars', 200]], surnames: [['Lindgren', 300]]};
  assert.throws(() => nameDrawer(famous, replay())(), /no unused name/);
});

test('a full name passes only as a listed first name and a listed surname, either with spaces', () => {
  const listed = nameChecker(small);
  for (const name of ['Anna Karin von Essen', 'Eva Ali', 'Lars von Essen']) assert.ok(listed(name), name);
  for (const name of ['Anna', 'Karin Ali', 'Eva  Ali', 'Demo Person A', 'Ali Eva', '']) assert.ok(!listed(name), name);
});

test('a list with a missing source, licence link or note of changes, short totals, a rare, padded or repeated name, or an empty part is reported', () => {
  const bad = {
    ...small, source: 'SCB', licenceUrl: '', changes: ' ', minimumCarriers: 5,
    carriersInSource: {women: 600, men: Number.NaN, surnames: 1200},
    women: [[' Eva', 200], ['Eva', 199], ['Eva', 300]], men: [],
  } as unknown as NameList;
  assert.deepEqual(listProblems(bad), [
    `${NAMES_FILE}: the source must name Statistics Sweden`,
    `${NAMES_FILE}: the licence must be CC BY 4.0, with its URL`,
    `${NAMES_FILE}: changes must say how the list was adapted from its source`,
    `${NAMES_FILE}: minimumCarriers must be ${MINIMUM_CARRIERS}`,
    `${NAMES_FILE}: carriersInSource.women must be at least the carriers listed`,
    `${NAMES_FILE}: carriersInSource.men must be at least the carriers listed`,
    `${NAMES_FILE}: women has an empty or padded name " Eva"`,
    `${NAMES_FILE}: women "Eva" has 199 carriers, below ${MINIMUM_CARRIERS}`,
    `${NAMES_FILE}: women lists "Eva" twice`,
    `${NAMES_FILE}: men is empty`,
  ]);
});

test('the derivation reads only the name and the total, keeps common names and sorts them', () => {
  const csv = '"name","total","unspecified","unknown","afg"\n"Rare",199,0,0,0\n"Lind",250,1,0,3\n"Berg",900,0,0,0\n"Ahl",250,0,0,0\r\n"O""Brien",400,0,0,1\nbroken line\n';
  assert.deepEqual(parseWide(csv), {entries: [['Berg', 900], ['O"Brien', 400], ['Ahl', 250], ['Lind', 250]], carriers: 1999});
  const rendered = renderNames(small);
  assert.deepEqual(JSON.parse(rendered), small);
  assert.ok(rendered.includes('\n    ["Anna Karin",600],\n'));
});

test('the derivation reads only from a folder inside the repository', () => {
  const root = resolve('repo');
  assert.equal(sourceFolder('.tmp/names', root), join(root, '.tmp', 'names'));
  assert.equal(sourceFolder(join(root, 'data'), root), join(root, 'data'));
  for (const outside of [undefined, '', '.', '..', '../elsewhere', '.tmp/../../elsewhere', `${root}-other`, resolve('/')]) {
    assert.equal(sourceFolder(outside, root), undefined, String(outside));
  }
});

test('a full name is estimated to be shared in proportion to the carriers of both its parts', () => {
  const shared = sharedBy(small);
  assert.equal(shared('Anna Karin Ali'), 600 * 900 / 3000);
  assert.equal(shared('Lars von Essen'), 200 * 300 / 3000);
  assert.equal(shared('Demo Person'), 0);
  assert.equal(shared(''), 0);
  const both: NameList = {...small, men: [['Eva', 200]]};
  assert.equal(sharedBy(both)('Eva Ali'), 400 * 900 / 3000); // a first name on both lists counts both
});

test('the site\'s eight people carry the first eight widely shared names drawn from the site seed', () => {
  const seed = JSON.parse(readFileSync(new URL('../public/data/seed.json', import.meta.url), 'utf8')) as {employees: {name: string}[]};
  const shared = sharedBy(names);
  const draw = nameDrawer(names, random(SITE_NAME_SEED), name => shared(name) >= MINIMUM_SHARED_ON_SITE);
  assert.deepEqual(seed.employees.map(e => e.name), seed.employees.map(() => draw()));
});

test('a drawer skips the names its rule refuses', () => {
  const draw = nameDrawer(small, replay(0.1, 0.5, 0.1, 0.9, 0.99, 0.99), name => name !== 'Anna Karin von Essen');
  assert.equal(draw(), 'Lars Ali');
});
