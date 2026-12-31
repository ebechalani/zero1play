// Chooses what belongs into one round: never two places so close that a finger on a phone would cover both.
import type { Rng } from '@zero1/core';
import { WONDERS } from './countries.ts';
import { PLACES, type Place } from './places.ts';

type Point = readonly [number, number];
/** Oceans lie on the map of the continents. The biggest one is seen at both edges. */
export const OCEANS: Record<string, readonly Point[]> = {
  pacific: [[240, 590], [1790, 430]], atlantic: [[728, 372]], indian: [[1370, 690]], arctic: [[930, 62]], southern: [[1010, 868]],
};
export const isOcean = (id: string) => id in OCEANS;
const boxAt = ([x, y]: Point): Place => [x, y, x - 60, y - 60, x + 60, y + 60];
/** Where the picture of a habitat stands on the map of the continents: in a region where it is really like that. */
export const LANDSCAPES: Record<string, Point> = {
  forest: [1400, 196], savanna: [1112, 640], jungle: [650, 555], desert: [1010, 372], sea: [1770, 470], arctic: [960, 66], antarctica: [1230, 982],
};
export const placeOf = (map: string, id: string): Place => (isOcean(id) ? boxAt(OCEANS[id][0]) : (PLACES[map].lands[id] ?? boxAt(LANDSCAPES[id])));

/** More points of the oceans, to know which one is nearest to a finger. */
const WATERS: readonly (readonly [string, number, number])[] = [
  ...Object.entries(OCEANS).filter(([id]) => id !== 'arctic' && id !== 'southern').flatMap(([id, points]) => points.map(([x, y]) => [id, x, y] as const)),
  ['atlantic', 870, 700], ['atlantic', 760, 230], ['pacific', 230, 800], ['pacific', 1950, 740], ['pacific', 1900, 300], ['pacific', 1830, 610], ['pacific', 60, 300], ['indian', 1300, 560], ['indian', 1500, 780],
];
/** The ocean at a point of the map of the continents. Smaller seas have no name here. */
export function oceanAt({ x, y }: { x: number; y: number }): string | undefined {
  if (y > 845) return 'southern';
  if (y < 62 || (y < 112 && x > 760)) return 'arctic';
  if ((x > 905 && x < 1240 && y < 330) || (x > 310 && x < 640 && y < 170)) return undefined;
  return WATERS.toSorted((a, b) => Math.hypot(a[1] - x, a[2] - y) - Math.hypot(b[1] - x, b[2] - y))[0][0];
}

