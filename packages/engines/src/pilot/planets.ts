// A ship flies past planets, and all of them pull it. `along` is the way to the station and `across`
// is what the child steers: from left to right in a wide window, upwards in a high one.
import { createRng } from '@zero1/core';
import { clamp } from '../kit/pictures.ts';
import { DT, isHeld, LAUGH, READY, type Flight, type Held } from './flight.ts';

export interface PlanetsRound {
  mode: 'planets';
  seed: number;
  planets: number;
  /** How wide the opening of the station is. */
  station: number;
  fact: number;
}

export const SPACE = { along: 140, across: 90 };
export const CRAFT = 4.5;
const EDGE = 6;
export interface Planet {
  along: number;
  across: number;
  radius: number;
  /** Which of the drawn planets it is. */
  look: number;
}
export interface PlanetsScene {
  round: PlanetsRound;
  planets: Planet[];
  station: { along: number; across: number; radius: number };
  start: { along: number; across: number };
}

const SPEED = 12;
const STEER = 15;
/** Twice as wide means eight times as heavy. */
const HEAVY = 2.1;
const DRAG = 0.55;
export const LOOKS = 5;

export interface Craft extends Flight {
  along: number;
  across: number;
  va: number;
  vb: number;
  /** It has missed the station and is on its way back to the start: 1 at the beginning, 0 at the end. */
  back: number;
  from: { along: number; across: number };
}

export function pullAt(planets: readonly Planet[], along: number, across: number): { a: number; b: number } {
  let [a, b] = [0, 0];
  for (const planet of planets) {
    const [da, db] = [planet.along - along, planet.across - across];
    const far = Math.max(planet.radius, Math.hypot(da, db));
    const pull = (HEAVY * planet.radius ** 3) / far ** 2;
    a += (pull * da) / far;
    b += (pull * db) / far;
  }
  return { a, b };
}

export const newCraft = ({ start }: PlanetsScene): Craft => ({ ...READY, ...start, va: 0, vb: 0, back: 0, from: start });

/** Up and left mean less across, down and right mean more. */
const steerOf = (held: Held) => Number(Boolean(held.down || held.right)) - Number(Boolean(held.up || held.left));
const BACK_SECONDS = 2.2;
/** After every bump the planets let go a little more, and least of all while everybody laughs. So patience always wins. */
const gripOf = ({ bumps, laugh }: Craft) => (laugh > 0 ? 0.3 : 1) * Math.max(0.5, 1 - 0.07 * bumps);
/** From the first bump on, the station helps with a beam of light that draws the ship in from nearby. */
export const BEAM = 32;
const beamOf = ({ station }: PlanetsScene, { along, across, bumps }: Craft) => (along > station.along - BEAM ? (station.across - across) * 0.25 * Math.min(4, bumps) : 0);

export function stepCraft(scene: PlanetsScene, before: Craft, held: Held): Craft {
  if (before.phase === 'arrived' || (before.phase === 'waiting' && !isHeld(held))) return before;
  const { planets, station, start } = scene;
  const time = before.time + DT;
  const laugh = Math.max(0, before.laugh - DT);
  if (before.back > 0) {
    const back = Math.max(0, before.back - DT / BACK_SECONDS);
    if (back === 0) return { ...before, ...start, phase: 'flying', time, va: SPEED / 2, vb: 0, back, laugh };
    const share = (1 - Math.cos(Math.PI * back)) / 2;
    return { ...before, time, back, laugh, along: start.along + (before.from.along - start.along) * share, across: start.across + (before.from.across - start.across) * share };
  }
  const pull = pullAt(planets, before.along, before.across);
  const grip = gripOf(before);
  let va = before.va + (grip * pull.a + 1.3 * (SPEED - before.va)) * DT;
  let vb = before.vb + (grip * pull.b + beamOf(scene, before) + steerOf(held) * STEER - DRAG * before.vb) * DT;
  let along = before.along + va * DT;
  let across = before.across + vb * DT;
  if (along < EDGE) [along, va] = [EDGE, Math.max(0, va)];
  if (across < EDGE || across > SPACE.across - EDGE) [across, vb] = [clamp(across, EDGE, SPACE.across - EDGE), 0];
  const craft: Craft = { ...before, phase: 'flying', time, along, across, va, vb, laugh };

  if (Math.hypot(along - station.along, across - station.across) < station.radius) return { ...craft, phase: 'arrived', along: station.along, across: station.across, va: 0, vb: 0 };
  // The station was missed: once round and again from the start.
  if (along > SPACE.along - EDGE) return { ...craft, along: SPACE.along - EDGE, back: 1, from: { along: SPACE.along - EDGE, across }, bumps: craft.bumps + 1 };
  for (const planet of planets) {
    const [da, db] = [along - planet.along, across - planet.across];
    const far = Math.hypot(da, db) || 1;
    if (far >= planet.radius + CRAFT) continue;
    // Planets are rubber balls here. It hops to the side that lies nearer to the station.
    const out = { a: da / far, b: db / far };
    const side = Math.abs(out.b) > 0.35 ? Math.sign(out.b) : Math.sign(station.across - planet.across) || 1;
    const room = planet.radius + CRAFT + 0.1;
    return {
      ...craft, bumps: craft.bumps + 1, laugh: LAUGH,
      along: clamp(planet.along + out.a * room, EDGE, SPACE.along - EDGE), across: clamp(planet.across + out.b * room, EDGE, SPACE.across - EDGE),
      va: out.a * 14, vb: out.b * 14 + side * 12,
    };
  }
  return craft;
}

