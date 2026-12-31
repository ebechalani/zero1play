// Invents lamps on ropes. The lamps are spread evenly, ropes run between neighbours and never cross.
import { createRng, type Rng } from '@zero1/core';
import { coloursNeeded } from './colouring.ts';
import { between, cellAround, distance, HEIGHT, middleOf, toLine, WIDTH, type Point } from './geometry.ts';
import { neighboursOf } from './island.ts';

export interface Net {
  lamps: Point[];
  /** How far a lamp reaches. */
  size: number;
  ropes: { a: number; b: number }[];
}

/** Many lamps are smaller than a few. */
export const lampSize = (count: number) => (count <= 6 ? 88 : count <= 10 ? 74 : 64);
/** How deep a rope hangs, compared with its length. */
const SAG = 0.09;
const STEPS = 14;

/** A rope from one lamp to another. It hangs down, whichever way up the board is. */
export function ropeLine(a: Point, b: Point): Point[] {
  // A rope that hangs straight down cannot sag.
  const deep = Math.abs(a[0] - b[0]) * SAG * 4;
  return Array.from({ length: STEPS + 1 }, (_, i): Point => {
    const share = i / STEPS;
    const [x, y] = between(a, b, share);
    return [x, y + deep * share * (1 - share)];
  });
}

/** The smallest angle between two ropes at one lamp, in degrees. */
export const CLEAR_ANGLE = 24;
/** So far a rope stays away from a lamp it does not belong to. */
const CLEAR_WAY = 22;

function spread(rng: Rng, count: number, size: number): Point[] {
  const box = [0, 0, WIDTH, HEIGHT] as const;
  let points: Point[] = Array.from({ length: count }, () => [rng.next() * WIDTH, rng.next() * HEIGHT]);
  for (let pass = 0; pass < 9; pass++) {
    // Every point moves to the middle of what is nearest to it, until all have about the same room.
    const cells = points.map((_, i) => cellAround(points, i, box, 2 * WIDTH));
    points = cells.map((corners) => middleOf(corners.map(({ at }) => at)));
  }
  const reach = (k: 0 | 1, limit: number) => {
    const all = points.map((point) => point[k]);
    const [least, most] = [Math.min(...all), Math.max(...all)];
    return (value: number) => Math.round(size + ((value - least) / (most - least || 1)) * (limit - 2 * size));
  };
  const [toX, toY] = [reach(0, WIDTH), reach(1, HEIGHT)];
  return points.map(([x, y]) => [toX(x), toY(y)]);
}

const angleBetween = (at: Point, a: Point, b: Point) => {
  const turn = Math.abs(Math.atan2(a[1] - at[1], a[0] - at[0]) - Math.atan2(b[1] - at[1], b[0] - at[0]));
  return (Math.min(turn, 2 * Math.PI - turn) * 180) / Math.PI;
};

const isWhole = (count: number, ropes: Net['ropes']) => {
  const neighbours = neighboursOf(count, ropes);
  const seen = new Set([0]);
  for (const lamp of seen) neighbours[lamp]!.forEach((other) => seen.add(other));
  return seen.size === count;
};

function invent(rng: Rng, count: number, need: number): Net | null {
  const size = lampSize(count);
  const lamps = spread(rng, count, size);
  const pairs = lamps.flatMap((_, a) => cellAround(lamps, a, [0, 0, WIDTH, HEIGHT], 2 * WIDTH).flatMap(({ next }) => (next > a ? [{ a, b: next }] : [])));
  if (lamps.some((lamp, i) => lamps.some((other, j) => j > i && distance(lamp, other) < 2 * size + 46))) return null;

  const ways = pairs.filter(({ a, b }) => [false, true].every((isTurned) => {
    const at = (i: number): Point => (isTurned ? [lamps[i]![1], lamps[i]![0]] : lamps[i]!);
    const line = ropeLine(at(a), at(b));
    return lamps.every((_, i) => i === a || i === b || toLine(at(i), line) > size + CLEAR_WAY);
  }));
  // Short ropes are the clearest. A long one goes where it would run close beside another.
  const ropes: Net['ropes'] = [];
  const colours = lamps.map(() => 0);
  if (need === 3) for (const lamp of rng.shuffle(lamps.map((_, i) => i))) {
    // Three colours that are hidden in it. Ropes between two lamps with the same one are left out.
    const met = [1, 2, 3].map((colour) => ways.filter(({ a, b }) => (a === lamp && colours[b] === colour) || (b === lamp && colours[a] === colour)).length);
    const least = Math.min(...met);
    colours[lamp] = rng.pick([1, 2, 3].filter((colour) => met[colour - 1] === least));
  }
  for (const { a, b } of ways.sort((one, other) => distance(lamps[one.a]!, lamps[one.b]!) - distance(lamps[other.a]!, lamps[other.b]!))) {
    if (need === 3 && colours[a] === colours[b]) continue;
    const isCrowded = ropes.some((rope) => ([[a, b], [b, a]] as const).some(([at, to]) => (rope.a === at || rope.b === at) && angleBetween(lamps[at]!, lamps[to]!, lamps[rope.a === at ? rope.b : rope.a]!) < CLEAR_ANGLE));
    if (!isCrowded) ropes.push({ a, b });
  }
  // A few lamps have only two or three ropes, or all nets would look the same.
  const loose = Math.floor(ropes.length * (count <= 6 ? 0.25 : 0.12));
  for (const rope of rng.sample(ropes, loose)) {
    const rest = ropes.filter((other) => other !== rope);
    if (isWhole(count, rest) && coloursNeeded(neighboursOf(count, rest)) === need) ropes.splice(ropes.indexOf(rope), 1);
  }
  return isWhole(count, ropes) ? { lamps, size, ropes } : null;
}

const TRIES = 80;
/** A net that needs exactly `need` colours, or as many as it takes when there is none. */
export function makeNet(seed: number, count: number, need: number): Net {
  const rng = createRng(seed);
  let spare: Net | null = null;
  for (let i = 0; i < TRIES; i++) {
    const net = invent(rng, count, need);
    if (net && coloursNeeded(neighboursOf(count, net.ropes)) === need) return net;
    spare ??= net;
  }
  return spare ?? makeNet(seed + 1, count - 1, need);
}
