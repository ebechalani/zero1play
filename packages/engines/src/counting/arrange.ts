// Where the things lie. Nothing here knows about the screen, so everything can be tested.
import { createRng, type Rng } from '@zero1/core';
import { clamp } from '../kit/pictures.ts';
import type { CountingRound } from './logic.ts';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Room {
  width: number;
  height: number;
  /** Of its corners. */
  radius?: number;
}

/** The middle of a thing, in pixels of its room, and how far it is turned, in degrees. */
export interface Spot {
  x: number;
  y: number;
  tilt: number;
}

export interface Arrangement {
  /** Things may be this big, and none touches another. */
  size: number;
  /** In reading order, group by group. */
  spots: Spot[];
  /** Every die lies in a field, so that everybody sees it. One alone needs none, because the table looks like a die. */
  fields: Box[];
}

export type Layout = CountingRound['layout'];

/** One hand full. Groups of this size are seen at a glance. */
export const FIVE = 5;

/* ---------- Groups of five ---------- */

/** Places on a die, in halves of its width, for one to five dots. */
const DIE: readonly (readonly [x: number, y: number])[][] = [
  [[0, 0]],
  [[-1, -1], [1, 1]],
  [[-1, -1], [0, 0], [1, 1]],
  [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
];

/* All measures are in sizes of a thing. */

/** From the middle of a die to its outer dots. */
const DIE_REACH = 0.88;
/** Around the things of a die, when it lies in a field of its own. */
const FIELD_EDGE = 0.13;
/** The room between two groups, and on both sides of all of them together. */
const GAP = { rows: [0.5, 0.12], dice: [0.12, 0.12] } as const;
const AROUND = 0.12;
/** Things that could be bigger than they may be do not lie further apart than this. */
const LOOSEST = 1.2;
/** An arrangement with an empty place in its last row has to be this much bigger to win. */
const TIDINESS = 0.08;

type GroupLayout = Exclude<Layout, 'scattered'>;

/** How many groups should stand next to each other, and how big their things can be. */
function planGroups(count: number, { width, height, radius = 0 }: Room, layout: GroupLayout, isPaper: boolean) {
  const gap = GAP[layout];
  const groups = Math.ceil(count / FIVE);
  const hasFields = layout === 'dice' && (groups > 1 || isPaper);
  // One thing alone on a table does not need the room of five.
  const reach = count === 1 && !hasFields ? 0 : DIE_REACH;
  const die = 2 * reach + 1 + (hasFields ? 2 * FIELD_EDGE : 0);
  const [across, down] = layout === 'rows' ? [Math.min(count, FIVE), 1] : [die, die];
  // When all rows stand in one line, the last one ends with its last thing.
  const spare = layout === 'rows' && groups > 1 ? groups * FIVE - count : 0;
  // Full rows reach into the corners, and those are round.
  const inset = 2 * radius * 0.2;
  let best = { cols: 1, size: 0, score: -1, width: 0, height: 0 };
  for (let cols = 1; cols <= groups; cols++) {
    const rows = Math.ceil(groups / cols);
    const all = { width: cols * (across + gap[0]) - gap[0] - (rows === 1 ? spare : 0), height: rows * (down + gap[1]) - gap[1] };
    const size = Math.max(0, Math.min((width - inset) / (all.width + AROUND), (height - inset) / (all.height + AROUND)));
    const score = size * (1 - (TIDINESS * (cols * rows - groups)) / cols);
    if (score > best.score) best = { cols, size, score, ...all };
  }
  return { ...best, groups, hasFields, across, down, gap };
}

/** How big things in groups of five will be, without looking for their places. */
export const sizeInGroups = (count: number, room: Room, layout: GroupLayout): number => planGroups(count, room, layout, false).size;

/** Groups of five next to and below each other, with a little air between them. */
function inGroups(count: number, room: Room, layout: GroupLayout, max: number, isPaper: boolean): Arrangement {
  const { cols, size, width, height, groups, hasFields, across, down, gap } = planGroups(count, room, layout, isPaper);
  const pitch = Math.min(size, max * LOOSEST);
  /** The upper left corner of a group. */
  const cornerOf = (group: number) => ({
    x: (room.width - width * pitch) / 2 + (group % cols) * (across + gap[0]) * pitch,
    y: (room.height - height * pitch) / 2 + Math.floor(group / cols) * (down + gap[1]) * pitch,
  });
  const spots = Array.from({ length: count }, (_, i): Spot => {
    const [group, place] = [Math.floor(i / FIVE), i % FIVE];
    const corner = cornerOf(group);
    const [x, y] = layout === 'rows' ? [place + 0.5, 0.5] : DIE[Math.min(FIVE, count - group * FIVE) - 1][place].map((at) => across / 2 + at * DIE_REACH);
    return { x: corner.x + x * pitch, y: corner.y + y * pitch, tilt: 0 };
  });
  const fields = Array.from({ length: hasFields ? groups : 0 }, (_, group): Box => ({ ...cornerOf(group), width: across * pitch, height: down * pitch }));
  return { size: Math.min(size, max), spots, fields };
}

/* ---------- Thrown on the table ---------- */

/** How far apart two things are. Pictures are neither quite round nor quite square, and so is this. */
export function apart(a: Spot, b: Spot): number {
  const [x, y] = [(a.x - b.x) ** 2, (a.y - b.y) ** 2];
  return Math.sqrt(Math.sqrt(x * x + y * y));
}

/** How big a thing may be at this place until it touches the edge. In a corner the edge is round. */
function freeAt({ x, y }: Spot, { width, height, radius = 0 }: Room): number {
  const [cx, cy] = [clamp(x, radius, width - radius), clamp(y, radius, height - radius)];
  const corner = cx === x || cy === y ? Infinity : radius - Math.hypot(x - cx, y - cy);
  return 2 * Math.min(x, y, width - x, height - y, corner);
}

/** Moves a thing towards the middle until its edge, this far away from it, no longer touches a round corner. */
function stepOutOfCorner(spot: Spot, { width, height, radius = 0 }: Room, reach: number) {
  const [cx, cy] = [clamp(spot.x, radius, width - radius), clamp(spot.y, radius, height - radius)];
  const away = Math.hypot(spot.x - cx, spot.y - cy);
  const allowed = Math.max(0, radius - reach);
  if (cx === spot.x || cy === spot.y || away <= allowed) return;
  spot.x = cx + ((spot.x - cx) * allowed) / away;
  spot.y = cy + ((spot.y - cy) * allowed) / away;
}

/** Few things get many tries, because luck decides more about them. */
const TRIES = 60;
const ROUNDS_OF_MOVING = 110;
/** How much distance everybody asks for, first and last. Whoever begins greedily ends up in a good place. */
const WISH = { first: 1.05, last: 0.8 };
/** Things are a little smaller than they could be. This is what makes them look thrown and not packed. */
const AIR = 0.88;
const SHAKES = 30;
const STEEPEST_TILT = 8;

/** Everybody starts somewhere and then steps aside until nobody is in the way. */
function settle(count: number, room: Room, rng: Rng): Arrangement {
  const { width, height } = room;
  const ideal = Math.min(Math.sqrt((width * height) / count), width, height);
  const spots = Array.from({ length: count }, (): Spot => ({ x: rng.next() * width, y: rng.next() * height, tilt: (rng.next() * 2 - 1) * STEEPEST_TILT }));
  for (let round = 0; round < ROUNDS_OF_MOVING; round++) {
    const wish = ideal * (WISH.first + ((WISH.last - WISH.first) * round) / (ROUNDS_OF_MOVING - 1));
    const [edgeX, edgeY] = [Math.min(width, wish) / 2, Math.min(height, wish) / 2];
    spots.forEach((a, i) => {
      for (let j = i + 1; j < count; j++) {
        const b = spots[j];
        // Most of them are far away, and this is quicker to see.
        if (Math.abs(a.x - b.x) >= wish || Math.abs(a.y - b.y) >= wish) continue;
        const missing = wish - apart(a, b);
        if (missing <= 0) continue;
        const [dx, dy] = [b.x - a.x || 0.01, b.y - a.y || 0.01];
        const step = (missing * 0.5) / Math.hypot(dx, dy);
        a.x -= dx * step;
        a.y -= dy * step;
        b.x += dx * step;
        b.y += dy * step;
      }
    });
    for (const spot of spots) {
      spot.x = clamp(spot.x, edgeX, width - edgeX);
      spot.y = clamp(spot.y, edgeY, height - edgeY);
      stepOutOfCorner(spot, room, wish / 2);
    }
  }
  const size = Math.min(...spots.flatMap((a, i) => [freeAt(a, room), ...spots.slice(i + 1).map((b) => apart(a, b))]));
  return { size, spots, fields: [] };
}

function scattered(count: number, room: Room, seed: number, max: number): Arrangement {
  const rng = createRng(seed);
  let best = settle(count, room, rng);
  for (let i = 1; i < Math.round(TRIES / count); i++) {
    const other = settle(count, room, rng);
    if (other.size > best.size) best = other;
  }
  const size = Math.min(best.size * AIR, max);
  const spots = inTheMiddle(best.spots, room, size);
  // They use the air between them, until they lie as they happened to fall. One alone stays in the middle.
  for (let shake = 0; count > 1 && shake < SHAKES; shake++) {
    spots.forEach((spot, i) => {
      const next = { ...spot, x: spot.x + (rng.next() - 0.5) * size * 0.4, y: spot.y + (rng.next() - 0.5) * size * 0.4 };
      if (freeAt(next, room) >= size && spots.every((other, j) => j === i || apart(next, other) >= size)) spots[i] = next;
    });
  }
  return { size, spots: inReadingOrder(spots, size), fields: [] };
}

/** Things that do not need the whole table leave the same room on all sides. */
function inTheMiddle(spots: Spot[], room: Room, size: number): Spot[] {
  const shift = (values: number[], length: number) => (length - Math.min(...values) - Math.max(...values)) / 2;
  const [dx, dy] = [shift(spots.map(({ x }) => x), room.width), shift(spots.map(({ y }) => y), room.height)];
  const moved = spots.map((spot) => ({ ...spot, x: spot.x + dx, y: spot.y + dy }));
  return moved.every((spot) => freeAt(spot, room) >= size) ? moved : spots;
}

/** Line by line. What is nearly on the same height belongs to the same line. */
function inReadingOrder(spots: Spot[], size: number): Spot[] {
  const lines: Spot[][] = [];
  for (const spot of [...spots].sort((a, b) => a.y - b.y)) {
    const line = lines.at(-1);
    if (line && spot.y - line[0].y < size * 0.6) line.push(spot);
    else lines.push([spot]);
  }
  return lines.flatMap((line) => line.sort((a, b) => a.x - b.x));
}

/* ---------- Both ---------- */

interface ArrangeOptions {
  count: number;
  room: Room;
  layout: Layout;
  seed: number;
  /** The biggest a thing may be. */
  max: number;
  dir: 'ltr' | 'rtl';
  /** On paper there is no table, so one die alone has a field, too. */
  isPaper?: boolean;
}

/** In less room than this nothing can be arranged. Pixels. */
const NO_ROOM = 12;

/** Finds a place for everything. The same seed gives the same table. */
export function arrange({ count, room, layout, seed, max, dir, isPaper = false }: ArrangeOptions): Arrangement {
  // A window can be tiny for a moment, for example while a phone is turned. Even then everything has a place.
  if (count === 0 || Math.min(room.width, room.height) < NO_ROOM) return { size: 0, spots: Array.from({ length: count }, () => ({ x: room.width / 2, y: room.height / 2, tilt: 0 })), fields: [] };
  const arrangement = layout === 'scattered' ? scattered(count, room, seed, max) : inGroups(count, room, layout, max, isPaper);
  if (dir === 'ltr') return arrangement;
  const { size, spots, fields } = arrangement;
  return { size, spots: spots.map((spot) => ({ ...spot, x: room.width - spot.x })), fields: fields.map((field) => ({ ...field, x: room.width - field.x - field.width })) };
}
