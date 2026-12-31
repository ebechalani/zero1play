// A little ship sinks to the ground: gravity, an engine below, two small ones at the sides and, where
// there is air, its brake. The numbers are those of the real worlds, all slowed down in the same way.
import { createRng } from '@zero1/core';
import { clamp } from '../kit/pictures.ts';
import { DT, heightAt, isHeld, LAUGH, READY, smooth, type Flight, type Held, type Point } from './flight.ts';

export type Place = 'moon' | 'mars' | 'earth';
export interface LandRound {
  mode: 'land';
  seed: number;
  place: Place;
  /** The two small engines at the sides. */
  sideways: boolean;
  /** Width of the landing place. */
  pad: number;
  hills: boolean;
  moving: boolean;
  /** How high above the landing place it begins. */
  height: number;
  /** Which true sentence is told at the end. */
  fact: number;
}

/** What every window shows at least. A wider or higher one shows more sky and lets the ship go there. */
export const LAND = { width: 120, height: 90 };
export interface Room {
  left: number;
  right: number;
  top: number;
}
export const LAND_ROOM: Room = { left: 0, right: LAND.width, top: 0 };

/** Metres per second, every second. */
export const REAL_PULL: Record<Place, number> = { moon: 1.62, mars: 3.71, earth: 9.81 };
/** Units of the scene for a metre, in slowed-down time. */
const SLOW = 1.2;
/** How strongly the air brakes. The Moon has none, and that of Mars is thin. */
const AIR: Record<Place, number> = { moon: 0, mars: 0.06, earth: 0.55 };
/** The engine is stronger than the pull by this factor. */
const ENGINE: Record<Place, number> = { moon: 2.1, mars: 2, earth: 1.8 };
/** So fast is still soft. */
const SOFT: Record<Place, number> = { moon: 5.2, mars: 6, earth: 7.5 };
/** Up to so many times that, the ship wobbles but stays. */
export const DOUBTFUL = 1.6;
const SIDE = 5;
/** Its small engines stop a sideways drift by themselves. */
const STEADY = 0.45;
const HOP = 26;

/** The ship: `x` is its middle and `y` the lowest point of its feet. */
export const SHIP = { feet: 5.5, height: 17, side: 8 };

export interface LandScene {
  round: LandRound;
  ground: Point[];
  /** `travel`: how far it goes to each side. */
  pad: { x: number; y: number; width: number; travel: number; seconds: number };
  start: Point;
}

const FLOOR = 79;

export function landScene(round: LandRound): LandScene {
  const rng = createRng(round.seed);
  const between = (min: number, max: number) => min + rng.next() * (max - min);
  const travel = round.moving ? between(9, 13) : 0;
  const room = round.pad / 2 + travel;
  const x = round.sideways ? between(room + 16, LAND.width - room - 16) : LAND.width / 2;
  const y = FLOOR - 3;
  // It begins on the other side, so there is something to steer.
  const start = round.sideways ? clamp(x + (x > LAND.width / 2 ? -1 : 1) * between(24, 46), 14, LAND.width - 14) : x;

  const ground: Point[] = [];
  const valley = room + 7;
  for (let at = -90; at <= LAND.width + 90; at += 12) {
    const far = Math.abs(at - x) - valley;
    if (far <= 0) continue;
    const highest = round.hills ? Math.min(24, 3 + far * 0.7) : 2.5;
    ground.push({ x: at, y: FLOOR - (round.hills ? between(0.35, 1) : between(0, 1)) * highest });
  }
  ground.push({ x: x - valley, y: FLOOR }, { x: x + valley, y: FLOOR });
  ground.sort((a, b) => a.x - b.x);
  return { round, ground: smooth(ground), pad: { x, y, width: round.pad, travel, seconds: 15 }, start: { x: start, y: y - round.height } };
}

export interface Lander extends Flight {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How the landing was. */
  isSoft: boolean;
}

/** In a high window it begins higher up. */
export const newLander = ({ start }: LandScene, room: Room = LAND_ROOM): Lander => ({ ...READY, x: start.x, y: start.y + Math.max(-30, room.top * 0.5), vx: 0, vy: 0, isSoft: false });

/** Where the landing place is, and how fast it moves. */
export function padAt({ pad }: LandScene, time: number): { x: number; vx: number } {
  if (pad.travel === 0) return { x: pad.x, vx: 0 };
  const turn = (2 * Math.PI) / pad.seconds;
  return { x: pad.x + pad.travel * Math.sin(turn * time), vx: pad.travel * turn * Math.cos(turn * time) };
}