/* ---------- The good pilot ---------- */

/** On which side of every planet the way leads: -1 is less across. */
export type Route = readonly number[];
const CLEAR = 9;

export function routePilot(scene: PlanetsScene, craft: Craft, route: Route): Held {
  const next = scene.planets.findIndex(({ along, radius }) => craft.along < along + radius * 0.5);
  const planet = scene.planets[next];
  const goal = planet ? clamp(planet.across + route[next] * (planet.radius + CLEAR), EDGE + 1, SPACE.across - EDGE - 1) : scene.station.across;
  const wanted = 2.2 * (goal - craft.across) - 2.4 * craft.vb - gripOf(craft) * pullAt(scene.planets, craft.along, craft.across).b;
  return Math.abs(wanted) < STEER / 2 ? {} : wanted < 0 ? { up: true } : { down: true };
}

const LONGEST = 25;
/** Flies on from `craft` and counts the steps until it is there. Null: it bumps, misses or never arrives. */
export function flyOn(scene: PlanetsScene, craft: Craft, pilot: (craft: Craft) => Held): number | null {
  let now: Craft = { ...craft, phase: 'flying', back: 0 };
  for (let steps = 0; steps < LONGEST / DT; steps++) {
    now = stepCraft(scene, now, pilot(now));
    if (now.phase === 'arrived') return steps;
    if (now.bumps > craft.bumps) return null;
  }
  return null;
}

/** The quickest way around the planets, or null. */
export function planRoute(scene: PlanetsScene, craft: Craft): Route | null {
  let best: { route: Route; steps: number } | null = null;
  for (let choice = 0; choice < 2 ** scene.planets.length; choice++) {
    const route = scene.planets.map((_, i) => ((choice >> i) & 1 ? 1 : -1));
    const steps = flyOn(scene, craft, (now) => routePilot(scene, now, route));
    if (steps !== null && (!best || steps < best.steps)) best = { route, steps };
  }
  return best?.route ?? null;
}

/* ---------- Scenes ---------- */

/** Room for the ship between a planet and the edge. */
const PASSAGE = 19;

/** A scene has a way for a careful pilot, and nobody arrives without steering. */
export function planetsScene(round: PlanetsRound): PlanetsScene {
  const rng = createRng(round.seed);
  const between = (min: number, max: number) => min + rng.next() * (max - min);
  // Where no way can be found for a long time, there is a planet less.
  for (let tries = 0; ; tries++) {
    const count = Math.max(0, round.planets - Math.floor(tries / 60));
    const start = { along: 9, across: between(28, 62) };
    const station = { along: SPACE.along - 1.5 * round.station, across: between(20, 70), radius: round.station };
    const looks = rng.shuffle(Array.from({ length: LOOKS }, (_, i) => i));
    const [from, to] = [34, station.along - 1.5 * round.station - 18];
    const planets = Array.from({ length: count }, (_, i): Planet => {
      const share = count === 1 ? 0.5 : i / (count - 1);
      const line = start.across + (station.across - start.across) * (0.2 + 0.6 * share);
      const radius = count > 2 ? between(6.5, 12) : between(8, 14);
      // There is always a way on both sides.
      const edge = radius + PASSAGE;
      return { along: from + (to - from) * share + between(-4, 4), across: clamp(line + between(-24, 24), edge, SPACE.across - edge), radius, look: looks[i % LOOKS] };
    });
    const isTight = planets.some((one, i) => planets.some((other, k) => k > i && Math.hypot(one.along - other.along, one.across - other.across) < one.radius + other.radius + 16));
    if (isTight) continue;
    const scene = { round, planets, station, start };
    const craft = newCraft(scene);
    if (count === 0 || (flyOn(scene, craft, () => ({})) === null && planRoute(scene, craft))) return scene;
  }
}

/** Where the ship will go when nobody steers: a point after every `every` seconds. */
export function lookAhead(scene: PlanetsScene, craft: Craft, count: number, every: number): { along: number; across: number }[] {
  const points = [];
  let now: Craft = { ...craft, phase: 'flying', va: craft.phase === 'waiting' ? SPEED : craft.va };
  for (let i = 0; i < count; i++) {
    for (let t = 0; t < every; t += DT) {
      const next = stepCraft(scene, now, {});
      if (next.bumps > now.bumps || next.phase === 'arrived' || next.back > 0) return points;
      now = next;
    }
    points.push({ along: now.along, across: now.across });
  }
  return points;
}
