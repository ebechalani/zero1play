import { averageLoudness, peak, toGain } from '@zero1/audio/synth/loudness.ts';
import { levels } from '@zero1/audio/synth/measure.ts';
import type { Samples } from '@zero1/audio/synth/tone.ts';
import type { Sound } from './define.ts';
import { filtered } from './workshop.ts';

/** The same as in the app, which then has nothing left to correct. */
export const LOUDNESS = -18;
export const LOUDEST_PEAK = 0.89;
/** The app fades every file in for a moment. The silence keeps that away from the stroke of a drum. */
const SILENCE_BEFORE = 0.03;
/** Anything softer than this is not worth its place in the file. */
const AUDIBLE = -52;
const FADE_OUT = 0.12;
/** A guessing game goes on after the sound, so nothing may take longer. */
export const LONGEST = 2.2;

/** The most a peak may be pushed down. More than twice its height would be heard. */
const MOST_ROUNDING = 2;

/** Rounds off single peaks that are in the way of a sound that should be louder. Everything below the knee stays untouched. */
function rounded(samples: Samples): Samples {
  const knee = LOUDEST_PEAK * 0.6;
  const room = LOUDEST_PEAK - knee;
  return samples.map((value) => {
    const over = Math.abs(value) - knee;
    return over <= 0 ? value : Math.sign(value) * (knee + room * Math.tanh(over / room));
  });
}

/** Gets a sound ready for its file: without rumble, with a clean beginning and end, and as loud as all the others. */
export function finished({ make, rate }: Sound): Samples {
  const raw = filtered(make(rate), rate, 'high', 55);
  const loudest = 20 * Math.log10(peak([raw]));
  const steps = levels([raw], rate).map((level) => level > loudest + AUDIBLE);
  const from = Math.max(0, steps.indexOf(true) * 0.01 - 0.005);
  const to = Math.min(raw.length / rate, (steps.lastIndexOf(true) + 1) * 0.01, from + LONGEST - SILENCE_BEFORE);

  const before = Math.round(SILENCE_BEFORE * rate);
  const body = raw.subarray(Math.round(from * rate), Math.round(to * rate));
  const out = new Float32Array(before + body.length);
  out.set(body, before);
  const fade = Math.round(FADE_OUT * rate);
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= Math.sin((Math.PI / 2) * (i / fade)) ** 2;

  const mostGain = (MOST_ROUNDING * LOUDEST_PEAK) / peak([out]);
  let ready: Samples = out;
  // Rounding takes a little loudness away, so it needs a few attempts to get there.
  let gain = 1;
  for (let i = 0; i < 6; i++) {
    gain = Math.min(mostGain, gain * toGain(LOUDNESS - averageLoudness([ready], rate)));
    ready = rounded(out.map((value) => value * gain));
  }
  return ready;
}
