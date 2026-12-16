import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EVIDENCE_GATE, OFFBOARDING, SYSTEM, darkSource, regionProblems, type Diagram} from '../src/web/lib/diagrams.ts';
import {MASTERS, SITE_COPIES, checkMaster, siteCopy, variant} from '../scripts/render-assets.ts';

const DIAGRAMS = [EVIDENCE_GATE, SYSTEM, OFFBOARDING];
const read = (rel: string): string => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
/** The site copy behind a diagram: its src, relative to public/. */
const copyOf = (d: Diagram): string => `public/${d.src.replace(/^\.\//, '')}`;

test('every region of the three site diagrams lies inside its image and has a name and a meaning', () => {
  for (const d of DIAGRAMS) assert.deepEqual(regionProblems(d), [], d.id);
  assert.equal(new Set(DIAGRAMS.map(d => d.id)).size, DIAGRAMS.length);
  for (const d of DIAGRAMS) assert.equal(new Set(d.regions.map(r => r[4])).size, d.regions.length, `${d.id}: region names repeat`);
});

test('a region outside the image, or without a name or meaning, is reported', () => {
  const broken: Diagram = {...EVIDENCE_GATE, regions: [[1100, 0, 200, 50, 'Wide', 'Past the right edge'], [0, 0, 10, 10, ' ', 'x'], [0, 0, 0, 10, 'Flat', 'No width']]};
  assert.deepEqual(regionProblems(broken), [
    'evidence-gate: region "Wide" lies outside the 1200×560 image',
    'evidence-gate: a region has no label or no detail',
    'evidence-gate: region "Flat" lies outside the 1200×560 image',
  ]);
});

test('each site diagram is the light variant of a master, with its dark variant beside it, at the master\'s own size', () => {
  const copies = Object.entries(SITE_COPIES);
  assert.equal(copies.length, DIAGRAMS.length);
  for (const [master] of copies) assert.ok(MASTERS.includes(master), `${master} is not a master`);
  for (const d of DIAGRAMS) {
    const entry = copies.find(([, copy]) => copy === copyOf(d));
    assert.ok(entry, `${d.src} is not a site copy`);
    const svg = read(entry[0]);
    assert.ok(svg.includes(`viewBox="0 0 ${d.width} ${d.height}"`), `${d.id}: size differs from ${entry[0]}`);
    assert.equal(read(copyOf(d)), variant(svg, 'light', entry[0]), `${copyOf(d)} is stale: run npm run render`);
    const dark = `public/${darkSource(d).replace(/^\.\//, '')}`;
    assert.equal(siteCopy(entry[0], 'dark'), dark);
    assert.equal(read(dark), variant(svg, 'dark', entry[0]), `${dark} is stale: run npm run render`);
  }
});

test('a missing or stale site copy is reported by the asset check', () => {
  const [master, copy] = Object.entries(SITE_COPIES)[0]!;
  const svg = read(master);
  const current = (path: string): string | null => read(path);
  assert.ok(!checkMaster(master, svg, current).some(p => p.startsWith(copy)));
  const stale = (path: string): string | null => (path === copy ? null : read(path));
  assert.ok(checkMaster(master, svg, stale).includes(`${copy} is missing or out of date: run npm run render`));
});
