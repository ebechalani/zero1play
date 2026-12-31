// How the ball rolls. Everything happens in steps of the same length, and a step depends on nothing but
// the world before it: a shot ends the same way on every computer, and a test can try thousands of them.
import { STEP } from '@zero1/engine-sdk/shared/loop.ts';
import { BALL, clamp, KEEPER, mix, NET, POST, radians, type Aim, type Pitch } from './pitch.ts';

/** Grass slows a ball down by a fixed amount, and air more the faster it is. */
const GRIP = 2.2;
const DRAG = 0.5;
export const HARDEST = 15;
/** What is left of the speed after a bounce. */
const BOARD = 0.74;
const TOY = 0.62;
/** Slower than this, the ball lies still. */
const REST = 0.25;
/** Seconds: the keeper notices the shot, the ball lies in the net, in his arms, or far away, and it flies home. */
const NOTICE = 0.22;
export const PAUSE = { net: 1.2, caught: 0.8, out: 0.45, home: 0.6 };

export type Phase =
  /** The ball waits for a kick. */
  | 'ready'
  | 'rolling'
  /** Behind the line. */
  | 'net'
  | 'caught'
  /** It lies somewhere else. */
  | 'out'
  /** On its way back to its spot. */
  | 'home';

export interface World {
  phase: Phase;
  /** Seconds since this phase began. */
  since: number;
  /** Seconds of walking of the keeper. */
  walked: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  keeper: number;
  /** Where the second child wants the keeper to be. */
  wish: number;
  /** The keeper has it, or has just thrown it back. */
  held: boolean;
  /** Where the flight home begins. */
  from: { x: number; y: number };
  /** What happened in this very step. */
  event: Event | null;
}

export type Event =
  | { kind: 'board' | 'post' | 'net'; force: number }
  | { kind: 'thing'; index: number; force: number }
  /** `over`: everything has been seen, and nothing will move any more. */
  | { kind: 'goal' | 'caught' | 'out' | 'ready' | 'over' };

/** Up and down in the walk of the keeper, from -1 to 1. */
const sway = (walked: number, pace: number) => Math.sin(walked * pace);

export function worldOf({ ball, keeper }: Pitch, walked = 0): World {
  const x = keeper.way === 'walks' ? keeper.home + keeper.reach * sway(walked, keeper.pace) : keeper.home;
  return { phase: 'ready', since: 0, walked, x: ball.x, y: ball.y, vx: 0, vy: 0, keeper: x, wish: keeper.home, held: false, from: ball, event: null };
}

export function kick(pitch: Pitch, world: World, { angle, speed }: Aim): World {
  const { x, y } = pitch.ball;
  return { ...world, phase: 'rolling', since: 0, held: false, x, y, vx: Math.sin(radians(angle)) * speed, vy: -Math.cos(radians(angle)) * speed, event: null };
}

const approach = (from: number, to: number, by: number) => from + clamp(to - from, -by, by);

function guard({ keeper: { way, home, reach, pace } }: Pitch, world: World, waits: boolean): void {
  const isRolling = world.phase === 'rolling';
  if (way === 'child') world.keeper = approach(world.keeper, clamp(world.wish, home - reach, home + reach), pace * STEP);
  else if (way === 'walks' && (isRolling || (world.phase === 'ready' && !waits))) {
    world.walked += STEP;
    world.keeper = home + reach * sway(world.walked, pace);
  } else if (way === 'reacts') {
    if (!isRolling) world.keeper = approach(world.keeper, home, 2 * pace * STEP);
    else if (world.since > NOTICE) world.keeper = approach(world.keeper, clamp(world.x, home - reach, home + reach), pace * STEP);
  }
}

/** Bounces off something round. Returns how hard, or 0. */
function bounce(world: World, x: number, y: number, r: number, spring: number): number {
  const [dx, dy] = [world.x - x, world.y - y];
  const gap = Math.hypot(dx, dy);
  if (gap >= r + BALL || gap === 0) return 0;
  const [nx, ny] = [dx / gap, dy / gap];
  world.x = x + nx * (r + BALL);
  world.y = y + ny * (r + BALL);
  const force = -(world.vx * nx + world.vy * ny);
  if (force <= 0) return 0;
  world.vx += (1 + spring) * force * nx;
  world.vy += (1 + spring) * force * ny;
  return force;
}

/** Keeps the ball between two walls. Returns how hard it hit one of them, or 0. */
function between(world: World, axis: 'x' | 'y', min: number, max: number, spring: number): number {
  const at = world[axis];
  if (at >= min && at <= max) return 0;
  world[axis] = clamp(at, min, max);
  const speed = axis === 'x' ? 'vx' : 'vy';
  const isInto = at < min === world[speed] < 0;
  if (!isInto) return 0;
  const force = Math.abs(world[speed]);
  world[speed] *= -spring;
  return force;
}

function roll(world: World, grip = 1): number {
  const speed = Math.hypot(world.vx, world.vy);
  const left = Math.max(0, speed - (GRIP + DRAG * speed) * grip * STEP);
  if (speed > 0) {
    world.vx *= left / speed;
    world.vy *= left / speed;
  }
  world.x += world.vx * STEP;
  world.y += world.vy * STEP;
  return left;
}

