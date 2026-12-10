/**
 * Realistic, fictional names ([ADR-006](../../docs/engineering/decisions/006-realistic-names.md)).
 *
 * The list holds the women's and men's first names and the surnames carried by at least
 * MINIMUM_CARRIERS people registered in Sweden on 31 December 2020, with how many people carry
 * each. Source: Statistics Sweden (SCB), via Dahlgren (2021), CC BY 4.0. It keeps no country of
 * birth and nothing else about the carriers. A full name is a first name and a surname drawn
 * independently, in proportion to their carriers, so a name says nothing about the person it is
 * given to, and nothing else about that person depends on it.
 */
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT} from './repo.ts';

export const NAMES_FILE = 'huggingface/dataset/names-sweden-2020.json';
/** No name carried by fewer people is used: a rarer surname could point at one family. */
export const MINIMUM_CARRIERS = 200;
/**
 * The site's eight people (public/data/seed.json) carry the first eight names drawn from this
 * seed, "SEED" in ASCII, that an estimated MINIMUM_SHARED_ON_SITE real people share.
 */
export const SITE_NAME_SEED = 0x53454544;
/**
 * The site is public and shows its people in HR situations, such as being offboarded, so each of
 * its names must be one that many real people share, never one that may single out a person.
 */
export const MINIMUM_SHARED_ON_SITE = 20;
export const LICENCE_URL = 'https://creativecommons.org/licenses/by/4.0/';

export type Entry = readonly [name: string, carriers: number];
export type NameList = {
  readonly source: string;
  readonly licence: string;
  readonly licenceUrl: string;
  readonly changes: string;
  readonly doi: string;
  readonly referenceDate: string;
  readonly minimumCarriers: number;
  /** Carriers of every name in the source, those under the minimum included: the population each list describes. */
  readonly carriersInSource: {readonly women: number; readonly men: number; readonly surnames: number};
  readonly women: readonly Entry[];
  readonly men: readonly Entry[];
  readonly surnames: readonly Entry[];
};

export const LISTS = ['women', 'men', 'surnames'] as const;

/**
 * Full names never given, because a reader could take them for a well-known person. Each is made of
 * listed parts, so it could otherwise be drawn. Gathered on 2026-12-06 from well-known Swedes and
 * from reading the drawn names; add any other that someone recognises, then regenerate. Not exhaustive.
 */
export const EXCLUDED_NAMES: ReadonlySet<string> = new Set([
  'Alicia Vikander', 'Annie Lööf', 'Astrid Lindgren', 'Benny Andersson', 'Björn Borg', 'Frida Karlsson',
  'Greta Thunberg', 'Göran Persson', 'Henrik Lundqvist', 'Ingemar Stenmark', 'Ingmar Bergman', 'Ingrid Bergman',
  'Jacob Wallenberg', 'Jimmie Åkesson', 'Jonas Gardell', 'Kenneth Eriksson', 'Kent Ekeroth', 'Kjell Eriksson',
  'Leif Johansson', 'Lena Philipsson', 'Magdalena Andersson', 'Marie Fredriksson', 'Mats Sundin', 'Mats Wilander',
  'Max von Sydow', 'Pernilla Wiberg', 'Peter Forsberg', 'Raoul Wallenberg', 'Sanna Nielsen', 'Sarah Sjöström',
  'Selma Lagerlöf', 'Stefan Edberg', 'Sven-Göran Eriksson', 'Tomas Ledin', 'Ulf Kristersson', 'Ulf Lundell',
  'Zara Larsson',
]);

export function loadNames(root = ROOT): NameList {
  return JSON.parse(readFileSync(join(root, NAMES_FILE), 'utf8')) as NameList;
}

const carriers = (entries: readonly Entry[]): number => entries.reduce((sum, [, n]) => sum + n, 0);

/** Picks an entry in proportion to its carriers, given one uniform draw in [0, 1). */
function weightedPicker(entries: readonly Entry[]): (u: number) => string {
  const cumulative: number[] = [];
  let total = 0;
  for (const [, n] of entries) {
    total += n;
    cumulative.push(total);
  }
  return u => {
    const target = u * total;
    let lo = 0;
    let hi = cumulative.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumulative[mid]! > target) hi = mid;
      else lo = mid + 1;
    }
    return entries[lo]![0];
  };
}

/** Attempts at a name not yet given before the drawer gives up: far more than a small roster needs. */
const ATTEMPTS = 1000;

