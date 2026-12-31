// A submarine: water in its tanks makes it heavier than the sea, air makes it lighter. The propeller
// pushes it along, and the rudder only turns it while water streams past.
import { clamp } from '../kit/pictures.ts';
import { DT, isHeld, LAUGH, READY, towards, type Flight, type Held, type Point } from './flight.ts';
import { roomAt, SEA, SUB, type SeaScene, type Steering } from './sea.ts';

export interface Submarine extends Flight {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Water in the tanks, from 0 to 1. At a half it floats where it is. */
  water: number;
  /** -1 is back, 0 is stop, and there are three speeds ahead. */
  speed: number;
  /** -1 points the nose up, 1 points it down. */
  rudder: number;
  /** Which things are collected. */
  taken: boolean[];
  /** Seconds until the next bump counts. */
  calm: number;
}

export const FASTEST = 3;
const LIFT = 9;
const DRAG = { x: 0.8, y: 1.05 };
const PUSH = 5.2;
const RUDDER = 0.55;
/** How much water runs in or out in a second. */
const PUMP = 0.75;
/** Without a hand on the buttons a pump brings the tanks back to the middle, quickly for beginners. */
const TRIM: Record<Steering, number> = { tanks: 0.7, propeller: 0.35, rudder: 0.12 };
/** Up to this speed it only lies down softly. */
const HARD = 7;
const REACH = 4;
/** The opening of the gate. */
export const DOOR = 5.5;

export const newSubmarine = ({ start, things }: SeaScene): Submarine => ({ ...READY, ...start, vx: 0, vy: 0, water: 0.5, speed: 0, rudder: 0, taken: things.map(() => false), calm: 0 });
export const isOpen = (sub: Submarine) => sub.taken.every(Boolean);

/** The propeller goes one step faster or slower. */
export const shift = (sub: Submarine, by: number): Submarine => ({ ...sub, phase: sub.phase === 'waiting' ? 'flying' : sub.phase, speed: clamp(sub.speed + by, -1, FASTEST) });
/** Level, nose up, nose down, and level again. */
export const turnRudder = (sub: Submarine): Submarine => ({ ...sub, rudder: sub.rudder === 0 ? -1 : sub.rudder === -1 ? 1 : 0 });

/** Where the submarine goes by itself while the child only works the tanks: to the next thing, and at last to the gate. */
const nextStop = (scene: SeaScene, { taken }: Submarine) => scene.things[taken.indexOf(false)]?.x ?? scene.gate.x;

/** Nothing farther away than this can be touched. */
const NEARBY = 8;

