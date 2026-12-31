// A maze as plain data: inventing one, finding the way through it, and turning it around.
import type { Rng } from '@zero1/core';

/** Up, right, down, left. A quarter turn to the right is one more. */
export type Heading = 0 | 1 | 2 | 3;
export const HEADINGS = [0, 1, 2, 3] as const;
/** Columns and rows that one step goes on. */
export const STEP_X = [0, 1, 0, -1] as const;
export const STEP_Y = [-1, 0, 1, 0] as const;

/** Places are numbered from left to right and from top to bottom. */
export interface Maze {
  cols: number;
  rows: number;
  /** For every place the ways that lead out of it: 1 up, 2 right, 4 down, 8 left, added up. */
  ways: number[];
  start: number;
  /** Where the friend looks at the beginning. */
  heading: Heading;
  /** A dead end. When there are things to collect, a gate stands in front of it. */
  goal: number;
  items: number[];
}

export type Order = 'forward' | 'left' | 'right';

export const turn = (heading: number, by: number) => ((((heading + by) % 4) + 4) % 4) as Heading;
export const placeAt = ({ cols }: Pick<Maze, 'cols'>, index: number) => ({ x: index % cols, y: Math.floor(index / cols) });
export const isOpen = ({ ways }: Pick<Maze, 'ways'>, from: number, heading: number) => (ways[from] & (1 << heading)) !== 0;
/** The place on the other side, also when a wall stands between them. Null outside of the maze. */
export function beside({ cols, rows }: Pick<Maze, 'cols' | 'rows'>, from: number, heading: number): number | null {
  const [x, y] = [(from % cols) + STEP_X[heading], Math.floor(from / cols) + STEP_Y[heading]];
  return x < 0 || y < 0 || x >= cols || y >= rows ? null : y * cols + x;
}
/** Where a step leads, or null when something is in the way. The goal lets nobody in while something is missing. */
export function stepFrom(maze: Maze, from: number, heading: number, isGateOpen: boolean): number | null {
  if (!isOpen(maze, from, heading)) return null;
  const to = beside(maze, from, heading)!;
  return to === maze.goal && !isGateOpen ? null : to;
}
export const headingTo = (maze: Pick<Maze, 'cols'>, from: number, to: number): Heading => (to === from - maze.cols ? 0 : to === from + maze.cols ? 2 : to > from ? 1 : 3);
export const exits = (maze: Maze, from: number) => HEADINGS.filter((heading) => isOpen(maze, from, heading));

/* ---------- Finding the way ---------- */

/** How far every place is from here, on foot. Unreachable ones are missing. */
export function distances(maze: Maze, from: number): Map<number, number> {
  const far = new Map([[from, 0]]);
  // The map grows while it is read.
  for (const [place, steps] of far) {
    for (const heading of exits(maze, place)) {
      const next = beside(maze, place, heading)!;
      if (!far.has(next)) far.set(next, steps + 1);
    }
  }
  return far;
}

interface Moment {
  place: number;
  heading: Heading;
  /** What was collected, one bit for each thing. */
  taken: number;
  before: Moment | null;
  order: Order | null;
}
export interface Standing {
  place: number;
  heading?: Heading;
  /** Numbers of the things that were collected already. */
  taken?: ReadonlySet<number>;
}

/** The first of the shortest ways that collect everything and end at the goal. */
function search(maze: Maze, { place, heading = maze.heading, taken = new Set() }: Standing, turns: boolean): Moment | null {
  const bits = (at: number) => maze.items.reduce((sum, item, i) => (item === at ? sum | (1 << i) : sum), 0);
  const all = 2 ** maze.items.length - 1;
  const has = [...taken].reduce((sum, i) => sum | (1 << i), bits(place));
  const queue: Moment[] = [{ place, heading, taken: has, before: null, order: null }];
  const seen = new Set<number>();
  const add = (moment: Moment) => {
    const key = (moment.place * 4 + (turns ? moment.heading : 0)) * (all + 1) + moment.taken;
    if (!seen.has(key)) queue.push(moment);
    seen.add(key);
  };
  for (const now of queue) {
    if (now.place === maze.goal && now.taken === all) return now;
    const go = (heading: Heading) => {
      const to = stepFrom(maze, now.place, heading, now.taken === all);
      if (to !== null) add({ place: to, heading, taken: now.taken | bits(to), before: now, order: 'forward' });
    };
    if (!turns) for (const heading of HEADINGS) go(heading);
    else {
      go(now.heading);
      add({ ...now, heading: turn(now.heading, -1), before: now, order: 'left' });
      add({ ...now, heading: turn(now.heading, 1), before: now, order: 'right' });
    }
  }
  return null;
}
function* backFrom(moment: Moment | null) {
  for (let now = moment; now?.before; now = now.before) yield now;
}

/** The places on the shortest way to the goal, without the one where it begins. */
export const wayTo = (maze: Maze, from: Standing): number[] => [...backFrom(search(maze, from, false))].map(({ place }) => place).reverse();
/** The same for a friend who only knows "forward", "left" and "right". */
export const ordersTo = (maze: Maze, from: Standing): Order[] => [...backFrom(search(maze, from, true))].map(({ order }) => order!).reverse();

/** Which way a walk turns at its corners, as somebody who walks there would say it. */
export function cornersOf(maze: Pick<Maze, 'cols'>, places: readonly number[]): ('left' | 'right')[] {
  const headings = places.slice(1).map((place, i) => headingTo(maze, places[i], place));
  return headings.slice(1).flatMap((heading, i) => (heading === headings[i] ? [] : heading === turn(headings[i], 1) ? 'right' : 'left'));
}

