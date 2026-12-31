// The sky as numbers. A test can fly through it without a screen.
import { createRng, type Rng } from '@zero1/core';
import type { SkyPlan, Spot } from './layout.ts';
import type { FlightRound, Sign } from './logic.ts';

export interface Cloud extends Spot {
  /** Its place in the wave. */
  id: number;
  sign: Sign;
  isRight: boolean;
  /** The middle of its row, and where it is in moving up and down. */
  level: number;
  phase: number;
  /** Somebody flew into it although it was not its turn. It lets everybody pass now. */
  isPuffed: boolean;
}

/** `arrived`: the right one. `bumped`: another one. `missed`: the right one flew by, and there is a new wave with it. */
export type Happening = { type: 'arrived' | 'bumped'; cloud: Cloud } | { type: 'missed' };

export interface World {
  sky: SkyPlan;
  round: FlightRound;
  rng: Rng;
  /** Nothing moves by itself: clouds wait in columns. */
  isStill: boolean;
  /** The place on the string of the sign that is looked for. */
  next: number;
  /** Clouds come in waves. In each of them there is exactly one right one. */
  wave: number;
  /** Seconds since this wave came. */
  age: number;
  clouds: Cloud[];
  plane: Spot & { vx: number; vy: number };
  /** Where a finger or the mouse is. */
  aim: Spot;
  /** Keys that are held: -1, 0 or 1 in both directions. */
  keys: Spot;
  /** The cloud somebody chose. The plane flies there, wherever it drifts, and past all others. */
  chosen: number | null;
  /** The cloud that lay where somebody steered, and since when. One that drifts into a waiting plane is nobody's mistake. */
  steeredInto: { id: number; since: number } | null;
}

/** Seconds in which a new wave glides in, before it drifts with the wind. */
const ARRIVAL = 1.1;
/** Before that, a second quick tap was still meant for the cloud that has just burst. */
const BLINK = 0.45;
/** Seconds that somebody has to stay in a cloud. Until then it only lies on the way. */
const MEANT = 0.25;
/** Seconds between seeing a cloud and touching it. */
const REACTION = 0.25;
const TAU = Math.PI * 2;

export const isDone = ({ next, round }: World) => next >= round.signs.length;

export function createWorld(round: FlightRound, sky: SkyPlan, isStill: boolean): World {
  const world: World = {
    sky, round, isStill,
    rng: createRng(round.seed),
    next: round.given,
    wave: 0, age: 0, clouds: [],
    plane: { ...sky.home, vx: 0, vy: 0 },
    aim: { ...sky.home },
    keys: { x: 0, y: 0 },
    chosen: null,
    steeredInto: null,
  };
  launch(world);
  return world;
}

/** How far a wave glides in: until its last cloud can be seen completely. */
const reach = ({ cols, follow, cloud }: SkyPlan) => (cols - 1) * follow + cloud.width * 1.3;

/** Pixels in a second. A new wave comes quickly and then slows down. */
function windOf({ sky, round, age, isStill }: World): number {
  if (isStill) return 0;
  return sky.width / round.crossing + (age < ARRIVAL ? (2 * reach(sky) * (1 - age / ARRIVAL)) / ARRIVAL : 0);
}

/** The next wave, with the sign that is looked for and with others. */
export function launch(world: World): void {
  const { sky, round, rng, isStill } = world;
  const { cloud, rows, cols, follow } = sky;
  world.wave += 1;
  world.age = 0;
  world.chosen = null;
  world.steeredInto = null;
  if (isDone(world)) {
    world.clouds = [];
    return;
  }
  const decoys = rng.sample(round.decoys[world.next - round.given], round.clouds - 1);
  // Every row is used, and the clouds of a row follow each other.
  const places = Array.from({ length: rows.length * cols }, (_, i) => ({ row: i % rows.length, col: Math.floor(i / rows.length) }));
  const seats = [...places.slice(0, round.clouds - (round.clouds % rows.length)), ...rng.sample(places.slice(round.clouds - (round.clouds % rows.length)), round.clouds % rows.length)];
  const before = world.clouds.find(({ isRight }) => isRight)?.level;
  let signs = rng.shuffle([round.signs[world.next], ...decoys]);
  // The right one is not where it has just been, or nobody would have to steer.
  for (let i = 0; i < 4 && rows[seats[signs.indexOf(round.signs[world.next])].row] === before; i++) signs = rng.shuffle(signs);
  const shift = rows.map(() => (isStill ? 0 : rng.next() * (follow - cloud.width) + (cols > 1 ? 0.1 * cloud.width * rng.next() : 0)));
  const start = isStill ? sky.width - cloud.width * 0.65 - (cols - 1) * follow : sky.width + cloud.width * 0.55;
  world.clouds = seats.map(({ row, col }, id) => ({
    id,
    sign: signs[id],
    isRight: signs[id] === round.signs[world.next],
    x: start + col * follow + shift[row],
    y: rows[row],
    level: rows[row],
    phase: rng.next() * TAU,
    isPuffed: false,
  }));
}

/** The plane is inside the cloud, not only at its edge. */
function isInside({ sky }: World, { x, y }: Spot, cloud: Cloud): boolean {
  const [across, down] = [(x - cloud.x) / (sky.cloud.width * 0.4), (y - cloud.y) / (sky.cloud.height * 0.42)];
  return across * across + down * down < 1;
}

