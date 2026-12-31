// Where everything stands, on every stage: friends in one row or more, the platter and the jar below or
// beside them, and the numbers to choose from. The arrangement in which the smallest things are as big as possible wins.
import { fitGrid, type Size } from '@zero1/engine-sdk';
import { createRng } from '@zero1/core';

export interface Box extends Size {
  x: number;
  y: number;
}
export interface Spot {
  x: number;
  y: number;
  tilt: number;
}
/** Things of the same size, by their middle. */
export interface Pile {
  size: number;
  spots: Spot[];
}

export interface TableWish extends Size {
  scale: number;
  friends: number;
  /** The most things that a plate needs room for. */
  onPlate: number;
  things: number;
  hasJar: boolean;
  /** The button "one for each". */
  hasButton: boolean;
  /** How many numbers there are to choose from. 0 where things are dealt out by hand. */
  choices: number;
  hasSum: boolean;
}

export interface TablePlan {
  seats: Box[];
  /** One table for each row of friends. */
  tables: Box[];
  /** Everything about a seat is measured from its upper left corner. */
  seat: { friend: number; plate: Box; edge: number };
  platter: Box;
  jar: Box | null;
  button: Box | null;
  sum: Box | null;
  answers: Box | null;
}

/** The inner part of a plate or of the platter, on which things lie. */
export const insideOf = ({ width, height }: Size, part: 'plate' | 'platter'): Box => {
  const [x, y] = part === 'plate' ? [width * 0.09, height * 0.12] : [Math.min(width, height) * 0.09, Math.min(width, height) * 0.09];
  return { x, y, width: width - 2 * x, height: height - 2 * y - (part === 'plate' ? height * 0.06 : 0) };
};

/** The side of a thing, and how many lie in a row. */
export function fitThings(count: number, room: Size, max: number): { size: number; cols: number } {
  const { width, cols } = fitGrid({ count: Math.max(1, count), width: room.width, height: room.height, max });
  return { size: width, cols: Math.max(1, cols) };
}

/** Rows of things around the middle of a box. Every row stands in the middle, so equal numbers look the same on every plate. */
export function inRows(count: number, box: Box, { size, cols }: { size: number; cols: number }): Spot[] {
  const rows = Math.ceil(count / cols);
  // A few things move closer together. Many need the room.
  const [stepX, stepY] = [Math.min(box.width / cols, size * 1.12), Math.min(box.height / rows, size * 1.08)];
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, count - row * cols);
    return { x: box.x + box.width / 2 + ((i % cols) - (inRow - 1) / 2) * stepX, y: box.y + box.height / 2 + (row - (rows - 1) / 2) * stepY, tilt: 0 };
  });
}

/** Things on the platter: a little untidy, and the same every time. */
export function heap(count: number, box: Box, max: number, seed: number): Pile {
  const { size, cols } = fitThings(count, box, max * 1.1);
  const rng = createRng(seed);
  const loose = (step: number) => (rng.next() - 0.5) * Math.max(0, step);
  const rows = Math.ceil(count / cols);
  const [stepX, stepY] = [Math.min(box.width / cols, size * 1.3), Math.min(box.height / rows, size * 1.3)];
  const spots = inRows(count, box, { size, cols }).map((_, i): Spot => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, count - row * cols);
    return {
      x: box.x + box.width / 2 + ((i % cols) - (inRow - 1) / 2) * stepX + loose(stepX - size * 0.9),
      y: box.y + box.height / 2 + (row - (rows - 1) / 2) * stepY + loose(stepY - size * 0.9),
      tilt: (rng.next() - 0.5) * 24,
    };
  });
  return { size: size * 0.92, spots };
}

/** The same things again, but one for each friend in every group: so many groups, so many for each. */
export function inGroups(count: number, friends: number, box: Box, max: number): Pile & { groups: Box[] } {
  const groups = Math.ceil(count / friends);
  let best = { size: 0, cols: 1, perRow: friends };
  for (const perRow of new Set([friends, Math.ceil(friends / 2)])) {
    const lines = Math.ceil(friends / perRow);
    for (let cols = 1; cols <= groups; cols++) {
      const size = Math.min(box.width / cols / (perRow + 0.7), box.height / Math.ceil(groups / cols) / (lines + 0.45), max);
      if (size > best.size * 1.02) best = { size, cols, perRow };
    }
  }
  const { size, cols, perRow } = best;
  const own = { width: size * (perRow + 0.4), height: size * (Math.ceil(friends / perRow) + 0.2) };
  const middles = inRows(groups, box, { size: 1, cols }).map((_, i) => {
    const rows = Math.ceil(groups / cols);
    const [stepX, stepY] = [own.width + size * 0.28, own.height + size * 0.24];
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, groups - row * cols);
    return { x: box.x + box.width / 2 + ((i % cols) - (inRow - 1) / 2) * stepX, y: box.y + box.height / 2 + (row - (rows - 1) / 2) * stepY };
  });
  return {
    size: size * 0.94,
    groups: middles.map(({ x, y }) => ({ x: x - own.width / 2, y: y - own.height / 2, ...own })),
    spots: Array.from({ length: count }, (_, i) => {
      const { x, y } = middles[Math.floor(i / friends)];
      const [col, line] = [(i % friends) % perRow, Math.floor((i % friends) / perRow)];
      return { x: x + (col - (perRow - 1) / 2) * size, y: y + (line - (Math.ceil(friends / perRow) - 1) / 2) * size, tilt: 0 };
    }),
  };
}

