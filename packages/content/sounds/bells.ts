import { strike, type Overtone, type Samples } from '@zero1/audio/synth/tone.ts';
import type { Sound } from './define.ts';
import { add, blank, dice, fading, filtered, inRoom, knock, noise, ramp, shaped, type Mode } from './workshop.ts';

/**
 * Rings a metal dome. Its tones are far from the multiples of a string, and each of them
 * is a pair, because no dome is perfectly round. The beating of these pairs is what makes
 * a bell shimmer.
 */
function ring(out: Samples, rate: number, at: number, hz: number, tones: readonly Overtone[], split: number, level: number): void {
  const part = out.subarray(Math.round(at * rate));
  for (const [ratio, gain, fade] of tones) {
    strike(part, rate, hz * ratio, [[1, 1, fade]], level * gain * 0.62);
    strike(part, rate, hz * ratio * (1 + split), [[1, 1, fade * 0.9]], level * gain * 0.38);
  }
}

/** The short, hard touch of metal on metal. */
function touch(out: Samples, rate: number, at: number, hz: number, level: number, seed: number): void {
  add(out, shaped(filtered(noise(0.012, rate, seed), rate, 'band', hz, 1.2), rate, fading(0.007)), rate, at, level);
}

/** The bell of a hotel desk, pressed twice by somebody who has waited long enough. */
const deskBell: Sound = {
  id: 'desk-bell',
  rate: 32_000,
  make(rate) {
    const out = blank(2.2, rate);
    const dome: Overtone[] = [[1, 1, 3.6], [2.44, 0.5, 1.8], [4.32, 0.22, 0.8], [1.52, 0.05, 0.5]];
    for (const [at, force] of [[0, 1], [0.62, 0.9]] as const) {
      ring(out, rate, at, 2093, dome, 0.0008, 0.5 * force);
      touch(out, rate, at, 5200, 0.8 * force, 7 + at * 100);
      // The button knocks on its foot when it is let go.
      touch(out, rate, at + 0.13, 1700, 0.12, 8 + at * 100);
    }
    return out;
  },
};

/** A thumb pushes the lever of a bicycle bell twice, and two little hammers race around inside. */
const bicycle: Sound = {
  id: 'bicycle',
  rate: 32_000,
  make(rate) {
    const out = blank(2.1, rate);
    const roll = dice(31);
    const dome: Overtone[] = [[1, 0.8, 0.9], [2.36, 0.7, 0.55], [3.9, 0.3, 0.3]];
    for (const start of [0, 0.72]) {
      // The wheel inside starts fast and runs out.
      for (let at = 0, gap = 0.034; at < 0.46; at += gap, gap *= 1.045) {
        const force = (1 - at * 1.1) * roll(0.75, 1.1);
        ring(out, rate, start + at, 2480, dome, 0.002, 0.2 * force);
        touch(out, rate, start + at, 5600, 0.5 * force, Math.round(at * 1000));
      }
    }
    return out;
  },
};

/** Sleigh bells: dozens of small round bells with a loose ball inside, shaken to the best known rhythm of winter. */
const jingleBell: Sound = {
  id: 'jingle-bell',
  rate: 32_000,
  make(rate) {
    const out = blank(2.2, rate);
    const roll = dice(17);
    const bells = Array.from({ length: 22 }, () => ({ hz: roll(3300, 5200), second: roll(1.55, 1.95), third: roll(2.1, 2.6) }));
    const beat = 0.27;
    for (const [place, force] of [[0, 1], [1, 0.85], [2, 1], [4, 1], [5, 0.85], [6, 1]] as const) {
      for (const { hz, second, third } of bells) {
        // The balls do not all arrive at once, and most of them bounce.
        for (const [delay, share] of [[roll(0, 0.035), 1], [roll(0.05, 0.1), 0.4]] as const) {
          const tones: Overtone[] = [[1, 1, 0.34], [second, 0.7, 0.24], [third, 0.45, 0.16]];
          ring(out, rate, place * beat + delay, hz, tones, 0.004, 0.05 * force * share * roll(0.5, 1.2));
        }
      }
      const rush = filtered(noise(0.12, rate, 200 + place), rate, 'high', 6000);
      add(out, shaped(rush, rate, (t) => ramp(t, 0, 0.012) * fading(0.1)(t)), rate, place * beat, 0.12 * force);
    }
    return out;
  },
};

/** Tick, tock: a small wheel is stopped and let go, and the metal case answers, a little lower every other time. */
const clock: Sound = {
  id: 'clock',
  rate: 32_000,
  make(rate) {
    const out = blank(2.1, rate);
    const roll = dice(23);
    const tick: Mode[] = [[2900, 1, 0.055], [4350, 0.65, 0.04], [1760, 0.9, 0.06], [6900, 0.3, 0.025], [840, 0.6, 0.07]];
    const tock: Mode[] = [[2280, 1, 0.055], [3450, 0.55, 0.045], [1330, 1, 0.065], [5300, 0.22, 0.025], [610, 0.75, 0.08]];
    for (let i = 0; i < 6; i++) {
      // What sounds like one tick is three: the wheel is freed, gives a push and is caught again.
      for (const [delay, force] of [[0, 0.3], [0.006, 0.45], [0.0145, 1]] as const) {
        knock(out, rate, i * 0.36 + delay + roll(0, 0.0006), i % 2 ? tock : tick, 0.5, 0.3 * force, 300 + i * 3 + delay * 1000);
      }
    }
    return inRoom(out, rate, 0.25, 0.25);
  },
};

export const bells: Sound[] = [deskBell, bicycle, jingleBell, clock];
