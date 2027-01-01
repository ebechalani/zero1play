// The rules: where a piece comes to lie, when the figure is full, and what a hint says. No screen is
// needed for any of this. Everything is measured in sides of the small square.
import { formOf } from './forms.ts';
import { AREA, cornersOf, polygonOf, sharedArea, TINY, wrap, type Point, type Polygon, type Pose } from './geometry.ts';
import { covers, matches, placed, type Part, type Place, type Puzzle } from './puzzle.ts';
import { cornersIn, isFree, isInside, solve } from './solve.ts';

/** A piece lies in the tray, anywhere on the board, or exactly in the figure. */
export interface Spot extends Pose {
  on: 'tray' | 'board' | 'figure';
}
export type Table = Readonly<Record<string, Spot>>;

export const deal = ({ parts }: Puzzle): Table => Object.fromEntries(parts.map(({ id, start }) => [id, { ...start, x: 0, y: 0, on: 'tray' }]));
export const put = (table: Table, id: string, patch: Partial<Spot>): Table => ({ ...table, [id]: { ...table[id], ...patch } });
export const partOf = (puzzle: Puzzle, id: string): Part => puzzle.parts.find((part) => part.id === id)!;

/* ---------- Pieces with a place of their own ---------- */

/** The places that are still empty. */
export const openPlaces = (puzzle: Puzzle, table: Table): Place[] =>
  puzzle.places.filter((place) => !Object.values(table).some(({ on, x, y }) => on === 'figure' && x === place.x && y === place.y));

const near = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.y - other.y);

/** The place that somebody means who lets a piece go here: one that fits when it is close, or else the one below it. */
export function meantPlace(puzzle: Puzzle, table: Table, id: string, point: Point): { place: Place; isRight: boolean } | null {
  const { piece } = partOf(puzzle, id);
  const open = openPlaces(puzzle, table);
  const byDistance = (places: Place[]) => places.sort((a, b) => near(a, point) - near(b, point))[0] as Place | undefined;
  const { width, height } = formOf(piece, table[id]).box;
  const right = byDistance(open.filter((place) => matches(piece, table[id], place)));
  if (right && near(right, point) < Math.max(0.9, Math.max(width, height) * 0.4)) return { place: right, isRight: true };
  const below = byDistance(
    open.filter((place) => {
      const { box } = formOf(place.piece, place);
      return Math.abs(point.x - place.x - box.left - box.width / 2) < box.width / 2 && Math.abs(point.y - place.y - box.top - box.height / 2) < box.height / 2;
    }),
  );
  return below ? { place: below, isRight: matches(piece, table[id], below) } : null;
}

/* ---------- Pieces that may lie anywhere ---------- */

const polygons = (puzzle: Puzzle): Polygon[] => puzzle.places.map((place) => polygonOf(placed(place.piece, place)));
const lying = (puzzle: Puzzle, table: Table, on: Spot['on'], except?: string) =>
  puzzle.parts.filter(({ id }) => id !== except && table[id].on === on).map(({ id, piece }) => ({ id, piece, polygon: polygonOf(placed(piece, table[id])) }));

/** How far each side of a piece is from a side that runs along it, as steps straight towards it. */
function stepsToSides(corners: Polygon, sides: readonly (readonly [Point, Point])[]): Point[] {
  return corners.flatMap((a, i) => {
    const b = corners[(i + 1) % corners.length];
    const long = near(a, b);
    const along = { x: (b.x - a.x) / long, y: (b.y - a.y) / long };
    return sides.flatMap(([from, to]) => {
      const cross = (point: Point) => along.x * (point.y - a.y) - along.y * (point.x - a.x);
      const far = cross(from);
      if (Math.abs(cross(to) - far) > TINY) return [];
      return [{ x: -along.y * far, y: along.x * far }];
    });
  });
}

/**
 * The nearest spot where a piece lies exactly: with a corner in a corner or a side along a side, inside of
 * the figure, and on no other piece. Null when there is none within reach.
 */
export function snap(puzzle: Puzzle, table: Table, id: string, pose: Pose, reach: number): Pose | null {
  const { piece } = partOf(puzzle, id);
  const figure = polygons(puzzle);
  const others = lying(puzzle, table, 'figure', id).map(({ polygon }) => polygon);
  const corners = cornersOf(placed(piece, pose));
  const seen = puzzle.lines.map((i) => figure[i]);
  const steps = [
    ...[...cornersIn(figure), ...[...others, ...seen].flat()].flatMap((target) => corners.map((corner) => ({ x: target.x - corner.x, y: target.y - corner.y }))),
    // Somewhere in the middle there is no corner to be found. Whoever is right there is helped as well.
    ...puzzle.places.filter((place) => matches(piece, pose, place)).map((place) => ({ x: place.x - pose.x, y: place.y - pose.y })),
  ];
  const sides = [...others, ...seen].flatMap((polygon) => polygon.map((a, i) => [a, polygon[(i + 1) % polygon.length]] as const));
  // A corner is better than a side that is a little closer.
  const all = [...steps.map((step) => ({ step, far: Math.hypot(step.x, step.y) })), ...stepsToSides(corners, sides).map((step) => ({ step, far: Math.hypot(step.x, step.y) + reach * 0.4 }))];
  for (const { step } of all.filter(({ far }) => far <= reach).sort((a, b) => a.far - b.far)) {
    const there = { ...pose, x: pose.x + step.x, y: pose.y + step.y };
    const polygon = polygonOf(placed(piece, there));
    if (isInside(polygon, AREA[piece.kind!], figure) && isFree(polygon, others)) return there;
  }
  return null;
}

/** A nudge is enough for pieces that already lie almost right, once a neighbour has found its place. */
const NUDGE = 0.3;

