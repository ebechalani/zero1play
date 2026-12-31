// A clever explorer turns the stone that tells most. Hints come from here, and the number of stones
// that a round needs. A `world` is one way in which the treasures could be hidden.
import { stepsBetween, stonesOf, type Beach } from './hex.ts';

export type World = readonly number[];

/** What a stone says: the steps to the nearest treasure that is still hidden. */
export const readingOf = (stone: number, hidden: World, cols: number) => Math.min(...hidden.map((place) => stepsBetween(stone, place, cols)));

/** Every way to hide one or two treasures below the stones that are not turned yet. */
function worldsBelow(closed: readonly number[], count: number): World[] {
  if (count === 1) return closed.map((stone) => [stone]);
  return closed.flatMap((one, i) => closed.slice(i + 1).map((other) => [one, other]));
}

/** What is still possible after these stones were turned. */
export function possibleWorlds(beach: Beach, turned: readonly number[], hidden: World): World[] {
  const closed = stonesOf(beach).filter((stone) => !turned.includes(stone));
  const said = turned.map((stone) => [stone, readingOf(stone, hidden, beach.cols)] as const);
  return worldsBelow(closed, hidden.length).filter((world) => said.every(([stone, reading]) => readingOf(stone, world, beach.cols) === reading));
}

/** The stone after which the fewest places are left, on average. Only where a treasure can be: that is how children think. */
export function bestStone(beach: Beach, worlds: readonly World[]): number {
  let best = { stone: -1, left: Infinity };
  for (const stone of new Set(worlds.flat())) {
    const groups: number[] = [];
    for (const world of worlds) {
      const reading = readingOf(stone, world, beach.cols);
      groups[reading] = (groups[reading] ?? 0) + 1;
    }
    // Zero steps: the treasure is here. That is the end, or the search for the other one gets much easier.
    const found = worlds[0].length === 1 ? 0 : 0.3;
    const left = groups.reduce((sum, size, reading) => sum + size * size * (reading === 0 ? found : 1), 0);
    if (left < best.left) best = { stone, left };
  }
  return best.stone;
}

/** The stones that a clever explorer turns until all is found. */
export function explore(beach: Beach, treasures: World): number[] {
  const turned: number[] = [];
  let hidden = treasures;
  while (hidden.length > 0) {
    const stone = bestStone(beach, possibleWorlds(beach, turned, hidden));
    turned.push(stone);
    hidden = hidden.filter((place) => place !== stone);
  }
  return turned;
}

/** So many stones are still few. A clever explorer has luck as well, and nobody has to be one. */
export const fewFor = (clever: number) => clever + Math.ceil(clever / 2) + 1;

/** The half of the closed stones that can be forgotten: first where nothing can be, then what lies far away. */
export function fadedHalf(beach: Beach, turned: readonly number[], hidden: World): number[] {
  const possible = new Set(possibleWorlds(beach, turned, hidden).flat());
  const closed = stonesOf(beach).filter((stone) => !turned.includes(stone));
  const worth = (stone: number) => (possible.has(stone) ? 0 : 100) + readingOf(stone, hidden, beach.cols);
  return closed
    .filter((stone) => !hidden.includes(stone))
    .sort((a, b) => worth(b) - worth(a))
    .slice(0, Math.floor(closed.length / 2));
}
