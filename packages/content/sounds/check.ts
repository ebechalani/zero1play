import { averageLoudness, peak } from '@zero1/audio/synth/loudness.ts';
import { silences, toDecibels } from '@zero1/audio/synth/measure.ts';
import type { Samples } from '@zero1/audio/synth/tone.ts';
import { LONGEST, LOUDEST_PEAK, LOUDNESS } from './finish.ts';
import { filtered } from './workshop.ts';

/** Knocks and ticks are over before they can become as loud as a horn. */
const SOFTEST = LOUDNESS - 3.5;

/** What is left of the loudness, in decibels, on the small loudspeaker of a tablet, which cannot play low tones. */
export function lostOnTablet(samples: Samples, rate: number): number {
  const small = filtered(filtered(samples.slice(), rate, 'high', 400), rate, 'high', 400);
  return averageLoudness([samples], rate) - averageLoudness([small], rate);
}

/** Technical faults of a finished sound. Whether it is a good one, only people can tell. */
export function problemsOf(samples: Samples, rate: number): string[] {
  const problems: string[] = [];
  const say = (wrong: boolean, text: string) => wrong && problems.push(text);
  const seconds = samples.length / rate;
  const loudness = averageLoudness([samples], rate);
  const offset = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  say(!samples.every(Number.isFinite), 'contains broken numbers');
  say(seconds < 0.6 || seconds > LONGEST + 0.001, `lasts ${seconds.toFixed(2)} seconds`);
  say(loudness < SOFTEST || loudness > LOUDNESS + 0.3, `has ${loudness.toFixed(1)} LUFS`);
  say(peak([samples]) > LOUDEST_PEAK + 0.001, `reaches ${peak([samples]).toFixed(2)}`);
  say(Math.abs(offset) > 0.002, 'does not swing around zero');
  // A sound that starts or stops in the middle of a swing clicks.
  say(peak([samples.subarray(0, Math.round(0.02 * rate))]) > 0.002, 'has no silence before it');
  say(peak([samples.subarray(-4)]) > 0.001, 'ends abruptly');
  say(lostOnTablet(samples, rate) > 5, `loses ${lostOnTablet(samples, rate).toFixed(1)} dB on a tablet`);
  // More than half a second of silence sounds as if it were over.
  say(silences([samples], rate, 0.6, toDecibels(peak([samples])) - 50).length > 0, 'has a long gap');
  return problems;
}
