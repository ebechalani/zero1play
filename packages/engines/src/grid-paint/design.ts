// What there is to paint in a round, made from its few facts.
import { createRng } from '@zero1/core';
import type { GridPaintRound, Side } from './logic.ts';
import { MOSAICS } from './mosaics.ts';
import type { NameKey } from './names.ts';
import { areAlike, dab, PAINTS, PALETTES, sameForm, sameKind, type Kind, type PaintLetter, type PaintName, type Shape, type Turn } from './paints.ts';
import { inventHalf, inventPattern, inventQuilt, MOST_KINDS } from './patterns.ts';
import { LEFT_HALVES, PICTURES, UPPER_HALVES } from './pictures.ts';

export interface Design {
  cols: number;
  rows: number;
  /** What can be chosen. */
  kinds: Kind[];
  /** Row by row: 0 for an empty square, otherwise the number of a kind, counted from 1. */
  target: number[];
  /** Squares that are there from the beginning. */
  given: boolean[];
  axis: 'upright' | 'lying' | null;
  name: NameKey | null;
}

type Cells<T> = (T | null)[][];
type Sheet = Pick<Design, 'cols' | 'rows' | 'target' | 'given'>;

const paintsIn = (rows: string[]): Cells<PaintName> => rows.map((row) => [...row].map((letter) => PAINTS[letter as PaintLetter] ?? null));

/** The other half of a picture, seen in the mirror. */
export const unfold = <T>(half: Cells<T>, axis: 'upright' | 'lying'): Cells<T> => (axis === 'lying' ? [...half, ...[...half].reverse()] : half.map((row) => [...row, ...[...row].reverse()]));

/** The square at the other side of the mirror. */
export function imageOf(index: number, { cols, rows, axis }: Pick<Design, 'cols' | 'rows' | 'axis'>): number {
  const [x, y] = [index % cols, Math.floor(index / cols)];
  return axis === 'lying' ? (rows - 1 - y) * cols + x : y * cols + (cols - 1 - x);
}

const isGiven = (side: Side | null, x: number, y: number, cols: number, rows: number) =>
  side === 'left' ? x < cols / 2 : side === 'right' ? x >= cols / 2 : side === 'top' ? y < rows / 2 : side === 'bottom' ? y >= rows / 2 : false;

function sheetOf(cells: Cells<Kind>, kinds: Kind[], side: Side | null): Sheet {
  const [cols, rows] = [cells[0]!.length, cells.length];
  return {
    cols, rows,
    target: cells.flat().map((cell) => (cell ? kinds.findIndex((kind) => sameKind(kind, cell)) + 1 : 0)),
    given: cells.flatMap((row, y) => row.map((_, x) => isGiven(side, x, y, cols, rows))),
  };
}

/** The colours of a picture, and others until there are enough to choose from. */
function potsFor(cells: Cells<PaintName>, count: number, seed: number): Kind[] {
  const used = [...new Set(cells.flat().filter((paint) => paint !== null))];
  const spare = createRng(seed).shuffle(PALETTES.flat()).filter((paint, i, all) => all.indexOf(paint) === i && !used.includes(paint));
  while (used.length < count) {
    const next = spare.find((paint) => !used.some((other) => areAlike(other, paint))) ?? spare[0]!;
    used.push(next);
    spare.splice(spare.indexOf(next), 1);
  }
  return used.map(dab);
}

const SHAPES: Record<string, Shape> = { s: 'square', o: 'circle', t: 'triangle', c: 'corner', h: 'half' };
const tilesIn = (rows: string[]): Cells<Kind> =>
  rows.map((row) => row.split(' ').map(([shape, turn, paint]) => (shape === '.' ? null : { shape: SHAPES[shape!]!, turn: Number(turn) as Turn, paint: PAINTS[paint as PaintLetter] })));

const ORDER: Shape[] = ['square', 'circle', 'half', 'triangle', 'corner'];

