// Chooses what belongs into one round: never two places so close that a finger on a phone would cover both.
import type { Rng } from '@zero1/core';
import { WONDERS } from './countries.ts';
import { PLACES, type Place } from './places.ts';

/** Oceans lie on the map of the continents. The biggest one is seen at both edges. */
export const OCEANS: Record<string, readonly (readonly [number, number])[]> = {
  pacific: [[215, 560], [1880, 400]], atlantic: [[728, 372]], indian: [[1370, 690]], arctic: [[930, 62]], southern: [[1010, 868]],
};
export const isOcean = (id: string) => id in OCEANS;
const boxAt = ([x, y]: readonly [number, number]): Place => [x, y, x - 60, y - 60, x + 60, y + 60];
export const placeOf = (map: string, id: string): Place => (isOcean(id) ? boxAt(OCEANS[id][0]) : PLACES[map].lands[id]);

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
  if (map === 'continents' || map === 'world') return { x: 0, y: 0, width, height };
  // Lebanon, too, but without so much of the sea.
  const boxes = (map === 'lebanon' ? Object.keys(PLACES.lebanon.lands) : ids).map((id) => placeOf(map, id));
  const [left, top, right, bottom] = [Math.min(...boxes.map((box) => box[2])), Math.min(...boxes.map((box) => box[3])), Math.max(...boxes.map((box) => box[4])), Math.max(...boxes.map((box) => box[5]))];
  const wide = Math.min(width, Math.max(width * CLOSEST, (right - left) * 1.12));
  const high = Math.min(height, Math.max(height * CLOSEST, (bottom - top) * 1.12));
  const inside = (middle: number, size: number, all: number) => Math.min(all - size, Math.max(0, middle - size / 2));
  return { x: inside((left + right) / 2, wide, width), y: inside((top + bottom) / 2, high, height), width: wide, height: high };
}

/** On the smallest phone a map is about 320 x 230 pixels, and a finger needs 44. */
export function isRoomy(map: string, ids: readonly string[]): boolean {
  const view = viewOf(map, ids);
  // An upright map such as that of Lebanon gets the whole height of a screen.
  const apart = Math.max(view.width * 0.137, view.height * (map === 'lebanon' ? 0.137 : 0.19));
  const spots = ids.flatMap((id) => (isOcean(id) ? OCEANS[id] : [placeOf(map, id)]));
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

export interface Lodger {
  id: string;
  /** Every place that is right. */
  homes: string[];
}
/** So many can stand around one place. */
const CROWD = 3;

/** Places on the map and the animals that live there. Every place gets at least one. */
export function herdsFor(rng: Rng, animals: readonly Lodger[], counts: readonly { places: number; things: number }[], shuffle: boolean): { places: string[]; things: Lodger[] }[] {
  const uses = new Map<string, number>();
  const used = (id: string) => uses.get(id) ?? 0;
  const seldom = <T,>(items: readonly T[], idOf: (item: T) => string) => (shuffle ? rng.shuffle(items) : [...items]).sort((a, b) => used(idOf(a)) - used(idOf(b)));
  const known = [...new Set(animals.flatMap(({ homes }) => homes))];
  return counts.map((count) => {
    const places: string[] = [];
    const things: Lodger[] = [];
    const lodgers = (place: string) => things.filter(({ homes }) => homes.find((home) => places.includes(home)) === place).length;
    for (const place of seldom(known, (id) => id)) {
      const [animal] = seldom(animals.filter((one) => one.homes.includes(place) && !things.includes(one)), ({ id }) => id);
      if (!animal || places.length >= count.places) continue;
      places.push(place);
      things.push(animal);
    }
    for (const animal of seldom(animals, ({ id }) => id)) {
      const home = animal.homes.find((one) => places.includes(one));
      if (home && things.length < count.things && !things.includes(animal) && lodgers(home) < CROWD) things.push(animal);
    }
    for (const id of [...places, ...things.map((thing) => thing.id)]) uses.set(id, used(id) + 1);
    return { places: rng.shuffle(places), things: rng.shuffle(things).map(({ id, homes }) => ({ id, homes: homes.filter((home) => places.includes(home)) })) };
  });
}