/** Lays a piece down. It slides into the figure when it fits nearby. */
export function layDown(puzzle: Puzzle, table: Table, id: string, pose: Pose, reach: number): Table {
  const exact = snap(puzzle, table, id, pose, reach);
  let after = put(table, id, exact ? { ...exact, on: 'figure' } : { ...pose, on: 'board' });
  if (!exact) return after;
  for (const other of lying(puzzle, after, 'board')) {
    const spot = snap(puzzle, after, other.id, after[other.id], NUDGE);
    if (spot) after = put(after, other.id, { ...spot, on: 'figure' });
  }
  return after;
}

export function turned(pose: Spot, by: number): Spot {
  return { ...pose, turn: wrap(pose.turn + by), on: pose.on === 'figure' ? 'board' : pose.on };
}
/** Left and right change places. */
export function flipped(pose: Spot): Spot {
  return { ...pose, turn: wrap(-pose.turn), flip: !pose.flip, on: pose.on === 'figure' ? 'board' : pose.on };
}

/** So much of the figure has to be covered. The rest is what a trembling hand leaves open. */
const ENOUGH = 0.97;

/** The figure is full, however the pieces lie. */
export function isFull(puzzle: Puzzle, table: Table): boolean {
  if (!puzzle.isFree) return openPlaces(puzzle, table).length === 0;
  const figure = polygons(puzzle);
  const pieces = [...lying(puzzle, table, 'figure'), ...lying(puzzle, table, 'board')].map(({ polygon }) => polygon);
  const inside = pieces.reduce((sum, polygon) => sum + figure.reduce((part, other) => part + sharedArea(polygon, other), 0), 0);
  const twice = pieces.reduce((sum, polygon, i) => sum + pieces.slice(0, i).reduce((part, other) => part + sharedArea(polygon, other), 0), 0);
  const whole = puzzle.places.reduce((sum, { piece }) => sum + AREA[piece.kind!], 0);
  return inside - twice > whole * ENOUGH;
}

/* ---------- Help ---------- */

export interface Advice {
  id: string;
  /** Where this piece belongs. */
  spot: Pose;
  /** Pieces that lie in the figure but leave no room for the others. */
  away: string[];
}

/** All ways to leave out a few, the smallest ones first. */
function* without<T>(items: readonly T[], count: number, from = 0): Generator<T[]> {
  if (count === 0) yield [];
  else for (let i = from; i < items.length; i++) for (const rest of without(items, count - 1, i + 1)) yield [items[i], ...rest];
}

/** What to do next, whatever the child has laid so far. Null when nothing is left to do. */
export function advise(puzzle: Puzzle, table: Table, preferred?: string | null): Advice | null {
  const isThere = ({ id }: Part) => table[id].on === 'figure';
  if (!puzzle.isFree) {
    const open = openPlaces(puzzle, table);
    const fitting = (part: Part) => open.find((place) => matches(part.piece, table[part.id], place));
    const part = puzzle.parts.filter((part) => !isThere(part) && fitting(part)).sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred))[0];
    return part ? { id: part.id, spot: fitting(part)!, away: [] } : null;
  }
  const inside = lying(puzzle, table, 'figure');
  for (let count = 0; count <= inside.length; count++) {
    for (const away of without(inside, count)) {
      const staying = inside.filter((one) => !away.includes(one));
      const rest = finish(puzzle, table, staying);
      if (!rest) continue;
      const waiting = puzzle.parts.filter(({ id }) => !staying.some((one) => one.id === id));
      // The piece in hand first, then those that were never in the figure.
      const [part] = waiting.sort((a, b) => rank(b) - rank(a));
      if (!part) return null;
      return { id: part.id, spot: rest.find((spot) => spot.kind === part.piece.kind)!, away: away.map(({ id }) => id).filter((id) => id !== part.id) };
    }
  }
  return null;
  function rank({ id }: Part) {
    return (id === preferred ? 2 : 0) + (table[id].on === 'figure' ? 0 : 1);
  }
}

/** Where the other pieces go when these stay: into their own places if possible, because the board may show those. */
function finish(puzzle: Puzzle, table: Table, staying: ReturnType<typeof lying>) {
  const own = puzzle.places.filter((place) => !staying.some(({ id, piece }) => covers(piece, table[id], place)));
  if (own.length === puzzle.places.length - staying.length) return own.map((place) => placed(place.piece, place));
  const left = own.map(({ piece }) => piece.kind!);
  for (const { piece } of staying.filter(({ id, piece }) => !puzzle.places.some((place) => covers(piece, table[id], place)))) left.splice(left.indexOf(piece.kind!), 1);
  return solve(polygons(puzzle), staying.map(({ polygon }) => polygon), left);
}

/** The figure can still be finished with what lies in it. */
export const isPossible = (puzzle: Puzzle, table: Table) => finish(puzzle, table, lying(puzzle, table, 'figure')) !== null;

/** How the table looks after each step until everything is in its place. What is right already stays. */
export function wayToEnd(puzzle: Puzzle, table: Table): Table[] {
  const steps: Table[] = [];
  for (let next = advise(puzzle, table); next; next = advise(puzzle, steps.at(-1)!)) steps.push(follow(steps.at(-1) ?? table, next));
  return steps;
}
export const settle = (puzzle: Puzzle, table: Table): Table => wayToEnd(puzzle, table).at(-1) ?? table;

/** Does what a hint says. */
export function follow(table: Table, { id, spot: { x, y, turn, flip }, away }: Advice): Table {
  const cleared = away.reduce((before, piece) => put(before, piece, { on: 'tray' }), table);
  return put(cleared, id, { x, y, turn, flip, on: 'figure' });
}
