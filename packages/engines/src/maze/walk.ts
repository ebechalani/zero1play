// The friend on the way: the clock of the game moves it, and it says what happens. No screen, so a test can play too.
import { headingTo, placeAt, stepFrom, turn, type Heading, type Maze, type Order, type Point } from './maze.ts';
import { follow, type Lead } from './steer.ts';

export interface Walk {
  place: number;
  heading: Heading;
  /** The place it is walking to, or the turn it is making, and how much of that is done, from 0 to 1. */
  to: number | null;
  spin: -1 | 0 | 1;
  part: number;
  /** What comes afterwards. */
  way: number[];
  orders: Order[];
  /** The finger that pulls it. */
  finger: Point | null;
  /** The places where that finger went. */
  trail: number[];
  taken: Set<number>;
  /** Steps and turns so far. */
  count: number;
}

/** What has just happened. */
export type News =
  /** It stands on a new place, and may have found something there. */
  | { type: 'arrived'; from: number; item: number | null }
  | { type: 'turned' }
  /** It wanted to go on, and there is a wall or the closed gate. */
  | { type: 'bumped'; heading: Heading };

export const startWalk = (maze: Maze): Walk => ({
  place: maze.start, heading: maze.heading, to: null, spin: 0, part: 0, way: [], orders: [], finger: null, trail: [], taken: new Set(), count: 0,
});
export const isGateOpen = (maze: Maze, { taken }: Pick<Walk, 'taken'>) => taken.size === maze.items.length;
export const leadOf = (maze: Maze, walk: Walk, finger: Point): Lead => ({
  finger, isGateOpen: isGateOpen(maze, walk), trail: walk.trail, missing: maze.items.filter((_, i) => !walk.taken.has(i)),
});
export const isMoving = ({ to, spin }: Walk) => to !== null || spin !== 0;
export const isBusy = (walk: Walk) => isMoving(walk) || walk.way.length > 0 || walk.orders.length > 0 || walk.finger !== null;

/** Begins whatever comes next. Returns a bump when that is not possible. */
function begin(maze: Maze, walk: Walk): News | null {
  const open = isGateOpen(maze, walk);
  const order = walk.orders.shift();
  if (order === 'left' || order === 'right') walk.spin = order === 'left' ? -1 : 1;
  else if (order === 'forward') {
    walk.to = stepFrom(maze, walk.place, walk.heading, open);
    if (walk.to === null) {
      walk.orders = [];
      return { type: 'bumped', heading: walk.heading };
    }
  } else {
    if (walk.finger) {
      // What lies behind the friend is done.
      walk.trail = walk.trail.slice(Math.max(0, walk.trail.indexOf(walk.place)));
      walk.way = follow(maze, walk.place, leadOf(maze, walk, walk.finger));
    }
    const next = walk.way.shift();
    if (next === undefined) return null;
    walk.to = next;
    walk.heading = headingTo(maze, walk.place, next);
  }
  walk.part = 0;
  return null;
}

/** Moves the friend on by some seconds. `pace` is places per second. */
export function advance(maze: Maze, walk: Walk, seconds: number, pace: number): News | null {
  if (!isMoving(walk)) {
    const bump = begin(maze, walk);
    if (bump || !isMoving(walk)) return bump;
  }
  walk.part += seconds * pace;
  if (walk.part < 1) return null;
  walk.count += 1;
  if (walk.spin !== 0) {
    walk.heading = turn(walk.heading, walk.spin);
    walk.spin = 0;
    walk.part = 0;
    return { type: 'turned' };
  }
  const from = walk.place;
  walk.place = walk.to!;
  walk.to = null;
  walk.part = 0;
  const item = maze.items.findIndex((place, i) => place === walk.place && !walk.taken.has(i));
  if (item >= 0) walk.taken.add(item);
  return { type: 'arrived', from, item: item < 0 ? null : item };
}

/** Whoever is called back in the middle of a step turns around at once. */
export function turnBack(maze: Maze, walk: Walk): void {
  if (walk.to === null) return;
  [walk.place, walk.to] = [walk.to, walk.place];
  walk.part = 1 - walk.part;
  walk.heading = headingTo(maze, walk.place, walk.to);
}

/** Where it is right now, in places. */
export function spotOf(maze: Maze, { place, to, part }: Walk): Point {
  const a = placeAt(maze, place);
  if (to === null) return a;
  const b = placeAt(maze, to);
  return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
}
