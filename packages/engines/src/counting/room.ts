// How a stage is shared between the things to count and the numbers to choose from.
// All numbers are pixels, and x is measured from the left edge in every language.
import { fitGrid, gridHeight, gridWidth, growthOf, type Grid } from '@zero1/engine-sdk/layout/fitGrid.ts';
import { clamp } from '../kit/pictures.ts';
import { arrange, FIVE, sizeInGroups, type Arrangement, type Box, type Layout, type Room } from './arrange.ts';

/* ---------- A tray ---------- */

interface TrayShape {
  /** Thickness of the rim, and of the vinyl below it. */
  rim: number;
  lip: number;
  /** Of the outer corners. */
  radius: number;
  /** Where things may lie, measured from the corner of the tray. */
  inside: Box & Required<Room>;
}

export interface TrayRoom extends Box {
  shape: TrayShape;
}

/** A name stands on the upper rim. In sizes of its letters: how much of it is above the tray, how much hangs into it, and the width that most names need. */
export const NAME = { above: 0.62, below: 1.24, width: 8 };

/** Size of the letters of a name, or 0 when words are not shown. */
export const lettersFor = ({ width, height }: { width: number; height: number }, { showWords, scale }: { showWords: boolean; scale: number }) =>
  showWords ? clamp(Math.min(width, height) * 0.036, 18, 30) * scale : 0;

function trayIn(box: Box, letters = 0): TrayRoom {
  const { width, height } = box;
  const short = Math.min(width, height);
  const rim = clamp(short * 0.035, 7, 18);
  const lip = clamp(short * 0.022, 4, 11);
  const radius = clamp(short * 0.2, 24, 96);
  const edge = rim + clamp(short * 0.012, 2, 8);
  const top = Math.max(edge, letters * NAME.below);
  return {
    ...box,
    shape: { rim, lip, radius, inside: { x: edge, y: top, width: Math.max(0, width - 2 * edge), height: Math.max(0, height - lip - top - edge), radius: Math.max(0, radius - edge) } },
  };
}

/** How big things in a tray will be, without looking for their places. */
const sizeIn = ({ shape: { inside } }: TrayRoom, count: number, max: number, layout: Layout = 'scattered'): number =>
  layout === 'scattered' ? fitGrid({ count: Math.max(1, count), width: inside.width, height: inside.height, max }).width * 0.88 : Math.min(max, sizeInGroups(Math.max(1, count), inside, layout));

/** How content somebody is with a size, from 0 to 1. A comfortable one comes first, then the wishes count. */
function contentment(size: number, comfortable: number, wish: number): number {
  if (size < comfortable) return (0.5 * size) / comfortable;
  return 0.5 + 0.5 * Math.min(1, (size - comfortable) / Math.max(1, wish - comfortable));
}

/** The smaller of two groups counts most: a game is only as playable as its smallest pieces. */
const rate = (one: number, other: number) => Math.min(one, other) + (one + other) * 0.15;

/* ---------- Count, add, take away ---------- */

interface ChoosingWishes {
  width: number;
  height: number;
  /** For whiteboards, from 1 to 1.6. */
  scale: number;
  dir: 'ltr' | 'rtl';
  /** How many things each tray gets: one tray, or two for adding. */
  parts: readonly number[];
  layout: Layout;
  /** How many numbers there are to choose from. */
  choices: number;
  /** Digits of both numbers in the sum, or 0 without a sum. */
  digits: number;
  /** A button beside the sum. */
  hasAgain: boolean;
  /** Size of the letters of the name, or 0. */
  letters: number;
}

/** Below or beside the table: the sum, and the numbers to choose from. */
interface Shelf {
  width: number;
  height: number;
  padding: number;
  /** Between the sum and the numbers. */
  gap: number;
  tiles: Grid;
  /** Size of the letters of the sum, and of the button beside it. */
  em: number;
  again: number;
  /** The sum stands beside the numbers, or above them. */
  isSumBeside: boolean;
}

interface ChoosingRoom {
  trays: TrayRoom[];
  /** The sign between two trays. */
  plus: Box | null;
  shelf: Shelf & Box;
  /** The biggest a thing may be. */
  maxThing: number;
}