/** 0 is as gentle as can be, up to 1 is soft, up to `DOUBTFUL` it can still stand, and beyond that it hops. */
export function dangerOf(scene: LandScene, { vx, vy, time }: Lander): number {
  const aside = scene.round.sideways ? Math.abs(vx - padAt(scene, time).vx) * 0.9 : 0;
  return Math.max(0, vy, aside) / SOFT[scene.round.place];
}
type Mood = 'smile' | 'doubt' | 'worry';
export const moodOf = (danger: number): Mood => (danger <= 1 ? 'smile' : danger <= DOUBTFUL ? 'doubt' : 'worry');

const groundBelow = (scene: LandScene, x: number) => Math.min(...[-SHIP.feet, 0, SHIP.feet].map((side) => heightAt(scene.ground, x + side)));

/** Up on the balloon legs, back to where there is time to try again. */
function hop(scene: LandScene, ship: Lander, y: number, vx: number, room: Room): Lander {
  const { place } = scene.round;
  const rise = clamp(y - SHIP.height - room.top - 6, 8, HOP);
  const vy = -Math.sqrt(2 * REAL_PULL[place] * SLOW * rise) * (1 + 0.6 * AIR[place]);
  return { ...ship, y, vx, vy, bumps: ship.bumps + 1, laugh: LAUGH };
}

/** One step of the clock. */
export function stepLander(scene: LandScene, before: Lander, held: Held, room: Room = LAND_ROOM): Lander {
  if (before.phase === 'waiting' && !isHeld(held)) return before;
  const { round, pad } = scene;
  const time = before.time + DT;
  const place = padAt(scene, time);
  if (before.phase === 'arrived') return { ...before, time, x: before.x + place.x - padAt(scene, before.time).x, laugh: 0 };

  const pull = REAL_PULL[round.place] * SLOW;
  const aside = round.sideways ? Number(held.right ?? false) - Number(held.left ?? false) : 0;
  let vx = before.vx + (aside * SIDE - STEADY * before.vx) * DT;
  let vy = before.vy + (pull - (held.up ? pull * ENGINE[round.place] : 0) - AIR[round.place] * before.vy) * DT;
  let x = before.x + vx * DT;
  let y = before.y + vy * DT;
  // The edges of the picture are soft, too.
  const [left, right, top] = [room.left + SHIP.side, room.right - SHIP.side, room.top + SHIP.height + 1];
  if (x < left || x > right) [x, vx] = [clamp(x, left, right), 0];
  if (y < top) [y, vy] = [top, Math.max(0, vy)];
  const ship: Lander = { ...before, phase: 'flying', time, x, y, vx, vy, laugh: Math.max(0, before.laugh - DT) };

  const isAbove = Math.abs(x - place.x) <= pad.width / 2;
  if (isAbove && vy >= 0 && y >= pad.y && before.y <= pad.y + 0.5) {
    const danger = dangerOf(scene, ship);
    if (danger > DOUBTFUL) return hop(scene, ship, pad.y, vx * 0.3, room);
    return { ...ship, phase: 'arrived', y: pad.y, vx: 0, vy: 0, isSoft: danger <= 1 };
  }
  const floor = groundBelow(scene, x);
  // Beside the place it hops as well, and a little towards it.
  if (y >= floor) return hop(scene, ship, floor, clamp((place.x - x) * 0.3, -10, 10), room);
  return ship;
}

/** What a good pilot would hold now. The arrows of the help show the same. */
export function landPilot(scene: LandScene, ship: Lander): Held {
  const { round, pad } = scene;
  const place = padAt(scene, ship.time);
  const pull = REAL_PULL[round.place] * SLOW;
  const high = pad.y - ship.y;
  const far = place.x - ship.x;
  const sideways = clamp(far * 0.55, -7.5, 7.5) + place.vx;
  const isAbove = Math.abs(far) < pad.width / 2 - 1.5;
  // Slower and slower towards the ground. Until it is above the place, it stays above the hills.
  const brake = 0.5 * pull * (ENGINE[round.place] - 1);
  const stay = round.hills ? 28 : 12;
  const sinking = isAbove || !round.sideways ? Math.min(SOFT[round.place] * 0.75 + Math.sqrt(2 * brake * Math.max(0, high - 4)) * 0.5, 14) : clamp((high - stay) * 0.4, -4, 7);
  return {
    up: ship.vy > sinking,
    left: round.sideways && ship.vx > sideways + 0.7,
    right: round.sideways && ship.vx < sideways - 0.7,
  };
}
