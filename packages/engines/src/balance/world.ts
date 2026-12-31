// How the ball rolls. One step moves everything on by a hundred-and-twentieth of a second and depends on
// nothing but the world before it, so a test can play every board, and it plays like that everywhere.
import { STEP } from '@zero1/engine-sdk/shared/loop.ts';
import { BALL, distance, HOLE, nearest, placeOf, placesOf, WALL, wayTo, type Board, type Point, type Wall, type Water } from './board.ts';

/** How lively a ball is. */
export interface Pace {
  /** Places per second, every second, on a board that leans as far as it can. */
  pull: number;
  /** What slows the ball down while somebody steers, and more of it when nobody does. */
  drag: number;
  rest: number;
}
export const PACES = {
  calm: { pull: 5.2, drag: 2, rest: 3.6 },
  normal: { pull: 7, drag: 1.8, rest: 2.8 },
  lively: { pull: 9.5, drag: 1.5, rest: 1.9 },
} satisfies Record<string, Pace>;

/** Below this speed no step can carry the ball through a wall. */
const FASTEST = 7;
const BOUNCE = 0.32;
/** A bump that is worth a sound, in places per second. */
const KNOCK = 0.55;
/** The board follows the hand a little later. */
const LAG = 0.07;
/** So much of the full lean a slope is worth. */
const SLOPE = 0.45;
/** From so far away a flag, a number or the opener is touched, and a wrong number only when the ball really rolls over it. */
const REACH = 0.42;
const OVER = 0.3;
/** Seconds. */
export const TIMES = { sink: 0.5, rise: 0.8, cup: 1.1, stay: 1.7, slide: 1.1 };

export type Phase =
  | 'roll'
  /** It fell. */
  | 'sink'
  /** It laughs at the flag from which it goes on. */
  | 'rise'
  /** It has arrived. */
  | 'cup'
  | 'done';

export type Happening =
  | { type: 'bump'; force: number }
  /** `shut`: a knock at the closed gate. */
  | { type: 'fall' | 'splash' | 'back' | 'shut' | 'open' | 'arrive' | 'done' }
  | { type: 'flag'; index: number }
  | { type: 'number' | 'wrong'; spot: number };

export interface World {
  time: number;
  phase: Phase;
  /** Seconds in this phase. */
  since: number;
  ball: Point;
  speed: Point;
  lean: Point;
  /** Where the ball fell, or where it lies in the end. */
  grave: Point;
  /** From here it goes on after a fall. */
  home: Point;
  falls: number;
  isGateOpen: boolean;
  /** How many numbers were found. */
  found: number;
  /** A wrong number under the ball. It shakes once. */
  under: number | null;
  /** What happened in this step. */
  news: Happening[];
}

export interface Play {
  board: Board;
  pace: Pace;
  /** The numbers in their order, each as the place where it lies in `board.spots`. */
  spots: readonly number[];
  /** Calm mode: bridges lie still. */
  still: boolean;
}

export const newWorld = ({ board }: Play): World => ({
  time: 0, phase: 'roll', since: 0, ball: board.start, speed: { x: 0, y: 0 }, lean: { x: 0, y: 0 }, grave: board.start, home: board.start,
  falls: 0, isGateOpen: false, found: 0, under: null, news: [],
});

const NONE: Point = { x: 0, y: 0 };
const plus = (a: Point, b: Point, times = 1): Point => ({ x: a.x + b.x * times, y: a.y + b.y * times });
/** No longer than `most`. */
export function atMost(vector: Point, most: number): Point {
  const length = Math.hypot(vector.x, vector.y);
  return length > most ? { x: (vector.x * most) / length, y: (vector.y * most) / length } : vector;
}

/* ---------- The bridge ---------- */

const middleStop = (length: number) => Math.floor((length - 1) / 2);

