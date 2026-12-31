// Where things lie, in pixels. Nothing here knows about the screen, so everything can be tested.
import { createRng, type Rng } from '@zero1/core';
import type { Look, MoreRound } from './groups.ts';

export interface Spot {
  /** The middle of a thing. */
  x: number;
  y: number;
  /** Degrees. */
  tilt: number;
}
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Arrangement {
  /** Things are this big and never touch each other. */
  size: number;
  spots: Spot[];
  /** Boxes for ten. */
  boxes: Box[];
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Columns and rows that give every one of so many cells the most room. */
function cellsFor(count: number, width: number, height: number, aspect = 1) {
  let best = { cols: 1, rows: count, unit: 0 };
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const unit = Math.min(width / cols, (height / rows) * aspect);
    if (unit > best.unit) best = { cols, rows, unit };
  }
  return best;
}

/** Part of the room that a group uses: small things lie close together. */
const SHARE: Record<Look, number> = { small: 0.72, plain: 0.96, big: 1 };
/** Some cells stay empty, or it would look like a grid. */
const cellsNeeded = (count: number) => (count < 3 ? count : Math.ceil(count * 1.2));

function scatter(rng: Rng, count: number, width: number, height: number, look: Look, wished: number): Arrangement {
  const [w, h] = [width * SHARE[look], height * SHARE[look]];
  const { cols, rows, unit } = cellsFor(cellsNeeded(count), w, h);
  const size = Math.min(wished, unit * 0.9);
  // They keep together, also when there is much more room.
  const [cellW, cellH] = [Math.min(w / cols, size * 1.45), Math.min(h / rows, size * 1.45)];
  const cells = rng.sample(Array.from({ length: cols * rows }, (_, i) => i), count);
  const slip = (room: number) => (rng.next() - 0.5) * (room - size) * 0.9;
  const spots = cells.map((cell) => ({
    x: width / 2 + ((cell % cols) + 0.5 - cols / 2) * cellW + slip(cellW),
    y: height / 2 + (Math.floor(cell / cols) + 0.5 - rows / 2) * cellH + slip(cellH),
    tilt: (rng.next() - 0.5) * 16,
  }));
  return { size, spots, boxes: [] };
}

/** Measured in things: a box for two rows of five, and what is between two boxes. */
const BOX = { width: 5.5, height: 2.45, gap: 0.3 };

function inTens(rng: Rng, count: number, width: number, height: number, blocks: number): Arrangement {
  const { cols, rows } = cellsFor(blocks, width, height, (BOX.width + BOX.gap) / (BOX.height + BOX.gap));
  const size = Math.min(width / (cols * (BOX.width + BOX.gap)), height / (rows * (BOX.height + BOX.gap)));
  const own = Math.ceil(count / 10);
  const ownRows = Math.ceil(own / cols);
  const top = (height - ownRows * size * (BOX.height + BOX.gap)) / 2;
  const spots: Spot[] = [];
  const boxes: Box[] = [];
  for (let block = 0; block < own; block++) {
    const row = Math.floor(block / cols);
    const inRow = Math.min(cols, own - row * cols);
    const x = width / 2 + ((block % cols) - (inRow - 1) / 2) * size * (BOX.width + BOX.gap);
    const y = top + (row + 0.5) * size * (BOX.height + BOX.gap);
    const inside = Math.min(10, count - block * 10);
    if (inside === 10) boxes.push({ x: x - (size * BOX.width) / 2, y: y - (size * BOX.height) / 2, width: size * BOX.width, height: size * BOX.height });
    for (let i = 0; i < inside; i++) spots.push({ x: x + ((i % 5) - 2) * size * 1.04, y: y + (i < 5 ? -0.55 : 0.55) * size, tilt: inside === 10 ? 0 : (rng.next() - 0.5) * 24 });
  }
  return { size: size * 0.92, spots, boxes };
}

/** Both groups of a round, each in a room of this size. */
export function arrangeGroups({ left, right, isInTens, seed }: MoreRound, width: number, height: number): [Arrangement, Arrangement] {
  const rng = createRng(seed);
  const groups = [left, right] as const;
  if (isInTens) {
    const blocks = Math.ceil(Math.max(left.count, right.count) / 10);
    return [inTens(rng, left.count, width, height, blocks), inTens(rng, right.count, width, height, blocks)];
  }
  /** What fits for both, so that things that look alike have the same size. */
  const common = Math.min(...groups.map(({ count }) => cellsFor(cellsNeeded(count), width, height).unit * 0.86), Math.min(width, height) * 0.44);
  const wish: Record<Look, number> = { small: common * 0.66, plain: common, big: Math.min(common * 1.5, Math.min(width, height) * 0.56) };
  return [scatter(rng, left.count, width, height, left.look, wish[left.look]), scatter(rng, right.count, width, height, right.look, wish[right.look])];
}

/** Who holds hands with whom: numbers of the things on both sides. Whoever is nearest to the other group finds a partner, and the lines hardly cross. */
export function pairUp(left: readonly Spot[], right: readonly Spot[]): [number, number][] {
  const count = Math.min(left.length, right.length);
  const nearest = (spots: readonly Spot[], toTheRight: boolean) =>
    spots
      .map((spot, i) => ({ i, ...spot }))
      .sort((a, b) => (toTheRight ? b.x - a.x : a.x - b.x))
      .slice(0, count)
      .sort((a, b) => a.y - b.y);
  const [a, b] = [nearest(left, true), nearest(right, false)];
  return a.map(({ i }, k) => [i, b[k].i]);
}

