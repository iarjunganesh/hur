/**
 * Write the name list ([ADR-006](../docs/engineering/decisions/006-realistic-names.md)) from Statistics Sweden's
 * name statistics, as published by Dahlgren (2021), https://doi.org/10.5878/s91g-y391, CC BY 4.0.
 *
 *   node scripts/derive-names.ts <folder>
 *
 * <folder> holds women_wide.csv, men_wide.csv and lastname_wide.csv from that dataset's ZIP
 * (about 230 MB, not kept in the repository). It must be inside the repository, for example the
 * ignored scratch folder .tmp/names, so a mistyped or invented path cannot make the script read
 * from anywhere else on the machine. Only two columns are read: the name and `total`,
 * the number of people registered in Sweden on 31 December 2020 who carry it. The country-of-birth
 * columns are never read. Names with fewer than MINIMUM_CARRIERS carriers are dropped.
 */
import {readFileSync, writeFileSync} from 'node:fs';
import {join, resolve, sep} from 'node:path';
import {ROOT, isMain, report} from './lib/repo.ts';
import {LICENCE_URL, LISTS, MINIMUM_CARRIERS, NAMES_FILE, listProblems, type Entry, type NameList} from './lib/names.ts';

export const SOURCE_FILES = {women: 'women_wide.csv', men: 'men_wide.csv', surnames: 'lastname_wide.csv'} as const;

export const METADATA = {
  source: 'Statistics Sweden (SCB): names of people registered in Sweden on 31 December 2020, as published in Dahlgren, P. M. (2021), Statistik över namn efter födelseland 2020, Svensk nationell datatjänst',
  licence: 'CC BY 4.0',
  licenceUrl: LICENCE_URL,
  changes: `Adapted: only each name and its total carriers are kept, for names with at least ${MINIMUM_CARRIERS} carriers; the country-of-birth columns and rarer names are removed. carriersInSource sums every name in the source.`,
  doi: 'https://doi.org/10.5878/s91g-y391',
  referenceDate: '2020-12-31',
  minimumCarriers: MINIMUM_CARRIERS,
} as const;

const byCodePoint = (a: string, b: string): number => (a < b ? -1 : Number(a > b));

/**
 * Name and total carriers from a wide CSV: the header is skipped, and so is every other column.
 * `entries` holds the names with at least `minimum` carriers; `carriers` sums every name.
 */
export function parseWide(text: string, minimum = MINIMUM_CARRIERS): {entries: Entry[]; carriers: number} {
  const entries: Entry[] = [];
  let carriers = 0;
  for (const line of text.split(/\r?\n/).slice(1)) {
    const match = /^"((?:[^"]|"")*)",(\d+),/.exec(line);
    if (!match) continue;
    const n = Number(match[2]);
    carriers += n;
    if (n >= minimum) entries.push([match[1]!.replaceAll('""', '"'), n]);
  }
  return {entries: entries.sort((a, b) => b[1] - a[1] || byCodePoint(a[0], b[0])), carriers};
}

/** The list as JSON, one entry per line, so a change to it reads well in a diff. */
export function renderNames(list: NameList): string {
  const entries = (key: (typeof LISTS)[number]): string => list[key].map(entry => `    ${JSON.stringify(entry)}`).join(',\n');
  const head = [...Object.keys(METADATA), 'carriersInSource'].map(key => `  ${JSON.stringify(key)}: ${JSON.stringify(list[key as keyof NameList])}`);
  return `{\n${head.join(',\n')},\n${LISTS.map(key => `  "${key}": [\n${entries(key)}\n  ]`).join(',\n')}\n}\n`;
}

/** The folder argument as an absolute path, or undefined unless it lies inside `root`. */
export function sourceFolder(argument: string | undefined, root = ROOT): string | undefined {
  if (!argument) return undefined;
  const base = resolve(root);
  const folder = resolve(base, argument);
  return folder.startsWith(base + sep) ? folder : undefined;
}

if (isMain(import.meta.url)) {
  const folder = sourceFolder(process.argv[2]);
  if (!folder) {
    console.error('Usage: node scripts/derive-names.ts <folder inside the repository, such as .tmp/names, with women_wide.csv, men_wide.csv and lastname_wide.csv>');
    process.exit(1);
  }
  const parsed = Object.fromEntries(LISTS.map(key => [key, parseWide(readFileSync(join(folder, SOURCE_FILES[key]), 'utf8'))] as const));
  const list = {
    ...METADATA,
    carriersInSource: Object.fromEntries(LISTS.map(key => [key, parsed[key]!.carriers])),
    ...Object.fromEntries(LISTS.map(key => [key, parsed[key]!.entries])),
  } as unknown as NameList;
  const problems = listProblems(list);
  if (!problems.length) writeFileSync(join(ROOT, NAMES_FILE), renderNames(list));
  report(problems, `${NAMES_FILE} written: ${LISTS.map(key => `${list[key].length} ${key}`).join(', ')}; carriers in source ${JSON.stringify(list.carriersInSource)}.`);
}
