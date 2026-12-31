// What stands on which sheet of paper.
import type { AnimalRound, LandRound, MapRound, WonderRound } from './logic.ts';
import { WONDERS } from './countries.ts';
import { isOcean, OCEANS, placeOf, viewOf, type Lodger } from './plan.ts';

/** So many places have room on one map, and so many pictures below it. */
const MOST = 8;
/** Numbers may be closer to each other than fingers: this share of the map lies between two of them. */
const APART = 0.066;
function isLegible(map: string, ids: readonly string[]): boolean {
  const apart = viewOf(map, ids).width * APART;
  const spots = ids.map((id) => (isOcean(id) ? OCEANS[id][0] : placeOf(map, id)));
  return spots.every(([x, y], i) => spots.every(([a, b], j) => j <= i || Math.hypot(a - x, b - y) >= apart));
}

/** Fills one sheet after the other. Places that are too close to each other come on different ones. */
function sheets(map: string, ids: readonly string[], landOf: (id: string) => string = (id) => id): string[][] {
  const pages: string[][] = [];
  for (const id of new Set(ids)) {
    const page = pages.find((one) => one.length < MOST && isLegible(map, [...one, id].map(landOf)));
    if (page) page.push(id);
    else pages.push([id]);
  }
  // A sheet with a single place is not worth its paper.
  return pages.filter((page, i) => i === 0 || page.length > 2);
}

export interface LandSheet {
  kind: 'lands';
  map: LandRound['map'];
  ids: string[];
  capitals: boolean;
  /** The names to choose from are printed. */
  words: boolean;
}
export interface AnimalSheet {
  kind: 'animals';
  by: AnimalRound['by'];
  places: string[];
  things: Lodger[];
}
export interface WonderSheet {
  kind: 'wonders';
  ids: string[];
  names: boolean;
}
export type Sheet = LandSheet | AnimalSheet | WonderSheet;

/** `homesOf` knows every home of an animal. A round only knows those that are on its own map, but on paper all places stand together. */
export function sheetsFor(rounds: readonly MapRound[], homesOf: (id: string, by: AnimalRound['by']) => readonly string[]): Sheet[] {
  const animals = rounds.filter((round): round is AnimalRound => round.kind === 'animals');
  if (animals.length > 0) {
    const [{ by }] = animals;
    const places = [...new Set(animals.flatMap((round) => round.places))];
    const things = [...new Set(animals.flatMap((round) => round.things.map(({ id }) => id)))].map((id): Lodger => ({ id, homes: homesOf(id, by).filter((home) => places.includes(home)) }));
    return Array.from({ length: Math.ceil(things.length / MOST) }, (_, i) => ({ kind: 'animals' as const, by, places, things: things.slice(i * MOST, (i + 1) * MOST) })).filter((sheet, i) => i === 0 || sheet.things.length > 2);
  }
  const wonders = rounds.filter((round): round is WonderRound => round.kind === 'wonders');
  if (wonders.length > 0) return sheets('world', wonders.flatMap(({ ids }) => ids), (id) => WONDERS[id]).map((ids) => ({ kind: 'wonders', ids, names: wonders[0].names }));
  const lands = rounds.filter((round): round is LandRound => round.kind === 'put' || round.kind === 'find');
  if (lands.length === 0) return [];
  const [{ map, shapes }] = lands;
  return sheets(map, lands.flatMap(({ ids }) => ids)).map((ids) => ({ kind: 'lands', map, ids, capitals: lands.some(({ capitals }) => capitals), words: shapes }));
}