export interface View {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** The world is always seen as a whole, everything else comes closer. */
const CLOSEST = 0.2;
export function viewOf(map: string, ids: readonly string[]): View {
  const [width, height] = PLACES[map].size;
  // Only the empty water at both sides may be cut off.
  if (map === 'continents' || map === 'world') return { x: 130, y: 0, width: 1740, height: map === 'world' ? height : 1028 };
  // Lebanon, too, but without so much of the sea.
  const boxes = (map === 'lebanon' ? Object.keys(PLACES.lebanon.lands) : ids).map((id) => placeOf(map, id));
  const [left, top, right, bottom] = [Math.min(...boxes.map((box) => box[2])), Math.min(...boxes.map((box) => box[3])), Math.max(...boxes.map((box) => box[4])), Math.max(...boxes.map((box) => box[5]))];
  const wide = Math.min(width, Math.max(width * CLOSEST, (right - left) * 1.12));
  const high = Math.min(height, Math.max(height * CLOSEST, (bottom - top) * 1.12));
  const inside = (middle: number, size: number, all: number) => Math.min(all - size, Math.max(0, middle - size / 2));
  return { x: inside((left + right) / 2, wide, width), y: inside((top + bottom) / 2, high, height), width: wide, height: high };
}

const spotsOf = (map: string, ids: readonly string[]) => ids.flatMap((id): Point[] => (isOcean(id) ? [...OCEANS[id]] : [[placeOf(map, id)[0], placeOf(map, id)[1]]]));
/** How far the two closest places are from each other, on the map. */
export function closest(map: string, ids: readonly string[]): number {
  const spots = spotsOf(map, ids);
  return Math.min(...spots.flatMap(([x, y], i) => spots.slice(i + 1).map(([a, b]) => Math.hypot(a - x, b - y))));
}

/** On the smallest phone a map is about 320 x 230 pixels, and a finger needs 44. */
export function isRoomy(map: string, ids: readonly string[]): boolean {
  const view = viewOf(map, ids);
  // An upright map such as that of Lebanon gets the whole height of a screen.
  const apart = Math.max(view.width * 0.137, view.height * (map === 'lebanon' ? 0.137 : 0.19));
  const spots = spotsOf(map, ids);
  return spots.every(([x, y], i) => spots.every(([a, b], j) => j <= i || Math.hypot(a - x, b - y) >= apart));
}

/**
 * Sets of names, one for each round. Whoever was not asked yet comes first, and `first` belongs to the first round.
 * A set can be smaller than wanted when nobody else fits beside it.
 */
export function setsFor(rng: Rng, map: string, pool: readonly string[], counts: readonly number[], { shuffle, first, fits = isRoomy }: { shuffle: boolean; first?: string; fits?: (map: string, ids: string[]) => boolean }): string[][] {
  const uses = new Map(pool.map((id) => [id, 0]));
  return counts.map((count, round) => {
    const order = shuffle ? rng.shuffle(pool) : [...pool];
    const queue = order.toSorted((a, b) => uses.get(a)! - uses.get(b)!);
    if (round === 0 && first && queue.includes(first)) queue.unshift(...queue.splice(queue.indexOf(first), 1));
    // Several tries: a set around another name may hold more.
    let best: string[] = [];
    for (let start = 0; start < (round === 0 && first ? 1 : Math.min(5, queue.length)) && best.length < count; start++) {
      const set: string[] = [];
      for (const id of [...queue.slice(start), ...queue.slice(0, start)]) if (set.length < count && (set.length === 0 || fits(map, [...set, id]))) set.push(id);
      if (set.length > best.length) best = set;
    }
    for (const id of best) uses.set(id, uses.get(id)! + 1);
    return shuffle ? rng.shuffle(best) : best;
  });
}

/** Names stand below the places, so they need more room than a finger. */
export const wondersFit = (_: string, ids: string[]) =>
  ids.every((one, i) => ids.every((other, j) => {
    const [[x, y], [a, b]] = [one, other].map((id) => placeOf('world', WONDERS[id]));
    return j <= i || Math.abs(a - x) >= 330 || Math.abs(b - y) >= 270;
  }));

/** The middle of a place for animals. */
export const homeAt = (id: string): Point => LANDSCAPES[id] ?? [placeOf('continents', id)[0], placeOf('continents', id)[1]];

export interface Lodger {
  id: string;
  /** Every place that is right. */
  homes: string[];
}
/** So many can stand around one place. */
const CROWD = 3;

/**
 * Places on the map and the animals that live there. Every place gets at least one. Some animals are at home in two
 * of them, and the child decides. So a place has room for everybody who could live there, whoever comes first.
 */
export function herdsFor(rng: Rng, animals: readonly Lodger[], counts: readonly { places: number; things: number }[], shuffle: boolean): { places: string[]; things: Lodger[] }[] {
  const uses = new Map<string, number>();
  const used = (id: string) => uses.get(id) ?? 0;
  const seldom = <T,>(items: readonly T[], idOf: (item: T) => string) => (shuffle ? rng.shuffle(items) : [...items]).sort((a, b) => used(idOf(a)) - used(idOf(b)));
  const known = [...new Set(animals.flatMap(({ homes }) => homes))];
  return counts.map((count) => {
    const places: string[] = [];
    const things: Lodger[] = [];
    const isRoomy = (place: string, others: readonly Lodger[]) => others.filter(({ homes }) => homes.includes(place)).length <= CROWD;
    for (const place of seldom(known, (id) => id)) {
      if (places.length >= count.places) break;
      const all = [...places, place];
      const animal = seldom(animals.filter((one) => one.homes.includes(place) && !things.includes(one)), ({ id }) => id).find((one) => all.every((home) => isRoomy(home, [...things, one])));
      if (!animal) continue;
      places.push(place);
      things.push(animal);
    }
    for (const animal of seldom(animals, ({ id }) => id)) {
      const isHome = animal.homes.some((home) => places.includes(home));
      if (isHome && things.length < count.things && !things.includes(animal) && places.every((home) => isRoomy(home, [...things, animal]))) things.push(animal);
    }
    for (const id of [...places, ...things.map((thing) => thing.id)]) uses.set(id, used(id) + 1);
    return { places: rng.shuffle(places), things: rng.shuffle(things).map(({ id, homes }) => ({ id, homes: homes.filter((home) => places.includes(home)) })) };
  });
}
