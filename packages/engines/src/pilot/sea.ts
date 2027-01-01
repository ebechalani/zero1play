// The places a submarine visits: the ground, a rock with a cave, what lies on the way, the harbour gate.
import { createRng, type Rng } from '@zero1/core';
import { clamp } from '../kit/pictures.ts';
import { heightAt, smooth, type Point } from './flight.ts';

export const STEERING = ['tanks', 'propeller', 'rudder'] as const;
export type Steering = (typeof STEERING)[number];

export interface DiveRound {
  mode: 'submarine';
  seed: number;
  /** What the child works: the tanks, the propeller as well, or everything. */
  steering: Steering;
  /** Shells to collect, or seaweed that holds a sleepy whale. */
  quest: 'shells' | 'whale';
  things: number;
  cave: boolean;
  fact: number;
}

/** The water from its surface to the lowest ground. */
export const SEA = { top: 8, deep: 80 };
export const SUB = { half: 9.5, radius: 4.8 };
/** Around the whale there are three of them. */
const WEEDS = 3;

export interface SeaScene {
  round: DiveRound;
  length: number;
  ground: Point[];
  /** The lower side of a rock that reaches out of the water, or null. */
  rock: Point[] | null;
  things: Point[];
  /** Where the sleepy whale lies. */
  whale: Point | null;
  /** The middle of the round door. */
  gate: Point;
  start: Point;
}

/** The highest and lowest places where the submarine has room, at `x`. */
export function roomAt({ ground, rock }: SeaScene, x: number): { top: number; bottom: number } {
  const reach = [-9, -5, 0, 5, 9].map((side) => x + side);
  const bottom = Math.min(...reach.map((at) => heightAt(ground, at))) - SUB.radius;
  const under = rock ? Math.max(...reach.map((at) => (at > rock[0].x && at < rock[rock.length - 1].x ? heightAt(rock, at) : -99))) + SUB.radius : 0;
  return { top: Math.max(SEA.top + 2, under), bottom };
}

const LENGTHS: Record<Steering, number> = { tanks: 150, propeller: 205, rudder: 260 };

export function seaScene(round: DiveRound): SeaScene {
  const rng = createRng(round.seed);
  const between = (min: number, max: number) => min + rng.next() * (max - min);
  const isCalm = round.steering === 'tanks';
  // After the cave there has to be room to rise or to sink to the gate.
  const length = LENGTHS[round.steering] + (round.cave ? (isCalm ? 90 : 60) : 0);
  const gate = { x: length - 14, y: between(26, 56) };
  const start = { x: 16, y: between(24, 36) };
  const caveAt = round.cave ? length * between(0.42, 0.5) : null;
  const whaleAt = round.quest === 'whale' ? (caveAt ? 70 : isCalm ? 75 : length * between(0.42, 0.55)) : null;

  const ground: Point[] = [];
  for (let x = 0; x <= length; x += 13) {
    const isLevel = x < 24 || x > length - 32 || (whaleAt !== null && Math.abs(x - whaleAt) < 34);
    ground.push({ x, y: isLevel ? 74 : 74 - between(0, isCalm ? 7 : 22) });
  }
  let rock: Point[] | null = null;
  if (caveAt !== null) {
    // The cave goes up and down between the ground and the rock, never narrower than the submarine needs.
    const middle = [0, 1, 2, 3, 4].map((i) => ({ x: caveAt + 14 + i * 14, y: between(44, 58) }));
    for (const point of ground) if (point.x > caveAt - 8 && point.x < caveAt + 92) point.y = Math.max(point.y, heightAt(middle, point.x) + 14);
    for (const point of ground) if (point.x > caveAt + 6 && point.x < caveAt + 78) point.y = Math.min(74, heightAt(middle, point.x) + 15);
    rock = [{ x: caveAt, y: SEA.top }, ...middle.map(({ x, y }) => ({ x, y: y - 14 })), { x: caveAt + 84, y: SEA.top }];
  }
  const scene: SeaScene = { round, length, ground: smooth(ground, 3), rock: rock && smooth(rock, 3), things: [], whale: whaleAt === null ? null : { x: whaleAt, y: 74 }, gate, start };
  return { ...scene, things: whaleAt === null ? shells(scene, rng) : weeds(whaleAt) };
}

/** Seaweed at the tail, on the back and at the mouth. */
const weeds = (x: number): Point[] => [{ x: x - 17, y: 60 }, { x: x - 1, y: 52 }, { x: x + 17, y: 62 }].slice(0, WEEDS);

/** Shells lie on the ground, and some are carried by bubbles. */
function shells(scene: SeaScene, rng: Rng): Point[] {
  const { things } = scene.round;
  const [from, to] = [36, scene.length - 40];
  let isLow = rng.next() < 0.5;
  return Array.from({ length: things }, (_, i) => {
    const x = from + ((to - from) * (i + 0.5 + (rng.next() - 0.5) * 0.4)) / things;
    const { top, bottom } = roomAt(scene, x);
    isLow = !isLow;
    const free = bottom - top;
    const y = isLow || free < 14 ? bottom - rng.next() * 2 : clamp(top + 4 + rng.next() * free * 0.45, top, bottom);
    return { x, y };
  });
}
