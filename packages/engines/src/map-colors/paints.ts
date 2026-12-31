// The colours. Each has a thing that grows where it is painted, so nobody has to tell colours apart.
import type { Rng } from '@zero1/core';

export interface Paint {
  light: string;
  base: string;
  deep: string;
  shade: string;
  /** All notes together sound well. */
  note: number;
}
export const PAINTS = {
  coral: { light: '#ffb3a9', base: '#ff6b6b', deep: '#e0455a', shade: '#a92b55', note: 60 },
  yellow: { light: '#ffe694', base: '#fcc42e', deep: '#f08c1a', shade: '#c9620f', note: 64 },
  leaf: { light: '#bdea82', base: '#62c95c', deep: '#2e9e5b', shade: '#1b7256', note: 67 },
  blue: { light: '#a5cbff', base: '#4a8df8', deep: '#1f5bd6', shade: '#1e2f86', note: 72 },
  purple: { light: '#d6c4ff', base: '#9a6ff8', deep: '#6938d9', shade: '#47249e', note: 74 },
} satisfies Record<string, Paint>;
export type PaintName = keyof typeof PAINTS;
export const PAINT_NAMES = Object.keys(PAINTS) as PaintName[];

/** The pots of a round. Blue and purple are much alike, so they only meet when all five are needed. */
export function choosePaints(rng: Rng, count: number): PaintName[] {
  if (count >= PAINT_NAMES.length) return PAINT_NAMES;
  const cool = rng.pick(['blue', 'purple'] as const);
  const chosen = [cool, ...rng.sample(['coral', 'yellow', 'leaf'] as const, count - 1)];
  return PAINT_NAMES.filter((name) => chosen.includes(name));
}
