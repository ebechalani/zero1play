// Where the frame and the pieces lie on the table. All numbers are pixels.
import { createRng } from '@zero1/core';
import { KNOB, type Grid } from './shapes.ts';

export interface Room {
  width: number;
  height: number;
}
export interface Spot {
  x: number;
  y: number;
}

export interface Table {
  /** One place in the frame. */
  cell: Room;
  /** The upper left corner of the picture, and the wood around it. */
  picture: Spot;
  rim: number;
  /** Upper left corners of the places beside the frame. The first one is for the small picture, when there is one. */
  spots: Spot[];
}

/** From few pieces to many. Every grid is a little wider than high, like the pictures. */
export const GRIDS: readonly Grid[] = [
  { cols: 2, rows: 2 }, { cols: 3, rows: 2 }, { cols: 3, rows: 3 }, { cols: 4, rows: 3 },
  { cols: 5, rows: 3 }, { cols: 4, rows: 4 }, { cols: 5, rows: 4 }, { cols: 6, rows: 4 },
];
export const countOf = ({ cols, rows }: Grid) => cols * rows;
/** The largest grid with so many pieces at most. */
export const gridFor = (pieces: number): Grid => GRIDS.findLast((grid) => countOf(grid) <= pieces) ?? GRIDS[0];

/** Small fingers cannot take hold of less. */
export const SMALLEST = 56;
const LARGEST = 240;
/** Between the things on the table. */
const GAP = 9;
/** The landscapes look good from 4:3 to 16:9. */
const LANDSCAPE = 1.5;

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Width of a place divided by its height. Landscapes are wide, a single thing is drawn on whatever ground there is. */
export function cellAspect({ cols, rows }: Grid, isScene: boolean): number {
  const goal = cols >= rows ? LANDSCAPE : 1 / LANDSCAPE;
  return isScene ? clamp((goal * rows) / cols, 1 / 1.3, 1.3) : 1;
}

/** Rows or columns of places beside the frame. */
interface Line {
  max: number;
  /** The way from one place to the next, and the first and last pixel. */
  pitch: number;
  from: number;
  to: number;
  /** Where the line lies on the other axis. */
  at: number;
  isColumn: boolean;
}

/** So many places in every line that all are equally full. */
function share(lines: readonly Line[], count: number): number[] {
  const taken = lines.map(() => 0);
  for (let i = 0; i < count; i++) {
    let emptiest = 0;
    lines.forEach(({ max }, one) => {
      if (taken[one] / max < taken[emptiest] / lines[emptiest].max) emptiest = one;
    });
    taken[emptiest]++;
  }
  return taken;
}

export interface Wish {
  grid: Grid;
  aspect: number;
  /** Places beside the frame. */
  spots: number;
  /** The reader starts on the right. */
  mirrored?: boolean;
}

/** What fits at one size: columns beside the frame and rows below it. */
interface Plan {
  room: Room;
  cell: Room;
  rim: number;
  frame: Room;
  pitch: Spot;
  left: number;
  right: number;
  bottom: number;
  perColumn: number;
  perRow: number;
}

/** The biggest table for these pieces. Columns stand on both sides of the frame or only on one, and rows lie below it. */
export function setTable(room: Room, wish: Wish): Table | null {
  const { grid: { cols, rows }, aspect, spots } = wish;
  const { width, height } = room;
  const [wide, high] = [Math.max(1, aspect), Math.max(1, 1 / aspect)];
  for (let size = Math.floor(Math.min(LARGEST, height / (rows * high), width / (cols * wide))); size > 12; size--) {
    const cell = { width: Math.round(size * wide), height: Math.round(size * high) };
    const rim = Math.round(clamp(size * 0.13, 8, 20));
    const frame = { width: cell.width * cols + rim * 2, height: cell.height * rows + rim * 2 };
    if (width < frame.width || height < frame.height) continue;
    // Two knobs rarely meet, so the pieces may lie a little closer than that.
    const apart = size * KNOB * 1.65 + GAP;
    const pitch = { x: cell.width + apart, y: cell.height + apart };
    const [besides, below, perColumn] = [(width - frame.width) / pitch.x, (height - frame.height) / pitch.y, height / pitch.y].map(Math.floor);
    const columns = Array.from({ length: besides + 1 }, (_, n) => (n % 2 === 0 ? [n / 2, n / 2] : [0, n]));
    const plans = columns.flatMap(([left, right]): Plan[] => {
      const perRow = Math.floor((right > 0 ? frame.width : width) / pitch.x);
      const others = spots - (left + right) * perColumn;
      const bottom = others > 0 ? Math.ceil(others / perRow) : 0;
      return bottom <= below ? [{ room, cell, rim, frame, pitch, left, right, bottom, perColumn, perRow }] : [];
    });
    // Few rows below, then few columns: everything is close to the frame.
    const [best] = plans.sort((a, b) => a.bottom - b.bottom || a.left + a.right - b.left - b.right);
    if (best) return arrange(best, wish);
  }
  return null;
}

