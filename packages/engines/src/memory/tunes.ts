// What can be heard when there is no recording: every instrument with the same little tune, or one
// instrument with many tunes.
import type { Rng } from '@zero1/core';

/** All of them have a picture in `kit/music`. */
export const INSTRUMENTS = ['keys', 'xylophone', 'flute', 'trumpet', 'harp', 'handdrum'] as const;
export type TuneInstrument = (typeof INSTRUMENTS)[number];

export interface Tune {
  instrument: TuneInstrument;
  /** Steps on the ladder of five notes, 0 is the lowest. */
  steps: readonly number[];
  /** What the open card shows: who plays, or how the tune goes up and down. */
  shows: 'instrument' | 'steps';
}

/** Five notes that always sound well together. */
export const LADDER = [60, 62, 64, 67, 72] as const;

/** Every line is easy to tell from the others, with the ear and with the eye. */
export const TUNES: readonly (readonly number[])[] = [
  [0, 2, 4], [4, 2, 0], [0, 4, 0], [4, 0, 4], [2, 2, 2], [0, 0, 4], [4, 4, 0], [4, 0], [0, 4, 0, 4], [0, 0, 0, 0], [0, 4], [4, 0, 0, 4],
];
const SAME: readonly number[] = [0, 2, 3];
/** A drum has no tune of its own, so it does not play melodies. */
const SINGERS = INSTRUMENTS.filter((one) => one !== 'handdrum');

/** All instruments, and then tunes when somebody wants more pairs than there are instruments. */
export function instrumentsFor(rng: Rng, count: number): Tune[] {
  const players = rng.sample(INSTRUMENTS, count).map((instrument): Tune => ({ instrument, steps: SAME, shows: 'instrument' }));
  return [...players, ...tunesFor(rng, count - players.length)];
}

export function tunesFor(rng: Rng, count: number): Tune[] {
  if (count <= 0) return [];
  const instrument = rng.pick(SINGERS);
  return rng.sample(TUNES, count).map((steps) => ({ instrument, steps, shows: 'steps' }));
}
