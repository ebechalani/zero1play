// Which cells are land, and which of them belong together.
import type { Rng } from '@zero1/core';
import { areaOf, distance, HEIGHT, middleOf, square, WIDTH, type Corner, type Point } from './geometry.ts';

export const WATER = -1;
/** While cells change sides, their edges still have teeth and are longer than the soft lines that will come of them. */
const WANTED = { border: 125, shore: 90 } as const;

/** The cells that are land: a round shape with bays and headlands. */
export function landOf(rng: Rng, points: readonly Point[], cells: readonly Corner[][], lakes: number): boolean[] {
  const [a, b, c, d] = [rng.next() * 6.3, rng.next() * 6.3, rng.next() * 6.3, rng.next() * 6.3];
  const land = points.map(([x, y]) => {
    const [dx, dy] = [(x - WIDTH / 2) / (WIDTH / 2), (y - HEIGHT / 2) / (HEIGHT / 2)];
    const angle = Math.atan2(dy, dx);
    const reach = 0.98 + 0.05 * Math.sin(2 * angle + a) + 0.07 * Math.sin(3 * angle + b) + 0.05 * Math.sin(5 * angle + c) + 0.03 * Math.sin(8 * angle + d);
    return (Math.abs(dx) ** 3.2 + Math.abs(dy) ** 3.2) ** (1 / 3.2) < reach * 0.96;
  });
  for (let i = 0; i < lakes; i++) {
    // Far enough from the sea, and larger than a dot, or it would look like a hole in a corner.
    const beside = (cell: number) => cells[cell]!.flatMap(({ next }) => (next < 0 ? [] : [next]));
    const isInland = (cell: number) => land[cell] && beside(cell).every((next) => land[next] && beside(next).every((far) => land[far]));
    const inland = points.map((_, cell) => cell).filter(isInland);
    if (inland.length === 0) break;
    const middle = rng.pick(inland);
    const start = rng.int(0, 5);
    for (const cell of [middle, ...beside(middle).filter((_, side) => (side + start) % 6 < 2)]) land[cell] = false;
  }
  return land;
}

/** Something to push away from: how much is wrong with a common edge of this length. A short one looks like a corner. */
const faultOf = (length: number, wanted: number) => (length <= 0 || length >= wanted ? 0 : 1 + (wanted - length) / wanted);

/** Joins the cells to regions: near ones first, and then cells change sides until sizes are alike and no border is short. */
export function joinCells(rng: Rng, points: readonly Point[], cells: readonly Corner[][], land: readonly boolean[], count: number): number[] | null {
  const ground = points.map((_, i) => i).filter((i) => land[i]);
  const near = (cell: number, hearts: readonly Point[]) => hearts.reduce((best, heart, i) => (square(points[cell]!, heart) < square(points[cell]!, hearts[best]!) ? i : best), 0);
  let hearts = [points[rng.pick(ground)]!];
  while (hearts.length < count) {
    const lonely = (cell: number) => square(points[cell]!, hearts[near(cell, hearts)]!);
    hearts.push(points[ground.reduce((far, i) => (lonely(i) > lonely(far) ? i : far))]!);
  }
  // Water counts as one more region. Its number is `count`.
  let owner: number[] = [];
  for (let pass = 0; pass < 4; pass++) {
    owner = points.map((_, i) => (land[i] ? near(i, hearts) : count));
    hearts = hearts.map((heart, region) => {
      const own = ground.filter((i) => owner[i] === region);
      return own.length ? middleOf(own.map((i) => points[i]!)) : heart;
    });
  }

  const edges = cells.map((around) => around.map(({ at, next }, i) => ({ next, length: distance(at, around[(i + 1) % around.length]!.at) })));
  const area = cells.map((around) => areaOf(around.map(({ at }) => at)));
  const mean = ground.reduce((sum, i) => sum + area[i]!, 0) / count;
  const sizes = Array.from({ length: count + 1 }, () => 0);
  const shared = sizes.map(() => sizes.map(() => 0));
  /** Puts a cell into a region, or with -1 takes it out. */
  const put = (cell: number, region: number, sign: 1 | -1) => {
    sizes[region]! += sign * area[cell]!;
    for (const { next, length } of edges[cell]!) {
      const other = next < 0 ? count : owner[next]!;
      if (other === region) continue;
      shared[region]![other]! += sign * length;
      shared[other]![region]! += sign * length;
    }
  };
  // Every border is met from both sides, and nobody asks the water.
  ground.forEach((cell) => {
    sizes[owner[cell]!]! += area[cell]!;
    for (const { next, length } of edges[cell]!) {
      const other = next < 0 ? count : owner[next]!;
      if (other !== owner[cell]) shared[owner[cell]!]![other]! += length;
    }
  });
  const costOf = (region: number) => {
    let cost = 16 * (sizes[region]! / mean - 1) ** 2;
    for (let other = 0; other <= count; other++) {
      const length = shared[region]![other]!;
      if (length > 1) cost += 6 * faultOf(length, other === count ? WANTED.shore : WANTED.border) + length / 80;
    }
    return cost;
  };
  const holdsTogether = (without: number, region: number) => {
    const own = ground.filter((i) => owner[i] === region && i !== without);
    const seen = new Set(own.slice(0, 1));
    for (const cell of seen) for (const { next } of edges[cell]!) if (next >= 0 && next !== without && owner[next] === region) seen.add(next);
    return own.length > 0 && seen.size === own.length;
  };
  for (let sweep = 0, moved = true; moved && sweep < 12; sweep++) {
    moved = false;
    for (const cell of rng.shuffle(ground)) {
      const from = owner[cell]!;
      const others = new Set(edges[cell]!.flatMap(({ next }) => (next < 0 || owner[next] === count || owner[next] === from ? [] : [owner[next]!])));
      let isLoose: boolean | null = null;
      for (const to of others) {
        const before = costOf(from) + costOf(to);
        put(cell, from, -1);
        put(cell, to, 1);
        if (costOf(from) + costOf(to) < before - 0.001 && (isLoose ??= holdsTogether(cell, from))) {
          owner[cell] = to;
          moved = true;
          break;
        }
        put(cell, to, -1);
        put(cell, from, 1);
      }
    }
  }
  return owner.map((region) => (region === count ? WATER : region));
}
