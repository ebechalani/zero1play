// How large things are on every stage.
import type { Size } from '@zero1/engine-sdk';
import { clamp } from '../kit/pictures.ts';

export interface MeadowPlan {
  /** Height of a letter or a die. */
  thing: number;
  lanes: number;
  /** Width of a lane. */
  lane: number;
  /** Where the feet of a thing are at first, and on the grass. */
  top: number;
  ground: number;
  grass: number;
}

export function meadowPlan({ width, height }: Size, together: number, aspect: number, scale = 1): MeadowPlan {
  const grass = clamp(height * 0.14, 20, 72);
  // A thing with what carries it is twice as high, and it needs some way to come down.
  const largest = together === 1 ? 170 : 124;
  // Two dice need two places. There are fewer of them at the same time, but their dots can be counted.
  const wanted = together === 1 ? 1.6 : aspect > 1 ? (width < 520 ? 2.05 : 3.05) : Math.min(together + 1.2, 6);
  const thing = Math.max(46, Math.min(height * (together === 1 ? 0.38 : 0.3), width / (wanted * aspect * 1.15), largest * scale * Math.max(1, height / 520)));
  const lanes = Math.max(1, Math.min(9, Math.floor(width / (thing * aspect * 1.13))));
  return { thing, lanes, lane: width / lanes, top: thing * 1.5, ground: height - grass * 0.55, grass };
}