const steps = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);
const SHARES = steps(0.34, 0.76, 0.03);
const PLATES = steps(0.34, 0.58, 0.04);

/** The things of a stage that have to be big: a friend, a thing on a plate, one on the platter, a number to press, and the jar. */
interface Sizes {
  friend: number;
  onPlate: number;
  onPlatter: number;
  number: number;
  jar: number;
  /** The letters of the sum. */
  sum: number;
}
/** What would be ideal on a tablet, in pixels. Bigger than that is only nice. */
const WISHED: Sizes = { friend: 150, onPlate: 50, onPlatter: 46, number: 132, jar: 100, sum: 42 };

/** Things in front of the friends look better than things beside them, and a full table better than one with a gap. So much smaller may everything be for that. */
const BESIDE = 0.12;
const UNEVEN = 0.05;

/** First the smallest has to be comfortable, then all of them may grow. */
function contentment(sizes: Partial<Sizes>, growth: number): number {
  const shares = Object.entries(sizes).map(([name, size]) => size / (WISHED[name as keyof Sizes] * growth));
  return Math.min(1, ...shares) + shares.reduce((sum, share) => sum + Math.min(1.3, share), 0) / shares.length / 4;
}

function planSeats(box: Box, rows: number, { friends, onPlate }: TableWish, gap: number) {
  const cols = Math.ceil(friends / rows);
  const room = (box.height - gap * (rows - 1)) / rows;
  const width = Math.min((box.width - gap * (cols + 1)) / cols, room * 1.15);
  return PLATES.map((share) => {
    const edge = Math.max(5, room * 0.07);
    // A plate may be long, but never higher than it is wide.
    const plateHeight = Math.min(room * share, width * 0.9);
    const plateWidth = Math.min(width, plateHeight * 2.5);
    // The chin disappears behind the table, so a friend is a little higher than the room above it.
    const friend = Math.min(width * 0.92, (room - plateHeight - edge) * CHIN);
    const height = friend / CHIN + plateHeight + edge;
    const plate = { x: (width - plateWidth) / 2, y: height - edge - plateHeight, width: plateWidth, height: plateHeight };
    return { cols, width, height, seat: { friend, plate, edge }, onPlate: fitThings(onPlate, insideOf(plate, 'plate'), Infinity).size };
  });
}
const CHIN = 1.18;

/** The platter, with the jar and the button beside it or below it. */
function planSupply(box: Box, { hasJar, hasButton }: TableWish, gap: number): Pick<TablePlan, 'platter' | 'jar' | 'button'>[] {
  const guests = Number(hasJar) + Number(hasButton);
  if (guests === 0) return [{ platter: box, jar: null, button: null }];
  return steps(0.1, 0.4, 0.05).flatMap((share) => {
    const beside = Math.min(box.width * share, box.height / 0.9);
    const below = Math.min(box.height * share, 150);
    const inRow = { ...box, width: box.width - guests * (beside + gap) };
    const spot = (i: number): Box => ({ x: box.x + inRow.width + gap + i * (beside + gap), y: box.y, width: beside, height: box.height });
    const under = (i: number): Box => ({ x: box.x + (i * (box.width + gap)) / guests, y: box.y + box.height - below, width: (box.width - gap * (guests - 1)) / guests, height: below });
    const stacked = { ...box, width: box.width - beside - gap };
    const half = (i: number): Box => ({ x: box.x + stacked.width + gap, y: box.y + (i * (box.height + gap)) / 2, width: beside, height: (box.height - gap) / 2 });
    const give = (at: (i: number) => Box) => ({ jar: hasJar ? at(0) : null, button: hasButton ? at(guests - 1) : null });
    return [
      { platter: inRow, ...give(spot) },
      { platter: { ...box, height: box.height - below - gap }, ...give(under) },
      ...(guests === 2 ? [{ platter: stacked, ...give(half) }] : []),
    ];
  });
}

/** How big the sum can be written: about six letters, and two more with the jar. */
export const sumLetter = ({ width, height }: Size, hasJar: boolean) => Math.min(height * 0.66, width / (hasJar ? 8.4 : 6.2));