function arrange({ room: { width, height }, cell, rim, frame, pitch, left, right, bottom, perColumn, perRow }: Plan, { spots, mirrored = false }: Wish): Table {
  // What is left over is shared by the gaps, but nothing lies far away from the frame.
  const columnWidth = Math.min((width - frame.width) / Math.max(1, left + right), pitch.x * 1.25);
  const rowHeight = Math.min((height - frame.height) / Math.max(1, bottom), pitch.y * 1.2);
  const frameX = (width - frame.width + columnWidth * (left - right)) / 2;
  const frameY = (height - frame.height - rowHeight * bottom) / 2;
  const column = (at: number): Line => ({ max: perColumn, pitch: pitch.y, from: 0, to: height, at, isColumn: true });
  const lines: Line[] = [
    ...Array.from({ length: left }, (_, i) => column(frameX - columnWidth * (i + 0.5))),
    ...Array.from({ length: right }, (_, i) => column(frameX + frame.width + columnWidth * (i + 0.5))),
    ...Array.from({ length: bottom }, (_, i): Line => ({ max: perRow, pitch: pitch.x, from: right > 0 ? frameX : 0, to: right > 0 ? frameX + frame.width : width, at: frameY + frame.height + rowHeight * (i + 0.5), isColumn: false })),
  ];
  const taken = share(lines, spots);
  const middles = lines.flatMap(({ pitch, from, to, at, isColumn }, line) => {
    const count = taken[line];
    const step = Math.min((to - from) / Math.max(1, count), pitch * 1.45);
    const start = (from + to) / 2 - (step * (count - 1)) / 2;
    return Array.from({ length: count }, (_, i): Spot => (isColumn ? { x: at, y: start + step * i } : { x: start + step * i, y: at }));
  });
  /** The left edge of something, or where it is for those who read from the right. */
  const place = (x: number, size: number) => Math.round(mirrored ? width - x - size : x);
  return {
    cell, rim,
    picture: { x: place(frameX, frame.width) + rim, y: Math.round(frameY + rim) },
    spots: middles.map(({ x, y }) => ({ x: place(x - cell.width / 2, cell.width), y: Math.round(y - cell.height / 2) })),
  };
}

const smaller = ({ width, height }: Room) => Math.min(width, height);

export interface Choice {
  grid: Grid;
  /** Pieces that lie on the table at the same time. */
  served: number;
}

/**
 * How many pieces a picture gets on this screen. All of them lie on the table; when they would be too
 * small, some of them wait until there is room, and on the smallest phones there are fewer.
 */
