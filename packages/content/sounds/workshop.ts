/*
 * Tools for building the sounds of real things. The app's own effects have to be ready
 * at once; here nobody waits, so a sound can be as complicated as the thing itself:
 * strings that are a little too stiff, air that rushes, metal that splits into two notes.
 */
import { createRoom } from '@zero1/audio/synth/room.ts';
import { strike, type Samples } from '@zero1/audio/synth/tone.ts';

/** Something that changes while a sound lasts: a pitch, a strength, the size of a mouth. */
export type Curve = (seconds: number) => number;

export const blank = (seconds: number, rate: number): Samples => new Float32Array(Math.round(seconds * rate));
export const mixed = (a: number, b: number, share: number) => a + (b - a) * share;
export const clamped = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
/** From 0 to 1 while `value` moves from `from` to `to`, gently at both ends. */
export function ramp(value: number, from: number, to: number): number {
  const x = clamped((value - from) / (to - from));
  return x * x * (3 - 2 * x);
}

/** Glides from point to point. Every point is a time in seconds and a value. */
export function curve(...points: readonly [seconds: number, value: number][]): Curve {
  return (t) => {
    const next = points.findIndex(([time]) => time > t);
    if (next < 0) return points[points.length - 1][1];
    if (next === 0) return points[0][1];
    const [[from, a], [to, b]] = [points[next - 1], points[next]];
    return mixed(a, b, ramp(t, from, to));
  };
}

/** Fades by 60 dB in this many seconds, the way things ring out. */
export const fading = (seconds: number): Curve => (t) => (t < 0 ? 0 : 10 ** ((-3 * t) / seconds));

/** Chance that falls the same way every time. */
export function dice(seed: number): (low?: number, high?: number) => number {
  let state = seed | 0;
  return (low = 0, high = 1) => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return low + (high - low) * (((x ^ (x >>> 14)) >>> 0) / 2 ** 32);
  };
}

/** Never quite steady: wanders between -1 and 1, changing its mind this many times per second. */
export function wandering(seed: number, perSecond: number): Curve {
  const roll = dice(seed);
  const places = Array.from({ length: 256 }, () => roll(-1, 1));
  return (t) => {
    const at = Math.max(0, t * perSecond);
    const place = Math.floor(at);
    return mixed(places[place % 256], places[(place + 1) % 256], ramp(at, place, place + 1));
  };
}

/** Adds a part to a sound, `at` seconds after its beginning. */
export function add(out: Samples, part: Samples, rate: number, at = 0, level = 1): void {
  const start = Math.round(at * rate);
  for (let i = Math.max(0, -start); i < part.length && start + i < out.length; i++) out[start + i] += part[i] * level;
}

/** Multiplies a sound by a curve. */
export function shaped(samples: Samples, rate: number, level: Curve): Samples {
  for (let i = 0; i < samples.length; i++) samples[i] *= level(i / rate);
  return samples;
}

/** Rushing air, or anything that has no pitch at all. */
export function noise(seconds: number, rate: number, seed: number): Samples {
  const roll = dice(seed);
  return blank(seconds, rate).map(() => roll(-1, 1));
}

export type Pass = 'low' | 'high' | 'band';
/** Lets only low, only high or only certain tones through. The place may move. `focus` makes it narrower, or lets the edge ring. */
export function filtered(samples: Samples, rate: number, pass: Pass, hz: number | Curve, focus = 0.71): Samples {
  const place = typeof hz === 'number' ? () => hz : hz;
  const width = 1 / focus;
  let [g, share, first, second] = [0, 0, 0, 0];
  for (let i = 0; i < samples.length; i++) {
    if (i % 16 === 0) {
      g = Math.tan(Math.PI * clamped(place(i / rate) / rate, 0.0001, 0.48));
      share = 1 / (1 + g * (g + width));
    }
    const input = samples[i];
    const band = share * (first + g * (input - second));
    const low = second + g * band;
    first = 2 * band - first;
    second = 2 * low - second;
    samples[i] = pass === 'low' ? low : pass === 'band' ? band * width : input - width * band - low;
  }
  return samples;
}