function rollOnGrass(pitch: Pitch, world: World): void {
  const { goal, things, keeper, width, depth } = pitch;
  const half = goal.width / 2;
  const isInMouth = Math.abs(world.x - goal.x) < half && world.y < BALL + 0.05;
  // The ground falls a little towards the net, so that no ball stays lying on the line.
  if (isInMouth) world.vy -= 9 * STEP;
  const speed = roll(world);

  // From behind the line there is only the way into the net.
  if (Math.abs(world.x - goal.x) < half && world.y < -0.05) {
    Object.assign(world, { phase: 'net', since: 0, event: { kind: 'goal' } });
    return;
  }
  const beside = Math.max(0, Math.abs(world.x - world.keeper) - keeper.spread);
  if (Math.hypot(beside, world.y - KEEPER.y) < KEEPER.r + BALL) {
    Object.assign(world, { phase: 'caught', since: 0, vx: 0, vy: 0, held: true, event: { kind: 'caught' } });
    return;
  }
  for (const side of [-half, half]) {
    const force = bounce(world, goal.x + side, 0, POST, TOY);
    if (force > 0) world.event = { kind: 'post', force };
  }
  things.forEach(({ x, y, r }, index) => {
    const force = bounce(world, x, y, r, TOY);
    if (force > 0) world.event = { kind: 'thing', index, force };
  });
  const top = Math.abs(world.x - goal.x) < half ? -Infinity : BALL;
  const force = Math.max(between(world, 'x', BALL, width - BALL, BOARD), between(world, 'y', top, depth - BALL, BOARD));
  if (force > 0) world.event = { kind: 'board', force };
  if (speed < REST && !isInMouth) Object.assign(world, { phase: 'out', since: 0, vx: 0, vy: 0, event: { kind: 'out' } });
}

/** The net gives way, holds the ball and lets it drop. */
function rollInNet({ goal }: Pitch, world: World): void {
  roll(world, 2.4);
  const half = goal.width / 2 - BALL - POST;
  const force = Math.max(between(world, 'x', goal.x - half, goal.x + half, 0.2), between(world, 'y', BALL - NET, -0.05, 0.22));
  if (force > 0.5) world.event = { kind: 'net', force };
}

const change = (world: World, phase: Phase) => Object.assign(world, { phase, since: 0, from: { x: world.x, y: world.y } });

/** Moves a world on by `STEP` seconds, in place. Only for whoever owns this world; everybody else takes `step`. */
export function advance(pitch: Pitch, world: World, waits = false): void {
  const before = world.since;
  world.since += STEP;
  world.event = null;
  guard(pitch, world, waits);
  const { phase, since } = world;
  const isOver = (seconds: number) => since >= seconds && before < seconds;
  if (phase === 'rolling') rollOnGrass(pitch, world);
  else if (phase === 'net') {
    rollInNet(pitch, world);
    if (isOver(PAUSE.net)) world.event = { kind: 'over' };
  } else if (phase === 'caught') {
    world.x += (world.keeper - world.x) * 0.12;
    world.y += (KEEPER.y - world.y) * 0.12;
    if (isOver(PAUSE.caught)) {
      if (pitch.keeper.way === 'child') world.event = { kind: 'over' };
      else change(world, 'home');
    }
  } else if (phase === 'out' && isOver(PAUSE.out)) change(world, 'home');
  else if (phase === 'home') {
    const share = Math.min(1, since / PAUSE.home);
    const eased = share * share * (3 - 2 * share);
    world.x = mix(world.from.x, pitch.ball.x, eased);
    world.y = mix(world.from.y, pitch.ball.y, eased);
    if (share === 1) Object.assign(change(world, 'ready'), { ...pitch.ball, event: { kind: 'ready' } });
  }
}

/**
 * The world, `STEP` seconds later. `waits`: the keeper stands still until somebody shoots, for
 * children who need calm.
 */
export function step(pitch: Pitch, before: World, waits = false): World {
  const world = { ...before };
  advance(pitch, world, waits);
  return world;
}

/** How far a ball rolls on open grass. */
export const rangeOf = (speed: number) => speed / DRAG - (GRIP / DRAG ** 2) * Math.log(1 + (DRAG * speed) / GRIP);

/** The kick that rolls so far. */
export function speedFor(range: number): number {
  let [low, high] = [0, HARDEST];
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (rangeOf(middle) < range) low = middle;
    else high = middle;
  }
  return high;
}

/** Seconds until the keeper has lifted the ball. */
const LIFT = 0.25;
/** How high above the grass the ball is: in the arms of the keeper, or on its flight home. */
export function heightOf({ phase, held, since }: World): number {
  if (!held) return 0;
  const top = 0.26;
  if (phase === 'caught') return top * Math.min(1, since / LIFT);
  if (phase !== 'home') return 0;
  const share = Math.min(1, since / PAUSE.home);
  return top * (1 - share) + Math.sin(share * Math.PI) * 1.3;
}
