// Where a finger may let go on the board. Neighbours never share a place.
import type { Size } from '@zero1/engine-sdk';
import { FINGER } from './layout.ts';


export interface SpotWish {
  id: string;
  x: number;
  y: number;
  /** How big it would like to be. */
  size: Size;
}
/** Every place gets as much of its wish as the others and the edge of the board leave, and at least room for a finger. */
export function hitsFor(wishes: readonly SpotWish[], { width, height }: Size): Map<string, Size> {
  return new Map(
    wishes.map((one) => {
      const near = Math.min(...wishes.filter((other) => other !== one).map((other) => Math.max(Math.abs(other.x - one.x), Math.abs(other.y - one.y))), Infinity);
      const fit = (size: number, at: number, all: number) => Math.round(Math.max(FINGER, Math.min(size, near, 2 * at, 2 * (all - at))));
      return [one.id, { width: fit(one.size.width, one.x, width), height: fit(one.size.height, one.y, height) }];
    }),
  );
}

/** A land that is seen smaller than this gets a round window. */
const TINY = 6.5;
export const isTiny = (radius: number, scale: number) => radius * scale < TINY;
export const windowSize = (small: number, scale: number) => Math.round(Math.min(76, Math.max(46, small * 0.085)) * Math.min(1.3, scale));
export const fontFor = (small: number, scale: number) => Math.round(Math.min(26, Math.max(14, small * 0.026)) * Math.min(1.35, scale));
/** Signs stay on the board, also those near its edge. */
export const within = <Spot extends { x: number; y: number }>(spot: Spot, { width, height }: Size, half: number): Spot => ({ ...spot, x: Math.min(width - half, Math.max(half, spot.x)), y: Math.min(height - half, Math.max(half, spot.y)) });
