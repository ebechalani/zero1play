// Where everything lies on the board. The unit is the distance between two pits; y grows downwards.
// Places are counted from the view of the child: 0 is its own pit on the left, and they go on
// counter-clockwise, as the seeds do.
import type { Size } from '@zero1/engine-sdk';
import { arrangeTable } from '../kit/match/layout.ts';
import type { Place } from '../kit/match/places.ts';

export interface Tray extends Place {
  width: number;
  height: number;
}
export interface Layout {
  width: number;
  height: number;
  /** Half the height of a pit. Its half width is always the same. */
  ry: number;
  pits: Place[];
  /** The number of each pit: beside it, or at its upper edge, where a finger does not hide it. */
  signs: Place[];
  /** How high the numbers are. */
  sign: number;
  /** Of the child, and of the other side. `x` and `y` are the upper left corner. */
  trays: readonly [Tray, Tray];
}

export const FRAME = 0.24;
export const RX = 0.445;
/** Between the two rows. */
const MIDDLE = 0.08;
/** Room for the numbers, more where the stage is high, or only a little air. */
const SIGNS = [0.36, 0.52];
const AIR = 0.12;
const TRAY = 0.7;
const GAP = 0.06;
export const SEED = 0.365;

export interface Shape {
  cols: number;
  /** Every pit has its number. */
  numbers: boolean;
  /** At which end of the board the child sits: its tray stands beside its name. */
  isLeft: boolean;
}

/** `beside`: the trays stand at both ends of the board. Otherwise they lie above and below the pits. */
export function layBoard({ cols, numbers, isLeft }: Shape, ry: number, beside: boolean, size = SIGNS[0]!): Layout {
  const sign = numbers ? size : AIR;
  const left = FRAME + (beside ? TRAY + 0.1 : 0);
  const top = FRAME + (beside ? 0 : TRAY + GAP) + sign;
  const rows = [top + ry * 3 + MIDDLE, top + ry] as const;
  const width = 2 * left + cols;
  const height = 2 * top + 4 * ry + MIDDLE;
  const across = (place: number) => left + 0.5 + (place < cols ? place : 2 * cols - 1 - place);
  const all = Array.from({ length: 2 * cols }, (_, place) => place);
  const inner = { width: width - 2 * FRAME, height: height - 2 * FRAME };
  const ends: [Tray, Tray] = [{ x: FRAME, y: FRAME, width: TRAY, height: inner.height }, { x: width - FRAME - TRAY, y: FRAME, width: TRAY, height: inner.height }];
  return {
    width,
    height,
    ry,
    sign: size - 0.04,
    pits: all.map((place) => ({ x: across(place), y: place < cols ? rows[0] : rows[1] })),
    signs: all.map((place) => {
      const y = rows[place < cols ? 0 : 1];
      return { x: across(place), y: !numbers ? y - ry : place < cols ? y + ry + size * 0.52 : y - ry - size * 0.52 };
    }),
    trays: beside
      ? isLeft ? ends : [ends[1], ends[0]]
      : [{ x: FRAME, y: height - FRAME - TRAY, width: inner.width, height: TRAY }, { x: FRAME, y: FRAME, width: inner.width, height: TRAY }],
  };
}

const HEIGHTS = [0.445, 0.5, 0.56, 0.62, 0.7, 0.8, 0.9];
/** The arrangement with the biggest pits for this stage. Where there is room above, they become deeper bowls. */
export function chooseLayout(shape: Shape, stage: Size): Layout {
  let [best, most] = [layBoard(shape, HEIGHTS[0]!, false), 0];
  for (const beside of [false, true]) {
    for (const ry of HEIGHTS) {
      for (const sign of shape.numbers ? SIGNS : [SIGNS[0]!]) {
        const layout = layBoard(shape, ry, beside, sign);
        const unit = arrangeTable(stage, layout.width / layout.height).board.width / layout.width;
        const worth = unit * ry ** 0.2 * sign ** 0.1;
        if (worth > most) [best, most] = [layout, worth];
      }
    }
  }
  return best;
}

