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

export interface WordPlan {
  /** `wide`: the picture beside the word. `stack`: one below the other. `row`: the word to copy beside a small picture. */
  layout: 'wide' | 'stack' | 'row';
  picture: number;
  /** Width of a box for one letter. */
  slot: number;
}

/** A picture, the word to copy when there is one, and the boxes for its letters. Nothing covers anything. */
export function wordPlan({ width, height }: Size, signs: number, hasModel: boolean, scale = 1): WordPlan {
  const slotIn = (room: number, most: number) => clamp(Math.min(room / (signs * 1.12 + 0.2), most), 20, 84 * Math.max(1, scale));
  const tall = Math.max(40, Math.min(height - 14, width * 0.4, 380));
  const beside = width - tall - 52;
  // A long word gets the whole width, or its boxes would be tiny.
  if (width > height * 1.7 && beside >= signs * 36) return { layout: 'wide', picture: tall, slot: slotIn(beside, height * 0.42) };
  const slot = slotIn(width - 20, height * 0.26);
  const left = height - slot * 1.4 - 26;
  const stacked = left - (hasModel ? 52 : 0);
  if (stacked >= 120 || !hasModel) return { layout: 'stack', picture: Math.max(40, Math.min(stacked, width * 0.8)), slot };
  return { layout: 'row', picture: Math.max(40, Math.min(left, width * 0.42)), slot };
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
