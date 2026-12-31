// Invents an island. Many small cells around scattered points are joined to regions of similar size, and their
// edges become soft lines. Neighbours share exactly the same line, so nothing ever overlaps or gapes.
import { createRng, type Rng } from '@zero1/core';
import { areaOf, cellAround, distance, heartOf, HEIGHT, lengthOf, middleOf, scatter, soften, square, WIDTH, type Corner, type Point } from './geometry.ts';

export interface Region {
  outline: Point[];
  /** Where there is most room, and how much. */
  at: Point;
  room: number;
}
export interface Border {
  a: number;
  b: number;
  line: Point[];
}
export interface Island {
  regions: Region[];
  borders: Border[];
  /** The coast first, then the edges of the lakes. */
  shores: Point[][];
}

/** The mesh reaches beyond the box, so that every cell of the island is whole. */
const [COLS, ROWS] = [17, 14];
const MARGIN = 160;
/** A common border shorter than this looks like a corner. Then the whole island is thrown away. */
export const CLEAR = 62;
/** While cells change sides, their edges still have teeth and are longer than the soft lines that will come of them. */
const WANTED = { border: 125, shore: 90 } as const;
const WATER = -1;

const isDefined = <T>(value: T | undefined): value is T => value !== undefined;

/** The cells that are land: a round shape with bays and headlands. */
function landOf(rng: Rng, points: readonly Point[], cells: readonly Corner[][], lakes: number): boolean[] {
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
function joinCells(rng: Rng, points: readonly Point[], cells: readonly Corner[][], land: readonly boolean[], count: number): number[] | null {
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
  // Every border is met from both sides, so each side gives half of it.
  ground.forEach((cell) => {
    sizes[owner[cell]!]! += area[cell]!;
    for (const { next, length } of edges[cell]!) {
      const other = next < 0 ? count : owner[next]!;
      if (other !== owner[cell]) shared[owner[cell]!]![other]! += length, other === count && (shared[count]![owner[cell]!]! += length);
    }
  });
  const costOf = (region: number) => {
    let cost = 16 * (sizes[region]! / mean - 1) ** 2;
    for (let other = 0; other <= count; other++) {
      const length = shared[region]![other]!;
      if (length > 1) cost += 2 * faultOf(length, other === count ? WANTED.shore : WANTED.border) + length / 350;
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

interface Edge {
  from: string;
  to: string;
  /** The region on the right of it, seen in its direction, and the one on the left. */
  inside: number;
  outside: number;
}

/** Lines from one corner where three meet to the next. Null when a line has none, because then a region lies in another. */
function chainsOf(edges: readonly Edge[]): { inside: number; outside: number; corners: string[] }[] | null {
  const starts = new Map(edges.map((edge) => [`${edge.inside} ${edge.from}`, edge]));
  const ways = new Map<string, Set<string>>();
  for (const { from, to } of edges) ways.set(from, (ways.get(from) ?? new Set()).add(to)), ways.set(to, (ways.get(to) ?? new Set()).add(from));
  const isMeeting = (corner: string) => ways.get(corner)!.size > 2;
  const chains = edges.filter(({ from }) => isMeeting(from)).map((first) => {
    const corners = [first.from, first.to];
    while (!isMeeting(corners.at(-1)!)) corners.push(starts.get(`${first.inside} ${corners.at(-1)}`)!.to);
    return { inside: first.inside, outside: first.outside, corners };
  });
  const used = chains.reduce((sum, { corners }) => sum + corners.length - 1, 0);
  return used === edges.length ? chains : null;
}

function invent(rng: Rng, count: number, lakes: number): Island | null {
  const box = [-MARGIN, -MARGIN, WIDTH + MARGIN, HEIGHT + MARGIN] as const;
  const points = scatter(rng, COLS, ROWS, 0.62, box);
  const cells = points.map((_, i) => cellAround(points, i, box, 260));
  const land = landOf(rng, points, cells, lakes);
  const owner = joinCells(rng, points, cells, land, count);
  if (!owner) return null;

  // Every corner lies between three cells. They are its name, so it is the same one for all of them.
  const corners = new Map<string, Point>();
  const edges = points.flatMap((_, cell) => {
    const around = cells[cell]!;
    if (owner[cell] === WATER) return [];
    const names = around.map(({ at, next }, i) => {
      const name = [cell, next, around.at(i - 1)!.next].sort((a, b) => a - b).join();
      if (!corners.has(name)) corners.set(name, at);
      return name;
    });
    return around.map(({ next }, i): Edge | undefined => {
      const outside = next < 0 ? WATER : owner[next]!;
      return outside === owner[cell] ? undefined : { from: names[i]!, to: names[(i + 1) % names.length]!, inside: owner[cell]!, outside };
    }).filter(isDefined);
  });
  const chains = chainsOf(edges);
  if (!chains) return null;

  // Two rounds of leaning towards the neighbours take the teeth out of the lines.
  const beside = new Map<string, Set<string>>();
  const onShore = new Set(edges.filter(({ outside }) => outside === WATER).flatMap(({ from, to }) => [from, to]));
  for (const { from, to, outside } of edges) {
    for (const [one, other] of [[from, to], [to, from]] as const) if (outside === WATER || !onShore.has(one)) beside.set(one, (beside.get(one) ?? new Set()).add(other));
  }
  let soft = corners;
  for (let pass = 0; pass < 2; pass++) {
    const before = soft;
    soft = new Map([...beside].map(([name, others]) => {
      const middle = middleOf([...others].map((other) => before.get(other)!));
      const [x, y] = before.get(name)!;
      return [name, [(x + middle[0]) / 2, (y + middle[1]) / 2]];
    }));
  }

  // Then it is pulled until it touches all four sides of the box.
  const reach = (k: 0 | 1, limit: number) => {
    const all = [...onShore].map((name) => soft.get(name)![k]);
    const [least, most] = [Math.min(...all), Math.max(...all)];
    return (value: number) => ((value - least) / (most - least)) * limit;
  };
  const [toX, toY] = [reach(0, WIDTH), reach(1, HEIGHT)];
  soft = new Map([...soft].map(([name, [x, y]]) => [name, [toX(x), toY(y)]]));

  // The shores are drawn as whole loops, so that they run smoothly past the end of a border.
  const pieces = new Map<string, Point[]>();
  const key = (names: readonly string[]) => names.join(' ');
  const shoreEdges = new Map(edges.filter(({ outside }) => outside === WATER).map((edge) => [edge.from, edge]));
  const shores: Point[][] = [];
  const STEPS = 5;
  while (shoreEdges.size > 0) {
    const names: string[] = [];
    for (let name = shoreEdges.keys().next().value!; shoreEdges.has(name); ) {
      names.push(name);
      const { to } = shoreEdges.get(name)!;
      shoreEdges.delete(name);
      name = to;
    }
    const loop = soften(names.map((name) => soft.get(name)!), true, STEPS);
    shores.push(loop);
    names.forEach((name, i) => pieces.set(`${name} ${names[(i + 1) % names.length]}`, [...loop.slice(i * STEPS, (i + 1) * STEPS), loop[((i + 1) * STEPS) % loop.length]!]));
  }
  shores.sort((a, b) => lengthOf(b) - lengthOf(a));
  const lineOf = ({ outside, corners: names }: { outside: number; corners: string[] }): Point[] => {
    if (outside === WATER) return names.slice(1).flatMap((to, i) => pieces.get(`${names[i]} ${to}`)!.slice(i ? 1 : 0));
    const known = pieces.get(key(names)) ?? pieces.get(key([...names].reverse()))?.toReversed() ?? soften(names.map((name) => soft.get(name)!), false, STEPS);
    pieces.set(key(names), known);
    return known;
  };
  const lines = chains.map((chain) => ({ ...chain, line: lineOf(chain) }));

  const regions: Region[] = [];
  for (let region = 0; region < count; region++) {
    const own = lines.filter(({ inside }) => inside === region);
    const outline: Point[] = [];
    let name = own[0]?.corners[0];
    for (let i = 0; i < own.length; i++) {
      const chain = own.find(({ corners: names }) => names[0] === name);
      if (!chain || (i > 0 && name === own[0]!.corners[0])) return null;
      outline.push(...chain.line.slice(0, -1));
      name = chain.corners.at(-1);
    }
    if (outline.length === 0) return null;
    const { at, room } = heartOf(outline);
    regions.push({ outline, at, room });
  }
  return { regions, borders: lines.filter(({ inside, outside }) => inside < outside).map(({ inside, outside, line }) => ({ a: inside, b: outside, line })), shores };
}
export const inventIsland = invent;
void createRng; void CLEAR;