export type Resonance = readonly [hz: number | Curve, level: number, focus: number];
/** Sends a sound through a hollow thing that answers to certain tones: a wooden box, a pipe, a throat. */
export function through(samples: Samples, rate: number, resonances: readonly Resonance[], direct = 0): Samples {
  const out = samples.map((value) => value * direct);
  for (const [hz, level, focus] of resonances) add(out, filtered(samples.slice(), rate, 'band', hz, focus), rate, 0, level);
  return out;
}

/** Pushes a sound against its limits, which gives it the edge of something played or running at full power. */
export const driven = (samples: Samples, power: number): Samples => samples.map((value) => Math.tanh(value * power) / Math.tanh(power));

/** A tone of a thing that is hit: where it lies, its strength, and the seconds it takes to fade by 60 dB. */
export type Mode = readonly [hz: number, gain: number, fade: number];
/** Adds the knock of something small and hard: its own tones and, as strong as `contact`, the moment of the touch. */
export function knock(out: Samples, rate: number, at: number, modes: readonly Mode[], contact: number, level: number, seed: number): void {
  strike(out.subarray(Math.round(at * rate)), rate, 1, modes, level);
  add(out, filtered(shaped(noise(0.015, rate, seed), rate, fading(0.009)), rate, 'high', 1800), rate, at, contact * level);
}

export interface Voice {
  /** Pitch in hertz. */
  hz: Curve;
  seconds: number;
  /** Strength of harmonic number `k`, which lies at `hz` in this moment. */
  gain(k: number, hz: number, t: number): number;
  harmonics?: number;
  /** Where in its swing harmonic `k` begins, 0 to 1. Scattered by default; all the same gives sharp pulses. */
  phase?(k: number): number;
}

/** Adds a tone whose pitch and colour can change at any time: horns, sirens, wings, voices. */
export function sung(out: Samples, rate: number, at: number, { hz, seconds, gain, harmonics = 60, phase = (k) => k * k * 0.11 }: Voice): void {
  const BLOCK = 32;
  const start = Math.round(at * rate);
  const length = Math.min(out.length - start, Math.round(seconds * rate));
  // Harmonics that climb out of the range of the file leave gently.
  const level = (k: number, pitch: number, t: number) => (k * pitch >= 0.48 * rate ? 0 : gain(k, k * pitch, t) * clamped((0.48 - (k * pitch) / rate) / 0.05));
  const levels = Array.from({ length: harmonics + 1 }, (_, k) => (k ? level(k, hz(0), 0) : 0));
  const turns = new Float64Array(BLOCK);
  let turn = 0;
  for (let block = 0; block < length; block += BLOCK) {
    const size = Math.min(BLOCK, length - block);
    const later = (block + BLOCK) / rate;
    const [pitch, next] = [hz(block / rate), hz(later)];
    for (let i = 0; i < size; i++) {
      turns[i] = turn;
      turn += mixed(pitch, next, i / BLOCK) / rate;
    }
    for (let k = 1; k <= harmonics; k++) {
      const [now, then] = [levels[k], level(k, next, later)];
      levels[k] = then;
      if (now === 0 && then === 0) continue;
      const offset = phase(k);
      for (let i = 0; i < size; i++) out[start + block + i] += Math.sin(2 * Math.PI * (turns[i] * k + offset)) * mixed(now, then, i / BLOCK);
    }
  }
}

/** The answer of a room, or of the houses along a street. Only what is left of it on one side: these files have one channel. */
export function inRoom(samples: Samples, rate: number, seconds: number, level: number): Samples {
  const even = new Float32Array(samples.length + (samples.length % 2));
  even.set(samples);
  const answer = { left: new Float32Array(even.length), right: new Float32Array(even.length) };
  createRoom(rate, seconds)(even, answer, 0, even.length, 0);
  add(samples, answer.left, rate, 0, level);
  return samples;
}
