// Where the pieces of a ring lie: a round one where there is room, and one with long sides on a phone.
import type { Size } from '@zero1/engine-sdk';

export interface Point {
  x: number;
  y: number;
}
export interface RingPlan {
  /** One piece. */
  piece: Size;
  /** The middle of every place. The first one is at the top, and the others follow as on a clock. */
  places: Point[];
  /** The same ring as a fine line, with `FINE` points from one place to the next. */
  line: Point[];
  /** Free room in the middle. */
  inside: Size;
}

/** A piece is a round picture with its name below. */
export const PIECE_SHAPE = 1.12;
export const FINE = 24;
const GAP = 4;
/** From an ellipse to a box with round corners. */
const ROUNDNESS = [2, 2.6, 3.6, 6];
/** Room for the hub in the middle, measured by the height of a piece. */
const HUB = 1.15;
const SAMPLES = 480;

const along = (value: number, power: number) => Math.sign(value) * Math.abs(value) ** (2 / power);

/** Points in the same distance from each other on a ring with these half sides, beginning at the top. */
function pointsOn(count: number, half: Size, power: number): Point[] {
  const samples = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const turn = (i / SAMPLES) * 2 * Math.PI;
    return { x: half.width * along(Math.sin(turn), power), y: -half.height * along(Math.cos(turn), power) };
  });
  const lengths = [0];
  for (let i = 1; i <= SAMPLES; i++) lengths.push(lengths[i - 1] + Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y));
  let at = 1;
  return Array.from({ length: count }, (_, i) => {
    const wanted = (lengths[SAMPLES] * i) / count;
    while (at < SAMPLES && lengths[at] < wanted) at++;
    const share = (wanted - lengths[at - 1]) / (lengths[at] - lengths[at - 1] || 1);
    const [from, to] = [samples[at - 1], samples[at]];
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  });
}

const isFree = (places: Point[], { width, height }: Size) =>
  places.every((one, i) => places.slice(i + 1).every((other) => Math.abs(one.x - other.x) >= width + GAP || Math.abs(one.y - other.y) >= height + GAP));

/** The largest pieces that lie side by side around the hub. */
export function planRing(count: number, { width, height }: Size): RingPlan {
  const most = Math.min(height / (2 + HUB), width / PIECE_SHAPE / (2 + HUB));
  let best = { piece: { width: 24 * PIECE_SHAPE, height: 24 }, power: ROUNDNESS[0] };
  for (const power of ROUNDNESS) {
    // A rounder ring is nicer. A corner has to make the pieces clearly larger.
    for (let high = most; high > best.piece.height * (power === ROUNDNESS[0] ? 1 : 1.05); high -= 2) {
      const piece = { width: high * PIECE_SHAPE, height: high };
      if (!isFree(pointsOn(count, { width: (width - piece.width) / 2, height: (height - high) / 2 }, power), piece)) continue;
      best = { piece, power };
      break;
    }
  }
  const { piece, power } = best;
  const half = { width: (width - piece.width) / 2, height: (height - piece.height) / 2 };
  const line = pointsOn(count * FINE, half, power).map(({ x, y }) => ({ x: x + width / 2, y: y + height / 2 }));
  const places = line.filter((_, i) => i % FINE === 0);
  // Pieces above and below the middle take from its height, those beside it from its width.
  const middle = { x: width / 2, y: height / 2 };
  const free = (along: 'x' | 'y', across: 'x' | 'y', long: number, wide: number) =>
    2 * Math.min(...places.filter((place) => Math.abs(place[across] - middle[across]) < wide).map((place) => Math.abs(place[along] - middle[along]) - long / 2), Infinity);
  const inside = {
    width: Math.min(width, free('x', 'y', piece.width, piece.height * 0.9)) - 3 * GAP,
    height: Math.min(height, free('y', 'x', piece.height, piece.width * 0.9)) - 3 * GAP,
  };
  return { piece, line, places, inside };
}

export interface RingRoom {
  direction: 'row' | 'column';
  ring: Size;
  tray: Size;
  plan: RingPlan;
}
const SPACE = 12;
/** From this unit on, words in the middle can be read well. */
const READABLE = 75;

/** The ring, and a tray below it or beside it. `hubs` are the shapes that the middle may have, when words have to be read there. */
export function planRingRoom(count: number, { width, height }: Size, pieces: number, hubs: readonly Size[] = []): RingRoom {
  if (pieces === 0) return { direction: 'column', ring: { width, height }, tray: { width: 0, height: 0 }, plan: planRing(count, { width, height }) };
  let best: RingRoom | null = null;
  let bestScore = 0;
  for (const direction of ['column', 'row'] as const) {
    for (const share of [0.16, 0.2, 0.24, 0.28, 0.33]) {
      const isRow = direction === 'row';
      const long = isRow ? width : height;
      const tray = isRow ? { width: long * share, height } : { width, height: long * share };
      const ring = isRow ? { width: long * (1 - share) - SPACE, height } : { width, height: long * (1 - share) - SPACE };
      const plan = planRing(count, ring);
      const offered = trayPiece(tray, pieces);
      // Pieces to take are a little larger than those that lie there already.
      const size = Math.min(plan.piece.height, offered * 0.86) + 0.12 * (plan.piece.height + offered);
      // A slim ring has no room for words in its middle.
      const middle = hubs.length ? Math.min(1, Math.max(...hubs.map((hub) => hubUnit(plan, hub, 1.35))) / READABLE) : 1;
      const score = size * middle;
      if (score > bestScore) [best, bestScore] = [{ direction, ring, tray, plan }, score];
    }
  }
  return best!;
}
const TRAY_EDGE = 22;
/** Height of a piece in the tray. */
function trayPiece({ width, height }: Size, count: number): number {
  let best = 0;
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    best = Math.max(best, Math.min((height - TRAY_EDGE) / rows - 6, ((width - TRAY_EDGE) / cols - 6) / PIECE_SHAPE));
  }
  return best;
}

/** The largest size for something with this shape in the middle, but never much larger than the pieces. */
export const hubUnit = ({ inside, piece }: RingPlan, shape: Size, most: number) => Math.min(inside.width / shape.width, inside.height / shape.height, piece.height * most);
