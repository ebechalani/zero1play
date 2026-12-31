// Patterns that nobody drew: stripes, chequers, frames and quilts, always the same for the same seed.
import type { Rng } from '@zero1/core';
import type { Size } from './logic.ts';
import { PALETTES, type Kind, type PaintName, type Turn } from './paints.ts';

export interface Pattern<Thing> {
  cols: number;
  rows: number;
  /** Row by row. Null is an empty square. */
  cells: (Thing | null)[];
}

const build = <Thing>(cols: number, rows: number, at: (x: number, y: number) => Thing | null): Pattern<Thing> => ({
  cols, rows, cells: Array.from({ length: cols * rows }, (_, i) => at(i % cols, Math.floor(i / cols))),
});

const paletteOf = (rng: Rng, colours: number): PaintName[] => rng.shuffle(rng.pick(PALETTES)).slice(0, colours);

const SIDES: Record<Size, number[]> = { small: [3, 4], medium: [5], large: [7, 8] };

/** A pattern to copy, with its own rule. */
export function inventPattern(rng: Rng, size: Size, colours: number): Pattern<PaintName> {
  const side = rng.pick(SIDES[size]);
  const paints = paletteOf(rng, Math.max(2, colours));
  // With two colours some squares stay empty in every other pattern, which gives them air.
  const things: (PaintName | null)[] = paints.length === 2 && rng.next() < 0.4 ? [paints[0]!, null, paints[1]!] : paints;
  const step = (n: number) => things[n % things.length]!;
  const mid = (side - 1) / 2;
  // On the big sheet a colour covers two squares side by side: 64 single taps are no fun.
  const wide = size === 'large' ? 2 : 1;
  const fromMiddle = (n: number) => Math.floor(Math.abs(n - mid));
  const rules: ((x: number, y: number) => PaintName | null)[] = [
    (x) => step(x),
    (_, y) => step(y),
    (x, y) => step(Math.floor(x / wide) + Math.floor(y / wide)),
    (x, y) => step(Math.max(fromMiddle(x), fromMiddle(y))),
    (x, y) => ((x + y) % 2 === 0 ? step(Math.max(fromMiddle(x), fromMiddle(y))) : null),
    // Steps that lead away from the middle, the same on every side.
    (x, y) => step(Math.floor((fromMiddle(x) + fromMiddle(y)) / wide)),
  ];
  const patterns = (size === 'small' ? rules.slice(0, 5) : rules.slice(2)).map((rule) => build(side, side, rule));
  // One that leaves nearly everything empty, or needs a single colour, is not much of a pattern.
  const isRich = ({ cells }: Pattern<PaintName>) => cells.filter(Boolean).length * 3 >= cells.length && new Set(cells.filter(Boolean)).size > 1;
  return rng.pick(patterns.filter(isRich));
}

/**
 * Half of a picture that grows out of the mirror. Every line has something to paint, and no two
 * neighbours are alike, so that nobody gets it right by filling everything.
 */
export function inventHalf(rng: Rng, deep: number, long: number, colours: number): (PaintName | null)[][] {
  const paints = paletteOf(rng, Math.max(2, colours));
  const lines: (PaintName | null)[][] = [];
  let reach = rng.int(1, deep);
  let paint = 0;
  for (let i = 0; i < long; i++) {
    const before = reach;
    reach = rng.pick(Array.from({ length: deep }, (_, n) => n + 1).filter((n) => n !== before || deep === 1));
    paint = (paint + (rng.next() < 0.6 ? 1 : 0)) % paints.length;
    const tip = paints[(paint + 1) % paints.length]!;
    const hole = deep > 2 && reach > 2 && rng.next() < 0.4 ? rng.int(0, reach - 2) : -1;
    // Counted from the mirror outwards.
    lines.push(Array.from({ length: deep }, (_, n) => (n >= reach || n === hole ? null : n === reach - 1 && reach > 1 ? tip : paints[paint]!)));
  }
  return lines;
}

/* ---------- Tiles ---------- */

const QUILTS: Record<Size, [cols: number, rows: number]> = { small: [2, 2], medium: [3, 3], large: [4, 4] };
/** So many different tiles lie ready at most. */
export const MOST_KINDS: Record<Size, number> = { small: 4, medium: 6, large: 8 };

const flipX = ({ shape, turn, ...rest }: Kind): Kind => ({ ...rest, shape, turn: (shape === 'corner' ? 3 - turn : shape === 'triangle' || shape === 'half' ? (4 - turn) % 4 : 0) as Turn });
const flipY = ({ shape, turn, ...rest }: Kind): Kind => ({ ...rest, shape, turn: (shape === 'corner' ? turn ^ 1 : shape === 'triangle' || shape === 'half' ? (6 - turn) % 4 : 0) as Turn });

/** A quilt: one quarter is invented, the others are its mirror images. */
export function inventQuilt(rng: Rng, size: Size): Pattern<Kind> {
  const [cols, rows] = QUILTS[size];
  const [first, second, third] = paletteOf(rng, 3) as [PaintName, PaintName, PaintName];
  const corner = (): Kind => ({ shape: 'corner', turn: rng.int(0, 3) as Turn, paint: first });
  const round: Kind = { shape: 'circle', turn: 0, paint: second };
  const block: Kind = { shape: 'square', turn: 0, paint: third };
  const arch: Kind = { shape: 'half', turn: rng.pick([0, 2] as const), paint: second };
  const quarter: Kind[][] =
    size === 'small' ? [[rng.pick([corner(), arch])]]
    : size === 'medium' ? [[corner(), rng.pick([round, block])], [rng.pick([round, block]), rng.pick([round, block])]]
    : [[corner(), rng.pick([corner(), block, arch])], [rng.pick([corner(), round]), rng.pick([corner(), round, block])]];
  return build(cols, rows, (x, y) => {
    const [right, below] = [x >= cols / 2, y >= rows / 2];
    const tile = quarter[below ? rows - 1 - y : y]![right ? cols - 1 - x : x]!;
    const turned = right ? flipX(tile) : tile;
    if (!below) return turned;
    // The youngest find the right corner by its colour as well.
    return size === 'small' ? { ...flipY(turned), paint: third } : flipY(turned);
  });
}