/**
 * Draws unique full names from a seeded uniform source. Each attempt takes three draws: the
 * first-name list (in proportion to the carriers in each), the first name, then the surname. A
 * name that `accept` refuses is drawn again, like a name already given.
 */
export function nameDrawer(list: NameList, next: () => number, accept: (name: string) => boolean = () => true): () => string {
  const women = weightedPicker(list.women);
  const men = weightedPicker(list.men);
  const surname = weightedPicker(list.surnames);
  const womenShare = carriers(list.women) / (carriers(list.women) + carriers(list.men));
  const given = new Set<string>();
  return () => {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const first = next() < womenShare ? women(next()) : men(next());
      const name = `${first} ${surname(next())}`;
      if (!given.has(name) && !EXCLUDED_NAMES.has(name) && accept(name)) {
        given.add(name);
        return name;
      }
    }
    throw new Error(`no unused name after ${ATTEMPTS} attempts`);
  };
}

/**
 * A test for full names: a listed first name, a space and a listed surname, and not an excluded
 * name. Either part may hold a space of its own ("Anna Karin", "von Essen"), so every split is tried.
 */
export function nameChecker(list: NameList): (full: string) => boolean {
  const firsts = new Set([...list.women, ...list.men].map(([name]) => name));
  const lasts = new Set(list.surnames.map(([name]) => name));
  return full => !EXCLUDED_NAMES.has(full)
    && [...full.matchAll(/ /g)].some(({index}) => firsts.has(full.slice(0, index)) && lasts.has(full.slice(index + 1)));
}

/**
 * About how many real people in Sweden carry a full name, if first names and surnames paired at
 * random: carriers of the first name × carriers of the surname ÷ carriers of all surnames. Real
 * names do not pair at random, so this is an estimate, not a count. 0 for a name not on the list.
 */
export function sharedBy(list: NameList): (full: string) => number {
  const firsts = new Map<string, number>();
  for (const [name, n] of [...list.women, ...list.men]) firsts.set(name, (firsts.get(name) ?? 0) + n);
  const lasts = new Map(list.surnames);
  return full => Math.max(0, ...[...full.matchAll(/ /g)].map(({index}) =>
    (firsts.get(full.slice(0, index)) ?? 0) * (lasts.get(full.slice(index + 1)) ?? 0) / list.carriersInSource.surnames));
}

/** Problems with one of the three lists: empty, or holding a blank, rare or repeated name. */
function entryProblems(key: string, entries: readonly Entry[]): string[] {
  const problems = entries.length ? [] : [`${NAMES_FILE}: ${key} is empty`];
  const seen = new Set<string>();
  for (const [name, n] of entries) {
    const trimmed = name.trim();
    if (!trimmed || trimmed !== name) problems.push(`${NAMES_FILE}: ${key} has an empty or padded name "${name}"`);
    if (!Number.isInteger(n) || n < MINIMUM_CARRIERS) problems.push(`${NAMES_FILE}: ${key} "${name}" has ${n} carriers, below ${MINIMUM_CARRIERS}`);
    if (seen.has(name)) problems.push(`${NAMES_FILE}: ${key} lists "${name}" twice`);
    seen.add(name);
  }
  return problems;
}

/** The source's totals must cover the listed names: each is the carriers of every name, rare ones included. */
function totalProblems(list: NameList): string[] {
  return LISTS.filter(key => {
    const total = Number(list.carriersInSource?.[key]);
    return !Number.isFinite(total) || total < carriers(list[key] ?? []);
  }).map(key => `${NAMES_FILE}: carriersInSource.${key} must be at least the carriers listed`);
}

/** Problems with the list itself: its source, its licence and the note of changes, its threshold, totals and entries. */
export function listProblems(list: NameList): string[] {
  return [
    ...(list.source?.includes('Statistics Sweden') ? [] : [`${NAMES_FILE}: the source must name Statistics Sweden`]),
    ...(list.licence === 'CC BY 4.0' && list.licenceUrl === LICENCE_URL ? [] : [`${NAMES_FILE}: the licence must be CC BY 4.0, with its URL`]),
    ...(list.changes?.trim() ? [] : [`${NAMES_FILE}: changes must say how the list was adapted from its source`]),
    ...(list.minimumCarriers === MINIMUM_CARRIERS ? [] : [`${NAMES_FILE}: minimumCarriers must be ${MINIMUM_CARRIERS}`]),
    ...totalProblems(list),
    ...LISTS.flatMap(key => entryProblems(key, list[key] ?? [])),
  ];
}