/** What a finger needs, and what is comfortable. */
const TILE = { least: 44, comfortable: 68, wish: 116 };
const TILE_STEP = 1.05;
const THING = { comfortable: 58, wish: 190 };
/** In sizes of its letters: the height of a sum, the width of a digit, and the width of everything else in it. */
const SUM = { height: 1.7, digit: 0.62, rest: 4.45 };
/** The button to watch it again. */
const againCap = (em: number) => Math.max(46, em * 1.15);
const AGAIN_LIP = 8;

/** Shares of the table to try for the first of two trays. */
const SHARES = [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7];

/** Two trays next to or above each other, with things as big as possible. */
function shareTable(table: Box, { parts: [first, second], layout, letters }: ChoosingWishes, max: number, gap: number) {
  let best = { score: -1, size: 0, trays: [] as TrayRoom[] };
  for (const direction of ['row', 'column'] as const) {
    for (const share of SHARES) {
      const trays =
        direction === 'row'
          ? [trayIn({ ...table, width: (table.width - gap) * share }, letters), trayIn({ ...table, x: table.x + (table.width - gap) * share + gap, width: (table.width - gap) * (1 - share) }, letters)]
          : [trayIn({ ...table, height: (table.height - gap) * share }, letters), trayIn({ ...table, y: table.y + (table.height - gap) * share + gap, height: (table.height - gap) * (1 - share) })];
      const size = Math.min(sizeIn(trays[0], first, max, layout), sizeIn(trays[1], second, max, layout));
      // Equal trays look calm, and next to each other they read like the sum. Only things that get clearly bigger are worth more.
      const score = size * (1 - Math.abs(share - 0.5) * 0.5) * (direction === 'row' ? 1.2 : 1);
      if (score > best.score + 0.5) best = { score, size, trays };
    }
  }
  return best;
}

/** The vinyl of the shelf is thicker than it looks from above. */
const FLOOR = 6;

/** The room that the sum and tiles of this size need. */
function shelfFor({ width, height, choices, digits, hasAgain, scale }: ChoosingWishes, tile: number, cols: number, isBelow: boolean): Shelf {
  const short = Math.min(width, height);
  const padding = clamp(short * 0.026, 10, 22);
  const gap = clamp(short * 0.02, 8, 18);
  const rows = Math.ceil(choices / cols);
  const tiles: Grid = { cols, rows, width: tile, height: tile, gap };
  const numbers = { width: gridWidth(tiles), height: gridHeight(tiles) };
  const around = 2 * padding;
  if (digits === 0) return { width: numbers.width + around, height: numbers.height + around, padding, gap, tiles, em: 0, again: 0, isSumBeside: false };

  const em = clamp(tile * 0.5, 24, 60 * scale);
  const again = hasAgain ? againCap(em) : 0;
  const sum = { width: em * (digits * SUM.digit + SUM.rest) + (hasAgain ? again + gap : 0), height: Math.max(em * SUM.height, hasAgain ? again + AGAIN_LIP : 0) };
  const inOneLine = sum.width + padding + numbers.width + around;
  const isSumBeside = isBelow && rows === 1 && inOneLine <= width;
  return {
    width: isSumBeside ? inOneLine : Math.max(sum.width, numbers.width) + around,
    height: (isSumBeside ? Math.max(sum.height, numbers.height) : sum.height + gap + numbers.height) + around,
    padding,
    gap: isSumBeside ? padding : gap,
    tiles,
    em,
    again,
    isSumBeside,
  };
}