/** The middle of a bridge, and how fast it moves. It stays at every place for a while, and glides to the next one. */
export function bridgeOn(water: Water, time: number, still: boolean): { at: Point; speed: Point } {
  const last = water.length - 1;
  const on = (stop: number, speed: number) =>
    water.along === 'x' ? { at: { x: water.x + stop, y: water.y }, speed: { x: speed, y: 0 } } : { at: { x: water.x, y: water.y + stop }, speed: { x: 0, y: speed } };
  if (still || last === 0) return on(middleStop(water.length), 0);
  const turn = TIMES.stay + TIMES.slide;
  const count = Math.floor(time / turn) % (2 * last);
  const [from, to] = count < last ? [count, count + 1] : [2 * last - count, 2 * last - count - 1];
  const share = Math.max(0, (time % turn) - TIMES.stay) / TIMES.slide;
  // Softly off and softly on.
  return on(from + ((to - from) * (1 - Math.cos(Math.PI * share))) / 2, share > 0 ? ((to - from) * Math.PI * Math.sin(Math.PI * share)) / (2 * TIMES.slide) : 0);
}

const isOver = ({ x, y }: Point, middle: Point, half = 0.5) => Math.abs(x - middle.x) < half && Math.abs(y - middle.y) < half;

/* ---------- One step ---------- */

/** Pushes the ball out of everything solid and turns its speed around. Returns the hardest bump. */
function collide(walls: readonly Wall[], { cols, rows }: Board, ball: Point, speed: Point): { ball: Point; speed: Point; force: number } {
  let force = 0;
  const push = (normal: Point, depth: number) => {
    ball = plus(ball, normal, depth);
    const into = speed.x * normal.x + speed.y * normal.y;
    if (into >= 0) return;
    force = Math.max(force, -into);
    speed = plus(speed, normal, -into * (1 + (into < -KNOCK ? BOUNCE : 0)));
  };
  // Twice, because one wall can push the ball into another one in a corner.
  for (let round = 0; round < 2; round++) {
    for (const wall of walls) {
      const at = nearest(wall, ball);
      const gap = distance(at, ball);
      if (gap < BALL + WALL && gap > 0) push({ x: (ball.x - at.x) / gap, y: (ball.y - at.y) / gap }, BALL + WALL - gap);
    }
    if (ball.x < BALL) push({ x: 1, y: 0 }, BALL - ball.x);
    if (ball.y < BALL) push({ x: 0, y: 1 }, BALL - ball.y);
    if (ball.x > cols - BALL) push({ x: -1, y: 0 }, ball.x - cols + BALL);
    if (ball.y > rows - BALL) push({ x: 0, y: -1 }, ball.y - rows + BALL);
  }
  return { ball, speed, force };
}