/** The sum and the numbers below it. */
function planAnswers(box: Box, { choices, hasSum }: TableWish, gap: number) {
  const least = hasSum ? Math.max(34, Math.min(box.height * 0.36, 84)) : 0;
  const answers = { ...box, y: box.y + (hasSum ? least + gap * 0.6 : 0), height: box.height - (hasSum ? least + gap * 0.6 : 0) };
  return { sum: hasSum ? { ...box, height: least } : null, answers, number: fitGrid({ count: choices, width: answers.width, height: answers.height, gap: 10 }).width };
}

/** Two boxes one above the other, or side by side. */
function split(box: Box, share: number, way: 'down' | 'across', gap: number): [Box, Box] {
  if (way === 'down') {
    const height = (box.height - gap) * share;
    return [{ ...box, height }, { ...box, y: box.y + height + gap, height: box.height - gap - height }];
  }
  const width = (box.width - gap) * share;
  return [{ ...box, width }, { ...box, x: box.x + width + gap, width: box.width - gap - width }];
}

/** The number of the things hangs over the lower edge of the platter. */
const numberBelow = (box: Box): Box => ({ ...box, height: box.height - 21 });

export function planTable(wish: TableWish): TablePlan {
  const { width, height, scale, friends, things, choices, hasJar } = wish;
  const gap = Math.max(6, Math.min(width, height) * 0.02);
  const growth = Math.max(1, Math.min(width, height) / 560) * scale;
  const stage: Box = { x: 0, y: 0, width, height };
  let best: TablePlan | null = null;
  let bestScore = -Infinity;
  for (const way of ['down', 'across'] as const) {
    for (const share of SHARES) {
      const [upper, lower] = split(stage, share, way, gap);
      const controls = choices === 0 ? [{ supply: lower, asked: null }] : (['down', 'across'] as const).flatMap((inner) => [0.4, 0.5, 0.6].map((part) => {
        const [supply, rest] = split(lower, part, inner, gap);
        return { supply, asked: planAnswers(rest, wish, gap) };
      }));
      // The best of the lower half does not depend on the friends, so it is looked for only once.
      let low: { score: number; plan: Pick<TablePlan, 'platter' | 'jar' | 'button' | 'sum' | 'answers'>; sizes: Partial<Sizes> } | null = null;
      for (const { supply, asked } of controls) {
        for (const plan of planSupply(numberBelow(supply), wish, gap)) {
          if (plan.platter.width < 40 || plan.platter.height < 30) continue;
          const sizes: Partial<Sizes> = {
            onPlatter: fitThings(things, insideOf(plan.platter, 'platter'), Infinity).size * (choices > 0 ? 1.35 : 1),
            ...(asked && { number: asked.number }),
            ...(asked?.sum && { sum: sumLetter(asked.sum, hasJar) }),
            ...((hasJar || plan.button) && { jar: Math.min(...[plan.jar, plan.button].flatMap((one) => (one ? [one.width, one.height] : []))) }),
          };
          const score = contentment(sizes, growth);
          if (!low || score > low.score) low = { score, sizes, plan: { ...plan, sum: asked?.sum ?? null, answers: asked?.answers ?? null } };
        }
      }
      if (!low) continue;
      for (let rows = 1; rows <= Math.min(3, friends); rows++) {
        for (const { cols, width: w, height: h, seat, onPlate } of planSeats(upper, rows, wish, gap)) {
          if (seat.friend < 20 || w < 30) continue;
          const isUneven = friends % rows !== 0;
          const score = contentment({ ...low.sizes, friend: seat.friend, onPlate }, growth) - (way === 'across' ? BESIDE : 0) - (isUneven ? UNEVEN : 0);
          if (score <= bestScore) continue;
          bestScore = score;
          const inRow = (row: number) => Math.min(cols, friends - row * cols);
          // What is left of the height goes between the rows, and above and below them.
          const between = (upper.height - rows * h) / (rows + 1);
          const top = (row: number) => upper.y + between + row * (h + between);
          const step = Math.min(w * 1.25, (upper.width - gap) / cols);
          best = {
            ...low.plan,
            seat,
            seats: Array.from({ length: friends }, (_, i) => {
              const row = Math.floor(i / cols);
              return { x: upper.x + upper.width / 2 + ((i % cols) - (inRow(row) - 1) / 2) * step - w / 2, y: top(row), width: w, height: h };
            }),
            tables: Array.from({ length: rows }, (_, row) => {
              const wide = Math.min(upper.width, inRow(row) * step + gap * 2);
              const y = seat.plate.y - seat.plate.height * 0.1;
              return { x: upper.x + (upper.width - wide) / 2, y: top(row) + y, width: wide, height: h - y };
            }),
          };
        }
      }
    }
  }
  // Only a window of a few pixels has no arrangement at all.
  return best ?? { seats: Array.from({ length: friends }, () => stage), tables: [], seat: { friend: 20, plate: stage, edge: 5 }, platter: stage, jar: null, button: null, sum: null, answers: null };
}
