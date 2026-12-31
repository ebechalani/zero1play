// What a finger, a tap or a swipe means for somebody who can only walk in corridors. Pure functions.
import { exits, headingTo, placeAt, stepFrom, type Heading, type Maze, type Point } from './maze.ts';

/** Around a corner or two the friend finds the way alone. Farther away the child has to show it. */
const REACH = 3;
/** So much nearer a step has to bring the friend, in places. Otherwise it would walk to and fro. */
const GAIN = 0.3;

const away = (maze: Maze, place: number, { x, y }: Point) => {
  const at = placeAt(maze, place);
  return Math.hypot(at.x + 0.5 - x, at.y + 0.5 - y);
};

/** The way to a place that is only a few steps away, or null. */
function shortWay(maze: Maze, from: number, to: number, isGateOpen: boolean, reach = REACH): number[] | null {
  let ends = [[from]];
  for (let steps = 0; steps <= reach; steps++) {
    const found = ends.find((way) => way.at(-1) === to);
    if (found) return found.slice(1);
    ends = ends.flatMap((way) =>
      exits(maze, way.at(-1)!).flatMap((heading) => {
        const next = stepFrom(maze, way.at(-1)!, heading, isGateOpen);
        return next === null || way.includes(next) ? [] : [[...way, next]];
      }),
    );
  }
  return null;
}

/** Everything that can be seen from here, down the straight corridors. The gate stops the walk, not the eye. */
export function inSight(maze: Maze, from: number, isGateOpen: boolean): number[] {
  return exits(maze, from).flatMap((heading) => straight(maze, from, heading, isGateOpen));
}
function straight(maze: Maze, from: number, heading: number, isGateOpen: boolean): number[] {
  const way: number[] = [];
  for (let next = stepFrom(maze, from, heading, isGateOpen); next !== null; next = stepFrom(maze, next, heading, isGateOpen)) way.push(next);
  return way;
}

/** The place under a finger, or the nearest one when it has left the maze. 0.5, 0.5 is the middle of the first place. */
function placeUnder({ cols, rows }: Maze, { x, y }: Point): number {
  const clamp = (value: number, count: number) => Math.min(count - 1, Math.max(0, Math.floor(value)));
  return clamp(y, rows) * cols + clamp(x, cols);
}

/** What the friend knows about the finger that leads it. */
export interface Lead {
  finger: Point;
  isGateOpen: boolean;
  /** The places where the finger went. */
  trail: readonly number[];
  /** Places of things that are still to be collected. */
  missing: readonly number[];
}

/** The trail with the place where the finger is now, as long as it keeps to the corridors. So a quick finger does not lose its friend. What it takes back is forgotten, but never a thing that it has shown. */
export function traceOn(maze: Maze, { finger, isGateOpen, trail, missing }: Lead): number[] {
  const under = placeUnder(maze, finger);
  const last = trail.lastIndexOf(under);
  if (last >= 0 && !trail.slice(last + 1).some((place) => missing.includes(place))) return trail.slice(0, last + 1);
  let on = [...trail];
  for (const place of trail.length > 0 ? (shortWay(maze, trail.at(-1)!, under, isGateOpen) ?? []) : []) {
    const back = on.lastIndexOf(place);
    if (back < 0 || on.slice(back + 1).some((place) => missing.includes(place))) on.push(place);
    else on = on.slice(0, back + 1);
  }
  return on;
}

/** The next steps of a friend who is pulled by a finger: around the next corners, then where the finger went, and otherwise as near as one step can bring it. */
export function follow(maze: Maze, from: number, { finger, isGateOpen, trail, missing }: Lead): number[] {
  const on = trail.includes(from) ? trail.slice(trail.indexOf(from) + 1) : [];
  if (on.some((place) => missing.includes(place))) return on;
  const way = shortWay(maze, from, placeUnder(maze, finger), isGateOpen);
  if (way) return way;
  if (on.length > 0) return on;
  let best = { to: -1, far: away(maze, from, finger) - GAIN };
  for (const heading of exits(maze, from)) {
    const to = stepFrom(maze, from, heading, isGateOpen);
    if (to !== null && away(maze, to, finger) < best.far) best = { to, far: away(maze, to, finger) };
  }
  return best.to < 0 ? [] : [best.to];
}

/** The walk after a tap: straight to a place in sight or around the corner, and to any other one as far as it comes nearer. */
export function walkTo(maze: Maze, from: number, to: number, isGateOpen: boolean): number[] {
  const { x, y } = placeAt(maze, to);
  const at = placeAt(maze, from);
  if (x === at.x || y === at.y) {
    const way = to === from ? [] : straight(maze, from, Math.abs(to - from) < maze.cols && y === at.y ? (to > from ? 1 : 3) : to > from ? 2 : 0, isGateOpen);
    if (way.includes(to)) return way.slice(0, way.indexOf(to) + 1);
  }
  const way: number[] = [];
  for (let here = from; here !== to && way.length < maze.ways.length; here = way.at(-1)!) {
    const steps = follow(maze, here, { finger: { x: x + 0.5, y: y + 0.5 }, isGateOpen, trail: [], missing: [] });
    if (steps.length === 0) break;
    way.push(...steps);
  }
  return way;
}

/** One swipe: along the corridor and around its corners, until there is something to decide or to find. */
export function runAlong(maze: Maze, from: number, heading: number, isGateOpen: boolean): number[] {
  const way: number[] = [];
  let before = from;
  for (let here = stepFrom(maze, from, heading, isGateOpen); here !== null && !way.includes(here); ) {
    way.push(here);
    const back = headingTo(maze, here, before);
    const on = exits(maze, here).filter((exit) => exit !== back);
    if (on.length !== 1 || maze.items.includes(here) || here === maze.goal) break;
    before = here;
    here = stepFrom(maze, here, on[0], isGateOpen);
  }
  return way;
}

/** The heading of a movement on the screen, or null while it is too short to tell. */
export function headingOf(dx: number, dy: number, least: number): Heading | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < least) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
}

/** True where nothing goes on: the only way is the one back. */
export const isDeadEnd = (maze: Maze, place: number) => exits(maze, place).length === 1 && place !== maze.goal;