/** `want` is how the hand holds the board: at most 1 long, and null when nobody steers. */
export function advance(world: World, play: Play, want: Point | null, dt = STEP): World {
  const { board, pace, still } = play;
  const news: Happening[] = [];
  const target = world.phase === 'roll' && want ? atMost(want, 1) : NONE;
  const lean = plus(world.lean, plus(target, world.lean, -1), Math.min(1, dt / LAG));
  const next: World = { ...world, time: world.time + dt, since: world.since + dt, lean, news };
  const enter = (phase: Phase, changes: Partial<World> = {}) => Object.assign(next, { phase, since: 0, speed: NONE }, changes);

  if (world.phase !== 'roll') {
    if (world.phase === 'sink' || world.phase === 'cup') next.ball = plus(world.ball, plus(world.grave, world.ball, -1), Math.min(1, dt * 14));
    if (world.phase === 'sink' && next.since >= TIMES.sink) {
      enter('rise', { ball: world.home });
      news.push({ type: 'back' });
    } else if (world.phase === 'rise' && next.since >= TIMES.rise) enter('roll');
    else if (world.phase === 'cup' && next.since >= TIMES.cup) {
      enter('done');
      news.push({ type: 'done' });
    }
    return next;
  }

  const water = board.waters.find((entry) => placesOf(entry).some((place) => isOver(world.ball, place)));
  const bridge = water && bridgeOn(water, world.time, still);
  const isCarried = bridge !== undefined && isOver(world.ball, bridge.at, 0.58);
  const slope = board.slopes.find((entry) => isOver(world.ball, entry));
  const ground = isCarried ? bridge.speed : NONE;
  const force = plus(lean, slope?.down ?? NONE, SLOPE);
  const slip = plus(world.speed, ground, -1);
  const speed = plus(plus(world.speed, force, pace.pull * dt), slip, -(want ? pace.drag : pace.rest) * dt);
  const moved = atMost(speed, FASTEST);
  const walls = board.gate && !world.isGateOpen ? [...board.walls, board.gate] : board.walls;
  const hit = collide(walls, board, plus(world.ball, moved, dt), moved);
  next.ball = hit.ball;
  next.speed = hit.speed;
  const { ball } = next;
  if (hit.force > KNOCK) {
    news.push({ type: 'bump', force: hit.force });
    if (board.gate && !world.isGateOpen && distance(nearest(board.gate, ball), ball) < BALL + WALL + 0.02) news.push({ type: 'shut' });
  }
  const hole = board.holes.find((entry) => distance(entry, ball) < HOLE);
  // The shore is a little wider than it looks.
  const isWet = water !== undefined && !isCarried && placesOf(water).some((place) => isOver(ball, place, 0.44));
  if (hole || isWet) {
    news.push({ type: hole ? 'fall' : 'splash' });
    return enter('sink', { grave: hole ?? ball, falls: world.falls + 1, under: null });
  }

  const flag = board.flags.findIndex((entry) => distance(entry, ball) < REACH);
  if (flag >= 0 && distance(world.home, board.flags[flag]!) > 0) {
    next.home = board.flags[flag]!;
    news.push({ type: 'flag', index: flag });
  }
  const isComplete = world.found === play.spots.length;
  if (!isComplete) {
    const wanted = play.spots[world.found]!;
    if (distance(board.spots[wanted]!, ball) < REACH) {
      next.found = world.found + 1;
      next.home = board.spots[wanted]!;
      next.under = null;
      news.push({ type: 'number', spot: wanted });
    } else {
      const wrong = play.spots.slice(world.found + 1).find((spot) => distance(board.spots[spot]!, ball) < (world.under === spot ? REACH : OVER)) ?? null;
      if (wrong !== null && wrong !== world.under) news.push({ type: 'wrong', spot: wrong });
      next.under = wrong;
    }
  }
  const opens = play.spots.length > 0 ? next.found === play.spots.length : board.opener !== null && distance(board.opener, ball) < REACH;
  if (!world.isGateOpen && board.gate && opens) {
    next.isGateOpen = true;
    news.push({ type: 'open' });
  }
  if (distance(board.goal, ball) < REACH - 0.06 && next.found === play.spots.length) {
    news.push({ type: 'arrive' });
    return enter('cup', { grave: board.goal });
  }
  return next;
}

/** The way from the ball to what comes next: the next number, what opens the gate, or the flag. */
export function wayOn(world: World, { board, spots, still }: Play): Point[] {
  const bridges = still ? board.waters.map((water) => bridgeOn(water, 0, true).at) : undefined;
  const avoid = spots.slice(world.found).map((spot) => board.spots[spot]!);
  const from = placeOf(board, world.phase === 'sink' ? world.home : world.ball);
  // At the edge of a hole the ball is in the same place as the hole. Its way begins next door, on the nearer side.
  const [aside, ahead] = [Math.sign(world.ball.x - from.x), Math.sign(world.ball.y - from.y)];
  const starts = board.holes.some((hole) => distance(hole, from) < HOLE) ? [{ x: from.x + aside, y: from.y }, { x: from.x, y: from.y + ahead }] : [from];
  const go = (to: Point) => starts.reduce<Point[] | null>((way, start) => way ?? wayTo(board, start, to, { isGateOpen: world.isGateOpen, avoid, bridges }), null);
  if (world.found < spots.length) return go(board.spots[spots[world.found]!]!) ?? [];
  return go(board.goal) ?? (board.opener && go(board.opener)) ?? [];
}