/** The tiles of a mosaic. On the big board some lie among them that are turned in another way and fit nowhere. */
function trayFor(cells: Cells<Kind>, { size, seed }: GridPaintRound): Kind[] {
  const used = cells.flat().filter((tile): tile is Kind => tile !== null).filter((tile, i, all) => all.findIndex((other) => sameKind(other, tile)) === i);
  const turned = used.filter(({ shape }) => shape !== 'square' && shape !== 'circle').map((tile): Kind => ({ ...tile, turn: ((tile.turn + 2) % 4) as Turn }));
  const strangers = createRng(seed).shuffle(turned).filter((tile) => !used.some((other) => sameForm(other, tile)));
  const room = size === 'large' ? Math.min(2, MOST_KINDS.large - used.length) : 0;
  return [...used, ...strangers.slice(0, Math.max(0, room))].sort((a, b) => ORDER.indexOf(a.shape) - ORDER.indexOf(b.shape) || a.turn - b.turn);
}

const rowsOf = <T>(cells: T[], cols: number): T[][] => Array.from({ length: cells.length / cols }, (_, y) => cells.slice(y * cols, (y + 1) * cols));

/** How deep and how long an invented half is. */
const HALVES = { small: [2, 4], medium: [3, 6], large: [4, 8] } as const;

function mirrored({ motif, seed, size, colours, given }: GridPaintRound): { cells: Cells<PaintName>; axis: 'upright' | 'lying'; name: NameKey | null } {
  const axis = given === 'top' || given === 'bottom' ? 'lying' : 'upright';
  const picture = motif === null ? undefined : (axis === 'lying' ? UPPER_HALVES : LEFT_HALVES)[motif];
  if (picture) return { cells: unfold(paintsIn(picture.rows), axis), axis, name: picture.name };
  const [deep, long] = HALVES[size];
  const lines = inventHalf(createRng(seed), deep, long, colours).map((line) => line.reverse());
  // For a lying mirror the lines stand upright.
  const half = axis === 'lying' ? Array.from({ length: deep }, (_, y) => lines.map((line) => line[y]!)) : lines;
  return { cells: unfold(half, axis), axis, name: null };
}

export function designOf(round: GridPaintRound): Design {
  const { mode, motif, seed, size, colours, given } = round;
  if (mode === 'mosaic') {
    const mosaic = motif === null ? undefined : MOSAICS[motif];
    const quilt = mosaic ? null : inventQuilt(createRng(seed), size);
    const cells = mosaic ? tilesIn(mosaic.rows) : rowsOf(quilt!.cells, quilt!.cols);
    const kinds = trayFor(cells, round);
    return { ...sheetOf(cells, kinds, null), kinds, axis: null, name: mosaic?.name ?? null };
  }
  if (mode === 'mirror') {
    const { cells, axis, name } = mirrored(round);
    const kinds = potsFor(cells, colours, seed);
    return { ...sheetOf(cells.map((row) => row.map((paint) => paint && dab(paint))), kinds, given), kinds, axis, name };
  }
  // A picture that has two equal halves is only written down once.
  const half = motif === null ? undefined : LEFT_HALVES[motif];
  const picture = half ?? (motif === null ? undefined : PICTURES[motif]);
  const pattern = picture ? null : inventPattern(createRng(seed), size, colours);
  const cells = picture ? (half ? unfold(paintsIn(half.rows), 'upright') : paintsIn(picture.rows)) : rowsOf(pattern!.cells, pattern!.cols);
  const kinds = potsFor(cells, colours, seed);
  return { ...sheetOf(cells.map((row) => row.map((paint) => paint && dab(paint))), kinds, null), kinds, axis: null, name: picture?.name ?? null };
}

/** Signs are needed on tiles only where the same form comes in two colours. */
export const needsSigns = (kinds: Kind[]) => kinds.every(({ shape }) => shape === 'square') || kinds.some((kind, i) => kinds.some((other, j) => i !== j && sameForm(kind, other)));
