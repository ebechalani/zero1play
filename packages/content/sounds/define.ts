import type { Samples } from '@zero1/audio/synth/tone.ts';

/** The sound a thing makes. The id is the id of its picture in the library. */
export interface Sound {
  id: string;
  /** Samples per second. 32000 for things that hiss, click or ring brightly, 22050 is enough for all others. */
  rate: 22_050 | 32_000;
  make(rate: number): Samples;
}