/** Measured in things: how far pairs stand from each other, and how high a pair is. */
const PAIR = { width: 1.12, height: 2.12 };

/** A crowd in front of the doors: first just anywhere, and then two by two, with the lonely one at the end. */
export function arrangeCrowd(count: number, width: number, height: number, seed: number): { size: number; anywhere: Spot[]; inPairs: Spot[]; pairs: Box[] } {
  const { cols, rows } = cellsFor(Math.ceil(count / 2), width, height, PAIR.width / PAIR.height);
  const cell = Math.min(width / (cols * PAIR.width), height / (rows * PAIR.height), 170);
  const crowd = scatter(createRng(seed), count, width, height, 'plain', cell * 0.92);
  const columns = Math.min(cols, Math.ceil(count / 2));
  const middleOf = (pair: number) => ({
    x: width / 2 + ((pair % cols) - (columns - 1) / 2) * cell * PAIR.width,
    y: height / 2 + (Math.floor(pair / cols) - (rows - 1) / 2) * cell * PAIR.height,
  });
  const inPairs = Array.from({ length: count }, (_, i): Spot => {
    const { x, y } = middleOf(Math.floor(i / 2));
    const isAlone = count % 2 === 1 && i === count - 1;
    return { x, y: isAlone ? y : y + (i % 2 ? 0.5 : -0.5) * cell * 0.98, tilt: 0 };
  });
  const pairs = Array.from({ length: Math.floor(count / 2) }, (_, i): Box => {
    const { x, y } = middleOf(i);
    return { x: x - cell * 0.52, y: y - cell * 1.02, width: cell * 1.04, height: cell * 2.04 };
  });
  return { size: crowd.size, anywhere: crowd.spots, inPairs, pairs };
}

export interface Room {
  /** The doors or trays stand beside what is between them. On an upright phone that comes below. */
  isWide: boolean;
  band: number;
  gap: number;
  /** The room for the sign in the middle, or the crowd between the doors. */
  middle: { width: number; height: number };
  /** Each of the two sides. */
  side: { width: number; height: number };
}

/** Two groups with the sign between them, or below them on an upright phone. */
export function roomForGroups(width: number, height: number): Room {
  const isWide = width > height * 1.05;
  const band = clamp(height * 0.13, 44, 84);
  const gap = clamp(Math.min(width, height) * 0.02, 6, 16);
  const rest = height - band - gap;
  if (isWide) {
    const middle = clamp(Math.min(width * 0.18, rest * 0.42), 72, 190);
    const side = Math.min((width - middle - 2 * gap) / 2, rest * 1.4);
    return { isWide, band, gap, middle: { width: middle, height: middle }, side: { width: side, height: Math.min(rest, side * 1.4) } };
  }
  const middle = clamp(height * 0.19, 72, 150);
  const side = (width - gap) / 2;
  return { isWide, band, gap, middle: { width: middle, height: middle }, side: { width: side, height: Math.min(rest - middle - gap, side * 1.75) } };
}

/** Two numbers, the sign between them, and three signs below to choose from. */
export function roomForSign(width: number, height: number) {
  const band = clamp(height * 0.17, 54, 130);
  const gap = clamp(Math.min(width, height) * 0.025, 6, 18);
  const button = clamp(Math.min(height * 0.25, (width - 4 * gap) / 3.2), 64, 190);
  const rest = height - band - button - 3 * gap;
  const mouth = clamp(Math.min(width * (width > height ? 0.25 : 0.22), rest * 0.92), 64, 320);
  const card = Math.min((width - mouth - 2 * gap) / 2, rest * 1.5, 520);
  return { band, gap, button, mouth, card: { width: card, height: Math.min(rest, card * (width > height ? 1 : 1.45)) } };
}

/** Doors are this much higher than wide. */
export const DOOR_SHAPE = 1.25;
const QUEUE = 24;
const middleOf = (width: number, height: number) => ({ width, height: Math.min(height, width * 0.96) });

export function roomForDoors(width: number, height: number): Room & { chips: number } {
  const isWide = width > height * 1.05;
  const band = clamp(height * 0.11, 40, 70);
  const gap = clamp(Math.min(width, height) * 0.025, 6, 20);
  const chips = clamp(height * (isWide ? 0.1 : 0.12), 32, 64);
  // Below the middle a few dots show how many numbers are still to come.
  const rest = height - band - gap - QUEUE;
  if (isWide) {
    const door = Math.min((rest - chips - gap) / DOOR_SHAPE, width * 0.27);
    return { isWide, band, gap, chips, side: { width: door, height: door * DOOR_SHAPE }, middle: middleOf(Math.min(width - 2 * door - 4 * gap, rest * 1.4), rest) };
  }
  const door = Math.min((rest * 0.58 - chips - gap) / DOOR_SHAPE, (width - 3 * gap) / 2);
  const used = door * DOOR_SHAPE + chips + gap;
  return { isWide, band, gap, chips, side: { width: door, height: door * DOOR_SHAPE }, middle: middleOf(Math.min(width - 12, (rest - used - gap) * 2.4), rest - used - gap) };
}