/** Tries the shelf below the table and beside it, with all sizes and columns of numbers. Null as long as there is no room at all. */
export function planChoosing(wishes: ChoosingWishes): ChoosingRoom | null {
  const { width, height, scale, dir, parts, layout, choices, letters } = wishes;
  const short = Math.min(width, height);
  const growth = growthOf({ width, height }) * scale;
  const [tileWish, thingWish] = [TILE.wish * growth, THING.wish * growth];
  // One lonely thing should not fill the whole table.
  const maxThing = Math.min(thingWish * 1.2, short * 0.46);
  const gap = clamp(short * 0.026, 8, 22);
  const head = letters * NAME.above;
  // The plus lies on the seam of two trays, and never on their things.
  const plus = clamp(short * 0.105, 36, 72);

  let best: ChoosingRoom | null = null;
  let bestScore = -Infinity;
  for (const isBelow of [true, false]) {
    for (let cols = 1; cols <= choices; cols++) {
      const rows = Math.ceil(choices / cols);
      // Rows are full, or nearly. Below the table two of them have to be enough, and beside it three columns.
      if (rows * cols - choices > 1 || (isBelow ? rows > 2 : cols > 3) || (rows > 1 && choices === 3 && cols > 1)) continue;
      for (let step = TILE.least; step <= tileWish; step *= TILE_STEP) {
        const tile = Math.floor(step);
        const tilesAre = contentment(tile, TILE.comfortable, tileWish);
        // However big the things get, this cannot win any more.
        if (rate(1, tilesAre) <= bestScore) continue;
        const shelf = shelfFor(wishes, tile, cols, isBelow);
        if (shelf.width > width || shelf.height > height - FLOOR) continue;
        const table: Box = isBelow
          ? { x: 0, y: head, width, height: height - head - FLOOR - shelf.height - gap }
          : { x: dir === 'rtl' ? shelf.width + gap : 0, y: head, width: width - shelf.width - gap, height: height - head };
        if (table.width < Math.max(80, letters * NAME.width) || table.height < 60) continue;
        const only = parts.length === 1 && trayIn(table, letters);
        const { size, trays } = only ? { size: sizeIn(only, parts[0], maxThing, layout), trays: [only] } : shareTable(table, wishes, maxThing, Math.max(gap, plus / 2));
        // One row of numbers is a number line.
        const score = rate(contentment(size, THING.comfortable, Math.min(thingWish, maxThing * 0.88)), tilesAre) - (isBelow ? (rows - 1) * 0.05 : 0);
        // Numbers below the table come first and win a draw: there they are close to the hands.
        if (score <= bestScore + (isBelow ? 0.001 : 0.02)) continue;
        bestScore = score;
        const x = isBelow ? (width - shelf.width) / 2 : dir === 'rtl' ? 0 : width - shelf.width;
        const y = (height - FLOOR - shelf.height) / (isBelow ? 1 : 2);
        best = { trays, plus: only ? null : plusBetween(trays, plus), shelf: { ...shelf, x, y }, maxThing };
      }
    }
  }
  return best;
}

/** Lies on the seam between two trays. */
function plusBetween([a, b]: Box[], size: number): Box {
  const isRow = a.y === b.y;
  const x = isRow ? (a.x + a.width + b.x) / 2 : a.x + a.width / 2;
  const y = isRow ? a.y + a.height / 2 : (a.y + a.height + b.y) / 2;
  return { x: x - size / 2, y: y - size / 2, width: size, height: size };
}

/** Things on all trays. They have one size, so that groups can be compared. */
interface Table {
  size: number;
  /** For every tray. */
  trays: Arrangement[];
}

interface TableWishes {
  /** How many things lie on every tray. */
  parts: readonly number[];
  /** The one that keeps the things biggest is taken. */
  layouts: readonly Layout[];
  seed: number;
  dir: 'ltr' | 'rtl';
}

/** Finds a place for all things on all trays. */
export function layTable({ trays, maxThing }: Pick<ChoosingRoom, 'trays' | 'maxThing'>, { parts, layouts, seed, dir }: TableWishes): Table {
  const ways = layouts.map((layout): Table => {
    const arrangements = trays.map(({ shape }, i) => arrange({ count: parts[i], room: shape.inside, layout, seed: seed + i, max: maxThing, dir }));
    // An empty tray has no wishes.
    const sizes = arrangements.filter(({ spots }) => spots.length > 0).map(({ size }) => size);
    return { size: sizes.length > 0 ? Math.min(...sizes) : 0, trays: arrangements };
  });
  return ways.reduce((best, way) => (way.size > best.size ? way : best));
}

/* ---------- Collect ---------- */