/** The nearest point of a line of rock. */
function nearest(line: readonly Point[], at: Point): Point & { far: number } {
  let best = { x: 0, y: 0, far: Infinity };
  for (let i = 1; i < line.length; i++) {
    const [from, to] = [line[i - 1], line[i]];
    if (to.x < at.x - NEARBY || from.x > at.x + NEARBY) continue;
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const share = clamp(((at.x - from.x) * dx + (at.y - from.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const [x, y] = [from.x + dx * share, from.y + dy * share];
    const far = Math.hypot(at.x - x, at.y - y);
    if (far < best.far) best = { x, y, far };
  }
  return best;
}

const KNOBS = [-5, 0, 5];

export function stepSubmarine(scene: SeaScene, before: Submarine, held: Held): Submarine {
  const { steering } = scene.round;
  if (before.phase === 'waiting' && !isHeld(held)) return before;
  // Through the gate and out of sight.
  if (before.phase === 'arrived') return { ...before, time: before.time + DT, laugh: 0, x: Math.min(before.x + 11 * DT, scene.gate.x + 26), y: towards(before.y, scene.gate.y, 6 * DT) };
  const pump = Number(held.down ?? false) - Number(held.up ?? false);
  const water = pump === 0 ? towards(before.water, 0.5, TRIM[steering] * DT) : clamp(before.water + pump * PUMP * DT, 0, 1);
  const push = steering === 'tanks' ? clamp((nextStop(scene, before) - before.x) * 0.5, -1.5, 1.5) : before.speed;
  const rudder = steering === 'rudder' ? before.rudder : 0;
  let vx = before.vx + (push * PUSH - DRAG.x * before.vx) * DT;
  let vy = before.vy + ((water - 0.5) * 2 * LIFT + rudder * RUDDER * before.vx - DRAG.y * before.vy) * DT;
  let x = before.x + vx * DT;
  let y = before.y + vy * DT;

  // Out of the water nothing carries it.
  if (y < SEA.top + 2) [y, vy] = [SEA.top + 2, Math.max(0, vy)];
  if (x < SUB.half) [x, vx] = [SUB.half, Math.max(0, vx)];
  const now: Submarine = { ...before, phase: 'flying', time: before.time + DT, water, laugh: Math.max(0, before.laugh - DT), calm: Math.max(0, before.calm - DT) };

  // The gate: with everything on board and at the right depth it goes in, otherwise soft fenders stop it.
  const { gate } = scene;
  const fits = Math.abs(y - gate.y) < DOOR && isOpen(before);
  if (fits && x > gate.x - 7) return { ...now, phase: 'arrived', x, y, speed: 1, water: 0.5, vx: 0, vy: 0, rudder: 0 };
  if (x > gate.x - 7) [x, vx] = [gate.x - 7, Math.min(0, vx)];

  let hardest = 0;
  for (const line of scene.rock ? [scene.ground, scene.rock] : [scene.ground]) {
    for (const knob of KNOBS) {
      const at = { x: x + knob, y };
      const stone = nearest(line, at);
      if (stone.far >= SUB.radius) continue;
      const [nx, ny] = [(at.x - stone.x) / (stone.far || 1), (at.y - stone.y) / (stone.far || 1)];
      x += nx * (SUB.radius - stone.far);
      y += ny * (SUB.radius - stone.far);
      const into = -(vx * nx + vy * ny);
      if (into <= 0) continue;
      hardest = Math.max(hardest, into);
      // A soft touch only stops it, a hard one throws it back.
      const back = into > HARD ? into * 1.7 : into;
      vx += nx * back;
      vy += ny * back;
    }
  }
  if (hardest > HARD && now.calm === 0) [now.bumps, now.laugh, now.calm] = [now.bumps + 1, LAUGH, 1.2];

  const taken = before.taken.map((isTaken, i) => isTaken || KNOBS.some((knob) => Math.hypot(x + knob - scene.things[i].x, y - scene.things[i].y) < SUB.radius + REACH));
  return { ...now, x, y, vx, vy, taken };
}

/* ---------- The good pilot ---------- */

interface Orders extends Held {
  /** The speed that the propeller should have. */
  speed: number;
}

/** What to hold now, and how fast to go. The arrows of the help show the same. */
export function divePilot(scene: SeaScene, sub: Submarine): Orders {
  const missing = scene.things.findIndex((_, i) => !sub.taken[i]);
  const goal = scene.things[missing] ?? scene.gate;
  const far = goal.x - sub.x;
  const here = roomAt(scene, sub.x);
  const ahead = roomAt(scene, sub.x + Math.sign(far) * 10);
  const next = roomAt(scene, sub.x + Math.sign(far) * 20);
  const [top, bottom] = [Math.max(here.top, ahead.top, next.top), Math.min(here.bottom, ahead.bottom, next.bottom)];
  const isNear = Math.abs(far) < 26;
  // On the way it keeps to the middle of the free water; near a thing it goes to its depth.
  const free = top < bottom ? clamp(isNear ? goal.y : (top + bottom) / 2, top + 1, bottom - 1) : (top + bottom) / 2;
  const depth = isNear && Math.abs(far) < 10 ? clamp(goal.y, here.top, here.bottom) : free;
  const deeper = depth - sub.y;
  const vy = clamp(deeper * 0.8, -5.5, 5.5);
  const water = clamp(0.5 + (DRAG.y * vy + 2.2 * (vy - sub.vy)) / (2 * LIFT), 0.05, 0.95);
  const speed = scene.round.steering === 'tanks' ? 0 : Math.abs(far) < 3 && missing >= 0 ? 0 : Math.abs(deeper) > 9 ? 0 : far < 0 ? -1 : isNear || Math.abs(deeper) > 4 ? 1 : 2;
  return { down: water > sub.water + 0.05, up: water < sub.water - 0.05, speed };
}