export function chooseGrid(room: Room, wish: Grid, isScene: boolean, hasLid: boolean): Choice {
  const candidates = [wish, ...GRIDS.filter((grid) => countOf(grid) < countOf(wish)).toReversed()];
  const sizeOf = (grid: Grid, served: number) => {
    const table = setTable(room, { grid, aspect: cellAspect(grid, isScene), spots: served + Number(hasLid) });
    return table ? smaller(table.cell) : 0;
  };
  /** On an upright screen the picture may stand as well. */
  const turned = (grid: Grid, served: number): { grid: Grid; size: number } => {
    const flat = { grid, size: sizeOf(grid, served) };
    if (room.height < room.width || grid.cols === grid.rows) return flat;
    const other = { cols: grid.rows, rows: grid.cols };
    const upright = { grid: other, size: sizeOf(other, served) };
    return upright.size > flat.size * 1.12 ? upright : flat;
  };
  for (const candidate of candidates) {
    const count = countOf(candidate);
    // Three helpings are for the smallest phones, where the highest level would be the same as the one before.
    for (const helpings of count <= 12 ? [1, 2, 3] : [1, 2]) {
      const served = Math.ceil(count / helpings);
      // Fewer than four pieces on the table would be no puzzle.
      if (served < 4) break;
      const { grid, size } = turned(candidate, served);
      if (size >= SMALLEST) return { grid, served };
    }
  }
  const last = candidates.at(-1)!;
  return { grid: last, served: countOf(last) };
}

/** Which piece lies on which place. When one leaves, the next one that waits takes its place. */
export function serve(order: readonly number[], served: number, placed: readonly number[]): { table: (number | null)[]; waiting: number[] } {
  const table: (number | null)[] = order.slice(0, served);
  const waiting = order.slice(served);
  for (const piece of placed) {
    const place = table.indexOf(piece);
    if (place >= 0) table[place] = waiting.shift() ?? null;
  }
  return { table, waiting };
}

/** Pieces are not laid out with a ruler: each lies a little beside its place. */
export function scatter(seed: number, count: number, size: number): Spot[] {
  const rng = createRng(seed);
  return Array.from({ length: count }, () => ({ x: Math.round((rng.next() - 0.5) * size * 0.07), y: Math.round((rng.next() - 0.5) * size * 0.07) }));
}

export interface SlideTable {
  cell: Room;
  rim: number;
  picture: Spot;
  /** The middle of the small picture, and its width. */
  lid: Spot & { width: number };
}

/** The sliding puzzle and the small picture beside it, or above it on an upright screen. */
export function slideRoom({ width, height }: Room, { cols, rows }: Grid, aspect: number): SlideTable {
  const shape = (cols * aspect) / rows;
  const fit = (isBeside: boolean) => {
    /** The small picture takes this share of the big one, but nobody has to look for it. */
    const share = isBeside ? 0.32 : 0.26;
    const [freeWidth, freeHeight] = [width - 24, height - 24];
    // Rim, gap and the frame of the small picture.
    const [wide, high] = isBeside ? [(freeWidth - 60) / (1 + share), freeHeight - 40] : [freeWidth - 40, (freeHeight - 76) / (1 + share)];
    return { isBeside, share, width: Math.min(wide, high * shape, LARGEST * cols * 1.2) };
  };
  const [beside, above] = [fit(true), fit(false)];
  const { isBeside, share, width: whole } = beside.width >= above.width ? beside : above;
  const cell = { width: Math.floor(whole / cols), height: Math.floor(whole / cols / aspect) };
  const rim = Math.round(clamp(Math.min(cell.width, cell.height) * 0.13, 10, 20));
  const picture = { width: cell.width * cols, height: cell.height * rows };
  const lid = { width: picture.width * share, height: picture.height * share };
  const gap = isBeside ? Math.min(56, Math.max(20, (width - picture.width - lid.width - rim * 2) / 3)) : 18;
  if (isBeside) {
    const left = (width - picture.width - rim * 2 - gap - lid.width) / 2;
    return {
      cell, rim,
      picture: { x: Math.round(left + rim), y: Math.round((height - picture.height) / 2) },
      lid: { x: left + rim * 2 + picture.width + gap + lid.width / 2, y: Math.max((height - picture.height) / 2 + lid.height / 2, lid.height / 2 + 12), width: lid.width },
    };
  }
  const top = (height - picture.height - rim * 2 - gap - lid.height) / 2;
  return {
    cell, rim,
    picture: { x: Math.round((width - picture.width) / 2), y: Math.round(top + lid.height + gap + rim) },
    lid: { x: width / 2, y: top + lid.height / 2, width: lid.width },
  };
}