/* ---------- Inventing one ---------- */

export interface MazeWish {
  cols: number;
  rows: number;
  items: number;
  /** Walls that are taken away afterwards, so that there is more than one way. */
  loops: number;
  /** 0: long winding corridors. 1: many short dead ends. */
  branching: number;
  /** Look into a corridor at the beginning, not at a wall. */
  isFacing: boolean;
}

/** How long the way to the goal should be, as a share of all places. */
const LENGTH = 0.52;
const TRIES = 8;
/** A new opening has to save at least so many steps. Less would only be a hole beside a corner. */
const SHORTCUT = 7;

/** Corridors that reach every place, and only one way from each to each. */
function carve(rng: Rng, cols: number, rows: number, branching: number, first: number): number[] {
  const ways = Array.from({ length: cols * rows }, () => 0);
  const live = [first];
  while (live.length > 0) {
    const from = live[rng.next() < branching ? rng.int(0, live.length - 1) : live.length - 1];
    const free = HEADINGS.flatMap((heading) => {
      const to = beside({ cols, rows }, from, heading);
      return to !== null && to !== first && ways[to] === 0 ? { heading, to } : [];
    });
    if (free.length === 0) {
      live.splice(live.lastIndexOf(from), 1);
      continue;
    }
    const { heading, to } = rng.pick(free);
    ways[from] |= 1 << heading;
    ways[to] |= 1 << turn(heading, 2);
    live.push(to);
  }
  return ways;
}

export function inventMaze(rng: Rng, { cols, rows, items, loops, branching, isFacing }: MazeWish): Maze {
  const places = Array.from({ length: cols * rows }, (_, i) => i);
  const isEdge = (place: number) => HEADINGS.some((heading) => beside({ cols, rows }, place, heading) === null);
  const wanted = LENGTH * places.length;
  let maze: Maze | null = null;
  let miss = Infinity;
  for (let i = 0; i < TRIES; i++) {
    const start = rng.pick(places.filter(isEdge));
    const draft: Maze = { cols, rows, ways: carve(rng, cols, rows, branching, start), start, heading: 0, goal: start, items: [] };
    // The farthest place always is a dead end.
    const [goal, length] = [...distances(draft, start)].at(-1)!;
    if (Math.abs(length - wanted) < miss) [maze, miss] = [{ ...draft, goal }, Math.abs(length - wanted)];
  }
  const found = maze!;

  for (let i = 0; i < loops; i++) {
    const walls = places.flatMap((from) => ([1, 2] as const).flatMap((heading) => {
      const to = beside(found, from, heading);
      return to === null || isOpen(found, from, heading) || from === found.goal || to === found.goal ? [] : { from, heading, to };
    }));
    const wall = rng.shuffle(walls).find(({ from, to }) => distances(found, from).get(to)! >= SHORTCUT);
    if (!wall) break;
    found.ways[wall.from] |= 1 << wall.heading;
    found.ways[wall.to] |= 1 << turn(wall.heading, 2);
  }

  // Things lie in dead ends first, and far away from each other.
  const free = rng.shuffle(places.filter((place) => place !== found.start && place !== found.goal));
  const paths = [distances(found, found.start), distances(found, found.goal)];
  for (let i = 0; i < Math.min(items, free.length); i++) {
    const worth = (place: number) => (found.items.includes(place) ? -1 : Math.min(...paths.map((path) => path.get(place)!), 8) + (exits(found, place).length === 1 ? 4 : 0));
    const best = free.reduce((a, b) => (worth(b) > worth(a) ? b : a));
    found.items.push(best);
    paths.push(distances(found, best));
  }

  const [first] = wayTo(found, { place: found.start });
  found.heading = isFacing ? headingTo(found, found.start, first) : (rng.int(0, 3) as Heading);
  return found;
}

/* ---------- Turning it around ---------- */

/** A point in the maze or on the screen, measured in places. */
export interface Point {
  x: number;
  y: number;
}

/** A maze as the screen shows it: as it is, or turned by a quarter to the right for an upright phone. Left stays left for everybody who walks in it. */
export interface View {
  cols: number;
  rows: number;
  /** From the column and row in the maze to those on the screen. Also for somebody between two places. */
  show(spot: Point): Point;
  at(place: number): Point;
  placeAt(x: number, y: number): number | null;
  /** From a finger on the screen to the point in the maze, both counted from the upper left corner. */
  touch(finger: Point): Point;
  /** From a heading in the maze to the one on the screen, and back. */
  heading(heading: number): Heading;
  headingFrom(shown: number): Heading;
}

export function viewOf(maze: Pick<Maze, 'cols' | 'rows'>, isTurned: boolean): View {
  const { cols, rows } = maze;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows;
  if (!isTurned)
    return {
      cols, rows,
      show: (spot) => spot,
      at: (place) => placeAt(maze, place),
      placeAt: (x, y) => (inside(x, y) ? y * cols + x : null),
      touch: (finger) => finger,
      heading: (heading) => turn(heading, 0),
      headingFrom: (shown) => turn(shown, 0),
    };
  const show = ({ x, y }: Point) => ({ x: rows - 1 - y, y: x });
  return {
    cols: rows, rows: cols,
    show,
    at: (place) => show(placeAt(maze, place)),
    placeAt: (x, y) => (inside(y, rows - 1 - x) ? (rows - 1 - x) * cols + y : null),
    touch: ({ x, y }) => ({ x: y, y: rows - x }),
    heading: (heading) => turn(heading, 1),
    headingFrom: (shown) => turn(shown, -1),
  };
}
