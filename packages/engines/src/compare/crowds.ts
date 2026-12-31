// Numbers that go through a door: two by two, or with one that is left alone.
import type { Rng } from '@zero1/core';
import type { Height } from './sides.ts';

export type Door = 'even' | 'odd';
export const DOORS: readonly Door[] = ['even', 'odd'];

export interface EvenRound {
  mode: 'even';
  numbers: number[];
  /** What waits in front of the doors, one picture for each number. Null: vinyl balls. */
  pictureIds: (string | null)[];
  /** As many things as the number says, or only the number. */
  hasThings: boolean;
  seed: number;
}

export interface EvenLevel {
  max: Height;
  dots: boolean;
  numbers: number;
}

export const doorOf = (number: number): Door => (number % 2 === 0 ? 'even' : 'odd');

/** A number with the wanted last digit. High ones have other digits that lead astray, such as 358 or 742. */
function numberFor(rng: Rng, max: Height, door: Door, progress: number): number {
  const odd = door === 'odd' ? 1 : 0;
  if (max === 10) {
    const last = progress < 0.4 ? 3 : 5;
    return 2 * rng.int(odd ? 0 : 1, odd ? last - 1 : last) + odd;
  }
  const unit = 2 * rng.int(0, 4) + odd;
  if (max === 20) return rng.pick([unit || 10, 10 + unit]);
  const against = 2 * rng.int(odd ? 1 : 0, 4) + 1 - odd;
  if (max === 100) return 10 * (progress < 0.4 ? rng.int(1, 9) : against || 2) + unit;
  return 100 * rng.int(1, 9) + 10 * against + unit;
}

export function planCrowds(rng: Rng, { max, dots, numbers: size }: EvenLevel, pictures: readonly string[], count: number): EvenRound[] {
  const shelf = rng.shuffle(pictures);
  return Array.from({ length: count }, (_, i) => {
    const progress = count > 1 ? i / (count - 1) : 0;
    // As many for one door as for the other, and one more somewhere when it does not work out.
    const first = rng.int(0, 1);
    const doors = rng.shuffle(Array.from({ length: size }, (_, k) => DOORS[(k + first) % 2]));
    const numbers: number[] = [];
    for (const door of doors) {
      let number = numberFor(rng, max, door, progress);
      // The fifth try takes any number of the level, and up to 10 there may be none left.
      for (let tries = 0; tries < 40 && numbers.includes(number); tries++) number = numberFor(rng, max, door, tries < 5 ? progress : 1);
      numbers.push(number);
    }
    return {
      mode: 'even',
      numbers,
      pictureIds: numbers.map((_, k) => (shelf.length === 0 ? null : shelf[(i * size + k) % shelf.length])),
      hasThings: dots && max <= 20,
      seed: rng.int(1, 2 ** 31 - 1),
    };
  });
}