/** The measures of a basket that is seen from the front and from above. */
export interface BasketShape {
  width: number;
  height: number;
  /** Thickness of the rim, a soft tube. */
  rim: number;
  /** The outer edge of the rim. */
  opening: Box & Required<Room>;
  /** Where things lie in it. */
  inside: Box & Required<Room>;
  /** Height of the sign on the rim, which says how many things are wanted. */
  sign: number;
  /** Diameter of the button on the lower corner. */
  button: number;
}

const BUTTON_LIP = 10;
/** The button hangs a little over the lower edge of the basket. */
export const BUTTON_BELOW = 6;

export function basketShape({ width, height }: Pick<Box, 'width' | 'height'>): BasketShape {
  const short = Math.min(width, height * 1.4);
  const rim = clamp(short * 0.05, 9, 26);
  const ear = clamp(width * 0.03, 7, 26);
  const sign = clamp(short * 0.165, 42, 104);
  const button = clamp(short * 0.19, 56, 104);
  const top = sign * 0.42;
  const wall = button + BUTTON_LIP - BUTTON_BELOW - rim * 0.8;
  const opening = { x: ear, y: top, width: width - 2 * ear, height: Math.max(3 * rim, height - top - wall), radius: clamp(short * 0.17, 24, 90) };
  const air = clamp(short * 0.012, 2, 8);
  const above = Math.max(rim + air, sign * 0.62);
  return {
    width,
    height,
    rim,
    opening,
    inside: {
      x: opening.x + rim + air,
      y: opening.y + above,
      width: Math.max(0, opening.width - 2 * (rim + air)),
      height: Math.max(0, opening.height - above - rim - air),
      radius: Math.max(0, opening.radius - rim - air),
    },
    sign,
    button,
  };
}

interface CollectingWishes {
  width: number;
  height: number;
  scale: number;
  dir: 'ltr' | 'rtl';
  answer: number;
  supply: number;
  /** Size of the letters of the name, or 0. */
  letters: number;
}

interface CollectingRoom {
  basket: Box;
  table: TrayRoom;
  maxThing: number;
}

/** Shares of the stage to try for the basket. */
const BASKET_SHARES = Array.from({ length: 15 }, (_, i) => 0.36 + i * 0.02);

/** Null as long as there is no room at all. */
export function planCollecting({ width, height, scale, dir, answer, supply, letters }: CollectingWishes): CollectingRoom | null {
  const short = Math.min(width, height);
  const gap = clamp(short * 0.03, 10, 24);
  const thingWish = THING.wish * 0.8 * growthOf({ width, height }) * scale;
  const maxThing = Math.min(thingWish, short * 0.3);
  const share = (isRow: boolean, part: number) => {
    const [a, b] = [((isRow ? width : height) - gap) * part, ((isRow ? width : height) - gap) * (1 - part)];
    const [basket, table]: Box[] = isRow
      ? [{ x: dir === 'rtl' ? width - a : 0, y: 0, width: a, height: height - BUTTON_BELOW }, { x: dir === 'rtl' ? 0 : a + gap, y: 0, width: b, height }]
      : [{ x: 0, y: 0, width, height: a }, { x: 0, y: a + gap, width, height: b }];
    const head = letters * NAME.above;
    return { basket, table: trayIn({ ...table, y: table.y + head, height: table.height - head }, letters), maxThing };
  };
  const inBasket = (basket: Box) => arrange({ count: roomFor(answer), room: basketShape(basket).inside, layout: 'rows', seed: 1, max: maxThing, dir }).size;
  let best = { score: -Infinity, isRow: false, part: 0.5 };
  for (const isRow of [false, true]) {
    for (const part of BASKET_SHARES) {
      const { basket, table } = share(isRow, part);
      const [there, here] = [contentment(sizeIn(table, supply, maxThing), THING.comfortable, thingWish), contentment(inBasket(basket), 44, thingWish * 0.8)];
      // Things are taken from the table, and in the basket they only need to be seen.
      const score = rate(there, here * 1.1);
      if (score > best.score + 0.001) best = { score, isRow, part };
    }
  }
  return short < 120 ? null : share(best.isRow, best.part);
}

/** Full rows of five, so that the things in the basket keep their places while it fills up. */
export const roomFor = (count: number) => Math.max(1, Math.ceil(count / FIVE)) * FIVE;