/** A number between 0 and 1 that is always the same for the same thing. */
export function chance(...parts: number[]): number {
  let mixed = 0x2f6b1d;
  for (const part of parts) mixed = Math.imul(mixed ^ (part + 0x9e37), 0x5bd1e995) ^ (mixed >>> 13);
  return ((mixed ^ (mixed >>> 15)) >>> 0) / 2 ** 32;
}

export interface Lying extends Place {
  /** Degrees. */
  turn: number;
}
const GOLDEN = 2.39996;
/** How far from the middle a few seeds lie, by their number. */
const RINGS = [0, 0, 0.17, 0.195, 0.22, 0.235];

/** Few seeds lie side by side, so they can be counted at a glance. More of them become a heap. */
export function inPit(layout: Layout, place: number, index: number, count: number, seed: number): Lying {
  const start = chance(place, 3) * 7;
  let [radius, angle] = [0, 0];
  if (count <= 5) [radius, angle] = [RINGS[count]!, start + (index / count) * 2 * Math.PI];
  else if (index < 7) {
    const around = Math.min(count, 7) - 1;
    [radius, angle] = index === 0 ? [0, 0] : [0.255, start + ((index - 1) / around) * 2 * Math.PI];
  } else [radius, angle] = [0.06 * Math.sqrt(index - 6), start + index * GOLDEN];
  const { x, y } = layout.pits[place]!;
  const wobble = (salt: number) => (chance(seed, place, salt) - 0.5) * 0.035;
  // A heap grows upwards, towards whoever looks at it from above and a little from the front.
  const lift = index < 7 ? 0 : 0.03 + index * 0.003;
  return { x: x + Math.cos(angle) * radius + wobble(1), y: y + Math.sin(angle) * radius * (layout.ry / RX) + wobble(2) - lift, turn: chance(seed, place, 4) * 360 };
}

/** The first bit of a tray belongs to its number, the last one to the star. */
const HEAD = 0.72;
const TAIL = 0.24;
/**
 * Two rows that grow from one end to the other. `need` seeds fill the tray up to its star: that is more
 * than half of all, and the match is won. So everybody sees who has more, and how much is missing.
 */
export function inTray(tray: Tray, index: number, need: number, seed: number): Lying {
  const isLying = tray.width > tray.height;
  const long = (isLying ? tray.width : tray.height) - HEAD - TAIL;
  const pairs = Math.ceil(need / 2);
  const slot = index % (2 * pairs);
  const along = HEAD + ((Math.floor(slot / 2) + 0.5) / pairs) * long + (chance(seed, 7) - 0.5) * 0.04;
  const aside = TRAY / 2 + (slot % 2 === 0 ? -1 : 1) * 0.128 + (chance(seed, 8) - 0.5) * 0.03 - (index >= 2 * pairs ? 0.05 : 0);
  const turn = chance(seed, 9) * 360;
  return isLying ? { x: tray.x + along, y: tray.y + aside + 0.025, turn } : { x: tray.x + aside, y: tray.y + tray.height - along, turn };
}
export const trayEnds = (tray: Tray): { sign: Place; star: Place } => {
  const isLying = tray.width > tray.height;
  const at = (along: number) => (isLying ? { x: tray.x + along, y: tray.y + TRAY / 2 } : { x: tray.x + TRAY / 2, y: tray.y + tray.height - along });
  return { sign: at(0.36), star: at((isLying ? tray.width : tray.height) - 0.2) };
};

/** How far the hand is away from the pit it sows in, so that it hides little of it. */
const REACH = 0.62;
/** `up`: the hand of the child comes from below, that of the other side from above. */
export const handAt = (layout: Layout, place: number, up: boolean): Place => ({ x: layout.pits[place]!.x, y: layout.pits[place]!.y + (up ? REACH : -REACH) });
/** Before the first move it beckons from the side. */
export const beckoning = (layout: Layout, place: number, up: boolean): Place => ({ x: layout.pits[place]!.x + 0.24, y: layout.pits[place]!.y + (up ? layout.ry + 0.05 : -layout.ry - 0.05) });
export function inHand(hand: Place, index: number, seed: number): Lying {
  const radius = Math.min(0.26, 0.085 * Math.sqrt(index));
  return { x: hand.x + Math.cos(index * GOLDEN) * radius, y: hand.y + Math.sin(index * GOLDEN) * radius, turn: chance(seed, 5) * 360 };
}