/** The cloud below a finger. Small fingers may be a little beside it, and the right one may have drifted on while the finger came down. */
export function cloudAt(world: World, { x, y }: Spot): Cloud | undefined {
  const { clouds, sky } = world;
  const isBelow = (cloud: Cloud, drift = 0) => x > cloud.x - sky.cloud.width * 0.52 && x < cloud.x + sky.cloud.width * 0.52 + drift && Math.abs(y - cloud.y) < sky.cloud.height * 0.56;
  return clouds.find((cloud) => cloud.isRight && isBelow(cloud, windOf(world) * REACTION)) ?? clouds.find((cloud) => isBelow(cloud));
}

/** The clouds have only just changed. */
export const isTooEarly = ({ wave, age }: World) => wave > 1 && age < BLINK;

/** A finger is on the plane itself. */
export const isOnCraft = ({ plane, sky: { craft, nose } }: World, { x, y }: Spot): boolean => {
  const [across, down] = [(x - plane.x) / craft.width + nose.x, (y - plane.y) / craft.height + nose.y];
  return across > 0 && across < 1 && down > 0 && down < 1;
};

export function steerTo(world: World, { x, y }: Spot): void {
  const { width, rows, cloud, home } = world.sky;
  world.chosen = null;
  const [top, bottom] = [rows[0] - cloud.height * 0.5, rows.at(-1)! + cloud.height * 0.5];
  world.aim = { x: Math.min(width - cloud.width * 0.2, Math.max(home.x * 0.55, x)), y: Math.min(bottom, Math.max(top, y)) };
  const into = cloudAt(world, world.aim);
  if (into?.id !== world.steeredInto?.id) world.steeredInto = into ? { id: into.id, since: world.age } : null;
}

export function choose(world: World, id: number): void {
  const cloud = world.clouds.find((one) => one.id === id);
  // Everybody knows already that it is not this one.
  if (cloud?.isPuffed) steerTo(world, cloud);
  else world.chosen = id;
}

/** Holds a key, or lets go of it. */
export function pressKeys(world: World, keys: Spot): void {
  world.keys = keys;
  if (keys.x === 0 && keys.y === 0) steerTo(world, world.plane);
}

function flyOn(world: World, dt: number): void {
  const { sky, plane, keys, clouds, chosen } = world;
  if (keys.x !== 0 || keys.y !== 0) steerTo(world, { x: plane.x + keys.x * sky.cloud.height * 0.7, y: plane.y + keys.y * sky.cloud.height * 0.7 });
  const goal = clouds.find(({ id }) => id === chosen) ?? world.aim;
  const fastest = Math.max(sky.width, sky.height) * 1.15;
  const [dx, dy] = [(goal.x - plane.x) * 6, (goal.y - plane.y) * 6];
  const slower = Math.min(1, fastest / Math.max(1, Math.hypot(dx, dy)));
  const grip = Math.min(1, dt * 11);
  plane.vx += (dx * slower - plane.vx) * grip;
  plane.vy += (dy * slower - plane.vy) * grip;
  plane.x += plane.vx * dt;
  plane.y += plane.vy * dt;
}

/** What the plane flew into. On its way somewhere else it brushes past the wrong ones. */
function touched(world: World): Cloud | undefined {
  const { plane, aim, clouds, chosen, sky } = world;
  if (chosen !== null) return clouds.find((cloud) => cloud.id === chosen && isInside(world, plane, cloud));
  // Nobody can steer around clouds that are only just rushing in.
  const meant = world.steeredInto && world.age - world.steeredInto.since > MEANT ? world.steeredInto.id : null;
  const isClose = world.age > ARRIVAL && Math.hypot(aim.x - plane.x, aim.y - plane.y) < sky.cloud.height * 0.4;
  return clouds.find((cloud) => !cloud.isPuffed && cloud.x < sky.width - sky.cloud.width * 0.3 && (cloud.isRight || (isClose && cloud.id === meant)) && isInside(world, plane, cloud));
}

/** Moves the world on by `dt` seconds and says when something happened. */
export function step(world: World, dt: number): Happening | null {
  if (isDone(world)) return null;
  const { sky, clouds, isStill } = world;
  world.age += dt;
  if (!isStill) {
    const travelled = windOf(world) * dt;
    for (const cloud of clouds) {
      cloud.x -= travelled;
      cloud.y = cloud.level + sky.bob * Math.sin(cloud.phase + world.age * 1.5);
    }
  }
  flyOn(world, dt);
  const cloud = touched(world);
  if (cloud?.isRight) {
    world.next += 1;
    const { plane } = world;
    launch(world);
    // It makes room for the next clouds, which come from the right, and waits in the gap that is nearest.
    const gaps = sky.rows.slice(1).map((row, i) => (row + sky.rows[i]) / 2);
    world.aim = { x: sky.home.x, y: gaps.reduce((a, b) => (Math.abs(b - plane.y) < Math.abs(a - plane.y) ? b : a)) };
    return { type: 'arrived', cloud };
  }
  if (cloud) {
    cloud.isPuffed = true;
    world.chosen = null;
    world.steeredInto = null;
    // A soft push back.
    world.plane.vx = -sky.cloud.width * 2.2;
    world.aim = { x: Math.max(sky.home.x * 0.55, cloud.x - sky.cloud.width * 0.85), y: world.plane.y };
    return { type: 'bumped', cloud };
  }
  if (clouds.some(({ isRight, x }) => isRight && x < sky.cloud.width * -0.55)) {
    launch(world);
    return { type: 'missed' };
  }
  return null;
}
