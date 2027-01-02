// The rounds: where the treasures lie, what the stones and the cards tell, and what stands on the map.
import type { Rng } from '@zero1/core';
import { explore } from './explore.ts';
import { stepsBetween, stonesOf, type Beach } from './hex.ts';
import { follow, inventWay, same, squaresOf, type Leg, type MapSize, type Square } from './ways.ts';

/** `mixed`: numbers only and two treasures, in turn. */
export const TELLS = ['glimmer', 'colours', 'numbers', 'two', 'mixed'] as const;
export type Tells = (typeof TELLS)[number];
export const SIGNS = ['symbols', 'letters', 'compass'] as const;
export const CARDS = ['arrows', 'words'] as const;
/** How a map says where the treasure is. */
export type Guide = (typeof SIGNS)[number] | (typeof CARDS)[number];

/** Stand at the edges of a map for the youngest. */
export const SYMBOLS = ['palm', 'shell', 'crab', 'starfish', 'anchor', 'leaf', 'sun', 'coconut', 'moon'] as const;
export type SymbolId = (typeof SYMBOLS)[number];
/** More signs than these nobody finds quickly. */
export const MOST_SYMBOLS = { cols: 5, rows: 4 };
/** Stand on the map. Ways begin at them. */
export const LANDMARKS = ['palm', 'hut', 'volcano', 'lighthouse', 'ship', 'rock'] as const;
export type LandmarkId = (typeof LANDMARKS)[number];

export interface BeachRound extends Beach {
  kind: 'beach';
  /** Below which stones, and what: a picture, or null for a golden coin. */
  treasures: { stone: number; item: string | null }[];
  tells: Exclude<Tells, 'mixed'>;
  /** A good stone to begin with, another one in every round. It invites the youngest. */
  first: number;
  /** So many stones a clever explorer turns. */
  clever: number;
}

export interface Find {
  at: Square;
  item: string | null;
  /** From where the way goes. Null: the edges of the map tell everything. */
  from: Square | null;
  legs: Leg[];
}
export interface MapRound extends MapSize {
  kind: 'map';
  guide: Guide;
  /** The signs below the columns and beside the rows, from the left and from above. */
  signs: { cols: SymbolId[]; rows: SymbolId[] };
  landmarks: { id: LandmarkId; at: Square }[];
  finds: Find[];
  /** For the coast of the island. */
  seed: number;
}
export type TreasureRound = BeachRound | MapRound;

/* ---------- The beach ---------- */

/** With luck the clever explorer is quicker, but nobody can count on that. */
const USUAL = 3;

export function planBeach(rng: Rng, beach: Beach, tells: BeachRound['tells'], items: (string | null)[], progress: number): BeachRound {
  const count = tells === 'two' ? 2 : 1;
  // A corner tells most, because its distances differ most. The youngest follow the glimmer from anywhere.
  const lastRow = (beach.rows - 1) * beach.cols;
  const first = rng.pick(tells === 'glimmer' ? stonesOf(beach) : [0, beach.cols - 1, lastRow, lastRow + beach.cols - 1]);
  const awayFromFirst = (stone: number) => stepsBetween(first, stone, beach.cols);
  // At the beginning the treasures lie nearer to the first stone than in the end.
  // Never right beside it: that would be no search.
  const stones = rng.shuffle(stonesOf(beach).filter((stone) => awayFromFirst(stone) > 1)).sort((a, b) => awayFromFirst(a) - awayFromFirst(b));
  const band = stones.slice(Math.floor(stones.length * 0.35 * progress), Math.ceil(stones.length * (0.6 + 0.4 * progress)));
  const one = rng.pick(band);
  const far = stones.filter((stone) => stepsBetween(one, stone, beach.cols) >= 3);
  const places = count === 1 ? [one] : [one, rng.pick(far.length > 0 ? far : stones.filter((stone) => stone !== one))];
  return {
    kind: 'beach', cols: beach.cols, rows: beach.rows, tells, first,
    treasures: places.map((stone, i) => ({ stone, item: items[i % items.length] })),
    clever: Math.max(USUAL, explore(beach, places).length),
  };
}

/* ---------- The map ---------- */

const farApart = (square: Square, others: readonly Square[]) => others.every((other) => Math.max(Math.abs(square.x - other.x), Math.abs(square.y - other.y)) > 1);

/** Not beside each other, so that every one can be seen well. `not`: signs at the edges, which would be mistaken for them. */
function placeLandmarks(rng: Rng, size: MapSize, count: number, not: readonly string[]): MapRound['landmarks'] {
  const ids = rng.shuffle(LANDMARKS.filter((id) => !not.includes(id)));
  const places: Square[] = [];
  for (const square of rng.shuffle(squaresOf(size))) if (places.length < Math.min(count, ids.length) && farApart(square, places)) places.push(square);
  return places.map((at, i) => ({ id: ids[i], at }));
}

export interface MapWish extends MapSize {
  guide: Guide;
  /** Treasures. */
  finds: number;
  /** Parts of a way, at most. */
  legs: number;
}

export function planMap(rng: Rng, wish: MapWish, items: (string | null)[]): MapRound {
  const { guide } = wish;
  const isSymbols = guide === 'symbols';
  const size = { cols: isSymbols ? Math.min(wish.cols, MOST_SYMBOLS.cols) : wish.cols, rows: isSymbols ? Math.min(wish.rows, MOST_SYMBOLS.rows) : wish.rows };
  const symbols = isSymbols ? rng.shuffle(SYMBOLS) : [];
  const isWay = guide === 'compass' || guide === 'arrows' || guide === 'words';
  const landmarks = placeLandmarks(rng, size, Math.max(2, Math.round((size.cols * size.rows) / 7)), symbols);
  const stands = landmarks.map(({ at }) => at);
  const free = rng.shuffle(squaresOf(size).filter((square) => !stands.some((other) => same(other, square))));

  const finds: Find[] = [];
  // Whoever follows cards goes on from where the last treasure was.
  let here = guide === 'arrows' || guide === 'words' ? free[0] : null;
  const starts = rng.shuffle(stands);
  for (let i = 0; i < wish.finds; i++) {
    const item = items[i % items.length];
    const before = finds.map(({ at }) => at);
    if (!isWay) {
      // Every column comes up once before one comes up twice, as far as that is possible.
      const open = free.filter((square) => !before.some((other) => same(other, square)));
      const at = open.find((square) => before.every(({ x, y }) => x !== square.x && y !== square.y)) ?? open[0];
      finds.push({ at, item, from: null, legs: [] });
      continue;
    }
    const from = here ?? starts[i % starts.length];
    const taken = [...stands, ...before].filter((square) => !same(square, from));
    // The first way is shorter than the others.
    const legs = inventWay(rng, size, from, Math.max(1, i === 0 ? wish.legs - 1 : wish.legs), taken);
    if (!legs) break;
    const at = follow(from, legs).at(-1)!;
    finds.push({ at, item, from, legs });
    if (here) here = at;
  }
  return {
    kind: 'map', guide, ...size, landmarks, finds, seed: rng.int(1, 1e6),
    signs: { cols: symbols.slice(0, isSymbols ? size.cols : 0), rows: symbols.slice(size.cols, isSymbols ? size.cols + size.rows : 0) },
  };
}
