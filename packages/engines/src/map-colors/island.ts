// Invents an island. Many small cells around scattered points are joined to regions of similar size, and their
// edges become soft lines. Neighbours share exactly the same line, so nothing ever overlaps or gapes.
import { createRng, type Rng } from '@zero1/core';
import { coloursNeeded, type Neighbours } from './colouring.ts';
import { cellAround, distance, heartOf, HEIGHT, isInside, lengthOf, middleOf, scatter, soften, toLine, WIDTH, type Corner, type Point } from './geometry.ts';
import { joinCells, landOf, WATER } from './regions.ts';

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
/** From the sea to the spring. */
export interface River {
  region: number;
  line: Point[];
}
export interface Island {
  regions: Region[];
  borders: Border[];
  /** The coast first, then the edges of the lakes. */
  shores: Point[][];
  /** Small ones, each inside a single region, from the spring to the sea. */
  rivers: River[];
}

/** The mesh reaches beyond the box, so that every cell of the island is whole. */
const [COLS, ROWS, MARGIN] = [20, 16, 160];
/** A common border shorter than this looks like a corner. Nobody could tell whether it counts. */
export const CLEAR = 62;
/** So much room every region has around its heart: enough for a finger on the smallest phone. */
export const ROOM = 60;
/** The longer the search, the less room is enough, down to this. Otherwise an island of 16 regions may take a slow tablet some seconds. */
export const TIGHT = 56;

const isDefined = <T>(value: T | undefined): value is T => value !== undefined;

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
  for (const { from, to } of edges) {
    ways.set(from, (ways.get(from) ?? new Set()).add(to));
    ways.set(to, (ways.get(to) ?? new Set()).add(from));
  }
  const isMeeting = (corner: string) => ways.get(corner)!.size > 2;
  const chains = edges.filter(({ from }) => isMeeting(from)).map((first) => {
    const corners = [first.from, first.to];
    while (!isMeeting(corners.at(-1)!)) corners.push(starts.get(`${first.inside} ${corners.at(-1)}`)!.to);
    return { inside: first.inside, outside: first.outside, corners };
  });
  const used = chains.reduce((sum, { corners }) => sum + corners.length - 1, 0);
  return used === edges.length ? chains : null;
}

type Sketch = Omit<Island, 'regions' | 'rivers'> & { outlines: Point[][] };

interface Mesh {
  points: Point[];
  cells: Corner[][];
}
function meshOf(rng: Rng): Mesh {
  const box = [-MARGIN, -MARGIN, WIDTH + MARGIN, HEIGHT + MARGIN] as const;
  const points = scatter(rng, COLS, ROWS, 0.62, box);
  return { points, cells: points.map((_, i) => cellAround(points, i, box, 260)) };
}

function sketch(rng: Rng, { points, cells }: Mesh, count: number, lakes: number): Sketch | null {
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
    let edge = shoreEdges.values().next().value;
    while (edge) {
      names.push(edge.from);
      shoreEdges.delete(edge.from);
      edge = shoreEdges.get(edge.to);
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

  const outlines: Point[][] = [];
  for (let region = 0; region < count; region++) {
    const own = lines.filter(({ inside }) => inside === region);
    const outline: Point[] = [];
    let name: string | undefined = own[0]?.corners[0];
    for (let i = 0; i < own.length; i++) {
      const chain = own.find(({ corners: names }) => names[0] === name);
      if (!chain || (i > 0 && name === own[0]!.corners[0])) return null;
      outline.push(...chain.line.slice(0, -1));
      name = chain.corners.at(-1);
    }
    if (outline.length === 0) return null;
    outlines.push(outline);
  }
  return { outlines, borders: lines.filter(({ inside, outside }) => inside < outside).map(({ inside, outside, line }) => ({ a: inside, b: outside, line })), shores };
}

export const neighboursOf = (count: number, pairs: readonly { a: number; b: number }[]): Neighbours =>
  Array.from({ length: count }, (_, i) => [...new Set(pairs.flatMap(({ a, b }) => (a === i ? [b] : b === i ? [a] : [])))].sort((a, b) => a - b));

/** A spring in the middle of a region by the sea, and a bend or two down to the beach. */
function riverIn(rng: Rng, region: Region, { borders, shores }: Pick<Island, 'borders' | 'shores'>): Point[] | null {
  const mouth = shores[0]!.reduce((near, point) => (distance(point, region.at) < distance(near, region.at) ? point : near));
  const long = distance(mouth, region.at);
  if (long > region.room * 1.05 || region.room < 84) return null;
  const [dx, dy] = [(region.at[0] - mouth[0]) / long, (region.at[1] - mouth[1]) / long];
  const sway = rng.pick([-1, 1]) * long * 0.12;
  const along = (share: number, side: number): Point => [mouth[0] + dx * long * share - dy * side, mouth[1] + dy * long * share + dx * side];
  const line = soften([along(-30 / long, 0), along(0.1, sway * 0.5), along(0.36, -sway * 0.8), along(0.62, sway * 0.3)], false, 8);
  const isFree = line.slice(9).every((point) => isInside(point, region.outline) && borders.every((border) => toLine(point, border.line) > 34));
  return isFree ? line : null;
}

const riversOf = (rng: Rng, regions: Region[], sketch: Sketch): River[] =>
  rng
    .shuffle(regions.map((_, region) => region))
    .flatMap((region) => {
      const line = riverIn(rng, regions[region]!, sketch);
      return line ? [{ region, line }] : [];
    })
    .slice(0, 2);

/** So many islands are tried before the wishes become smaller. */
const TRIES = 150;

/**
 * An island with so many regions that needs exactly `need` colours. When none is found, any number of colours is
 * welcome, and then a region less: whoever uses the island counts again.
 */
export function makeIsland(seed: number, count: number, need: number): Island {
  const rng = createRng(seed);
  // Other coasts and other borders make new islands of the same cells.
  const mesh = meshOf(rng);
  let spare: Island | null = null;
  for (let i = 0; i < TRIES; i++) {
    // Around a lake there are fewer places where three regions meet, and three colours are enough more often.
    const lakes = count >= 8 && (need === 3 ? i % 3 > 0 : i % 3 === 0) ? 1 : 0;
    const found = sketch(rng, mesh, count, lakes);
    if (!found || found.borders.some(({ line }) => lengthOf(line) < CLEAR)) continue;
    const isWished = coloursNeeded(neighboursOf(count, found.borders)) === need;
    if (!isWished && spare) continue;
    const regions: Region[] = [];
    for (const outline of found.outlines) {
      const heart = heartOf(outline);
      if (heart.room < Math.max(TIGHT, ROOM - i / 10)) break;
      regions.push({ outline, ...heart });
    }
    if (regions.length < count) continue;
    const island = { regions, borders: found.borders, shores: found.shores, rivers: riversOf(rng, regions, found) };
    if (isWished) return island;
    spare = island;
  }
  return spare ?? makeIsland(seed + 1, count - 1, need);
}
