/*
 * The raw material of every sound in the app, in plain functions that fill
 * arrays. Sounds are computed once and then played as buffers. That keeps the
 * audio thread idle, and lets tests measure what children will hear.
 */

export type Samples = Float32Array<ArrayBuffer>;

/** Samples per second. Soft, round sounds have nothing to say above 12 kHz, and this is half the work of 48 kHz. */
export const SAMPLE_RATE = 24_000;

/** One sine wave inside a tone: a multiple of its pitch, its strength, and the seconds it takes to fade by 60 dB. */
export type Overtone = readonly [ratio: number, gain: number, fade: number];

/** Nothing above this many hertz is worth computing for soft, round sounds. */
const CEILING = 11_000;

/**
 * Adds a struck or plucked tone: a handful of sine waves that fade at their own
 * speed. Bars, bells, tines and strings differ only in these numbers. Returns how
 * many samples it takes until nothing is left to hear.
 */
export function strike(out: Samples, rate: number, hz: number, overtones: readonly Overtone[], level = 1): number {
  let longest = 0;
  for (const [ratio, gain, fade] of overtones) {
    const pitch = hz * ratio;
    const strength = gain * level;
    if (pitch > CEILING || strength <= 0) continue;
    // A fading sine wave follows from its two previous values, which is far cheaper than Math.sin.
    const turn = (2 * Math.PI * pitch) / rate;
    const decay = 10 ** (-3 / (fade * rate));
    const a = 2 * decay * Math.cos(turn);
    const b = decay * decay;
    let value = 0;
    let before = (-strength * Math.sin(turn)) / decay;
    // Weak overtones drop below hearing sooner.
    const end = Math.min(out.length, Math.ceil(fade * rate * (1.1 + Math.log10(gain) / 3)));
    for (let i = 0; i < end; i++) {
      out[i] += value;
      const next = a * value - b * before;
      before = value;
      value = next;
    }
    longest = Math.max(longest, end);
  }
  return longest;
}

/** Lets a tone swell and shrink again, `hz` times a second. `depth` 1 would reach silence. */
export function tremble(out: Samples, rate: number, hz: number, depth: number): void {
  const a = 2 * Math.cos((2 * Math.PI * hz) / rate);
  let value = 1;
  let before = a / 2;
  for (let i = 0; i < out.length; i++) {
    out[i] *= 1 - (depth * (1 - value)) / 2;
    const next = a * value - before;
    before = value;
    value = next;
  }
}

/** Adds a sine wave that slides from one pitch to another while it fades: bubbles and drums. Returns its length in samples. */
export function slide(out: Samples, rate: number, from: number, to: number, seconds: number, fade: number, level = 1): number {
  const decay = 10 ** (-3 / (fade * rate));
  const steps = Math.round(seconds * rate);
  const bend = (to / from) ** (1 / steps);
  let step = (2 * Math.PI * from) / rate;
  let phase = 0;
  let gain = level;
  const end = Math.min(out.length, Math.ceil(fade * rate * 1.1));
  for (let i = 0; i < end; i++) {
    out[i] += Math.sin(phase) * gain;
    phase += step;
    gain *= decay;
    if (i < steps) step *= bend;
  }
  return end;
}

const TABLE_SIZE = 2048;
/** One cycle of a wave made of these harmonics, for tones that last. */
export function wave(harmonics: readonly number[]): Samples {
  const table = new Float32Array(TABLE_SIZE + 1);
  const total = harmonics.reduce((sum, gain) => sum + gain, 0);
  for (let i = 0; i <= TABLE_SIZE; i++) {
    let value = 0;
    // Shifted phases keep the peaks of the harmonics apart, which leaves more headroom.
    harmonics.forEach((gain, k) => (value += gain * Math.sin((2 * Math.PI * (k + 1) * i) / TABLE_SIZE + k * k * 0.7)));
    table[i] = value / total;
  }
  return table;
}

export interface Vibrato {
  hz: number;
  cents: number;
  /** Seconds before it starts to swing. */
  delay: number;
}

/** Adds a steady tone. Shape it afterwards with `envelope`. */
export function sing(out: Samples, rate: number, hz: number, table: Samples, level: number, start: number, vibrato?: Vibrato): void {
  const step = (hz * TABLE_SIZE) / rate;
  const depth = vibrato ? 2 ** (vibrato.cents / 1200) - 1 : 0;
  const swing = vibrato ? (2 * Math.PI * vibrato.hz) / rate : 0;
  const onset = vibrato ? Math.max(1, 2 * vibrato.delay * rate) : 1;
  let phase = start * TABLE_SIZE;
  // Vibrato is slow, so it is enough to follow it in small blocks.
  for (let block = 0; block < out.length; block += 32) {
    const speed = depth > 0 ? step * (1 + depth * Math.min(1, block / onset) ** 2 * Math.sin(swing * block)) : step;
    const end = Math.min(out.length, block + 32);
    for (let i = block; i < end; i++) {
      const whole = phase | 0;
      const index = whole & (TABLE_SIZE - 1);
      const value = table[index];
      out[i] += (value + (table[index + 1] - value) * (phase - whole)) * level;
      phase += speed;
    }
  }
}

/** The same noise every time, so that a sound can be measured and tested. */
const NOISE = (() => {
  const noise = new Float32Array(1 << 16);
  let seed = 22222;
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    noise[i] = seed / 2 ** 31;
  }
  return noise;
})();

export interface Breath {
  /** Centre of the noise in hertz, at the start and at the end. */
  from: number;
  to: number;
  /** Higher is closer to a tone. 0.7 is wide open. */
  focus: number;
  level: number;
  /** Where in the noise to start. Different numbers sound a little different. */
  offset?: number;
}

/** Adds noise around a pitch: air, seeds in a shaker, the touch of a mallet. */
export function breathe(out: Samples, rate: number, { from, to, focus, level, offset = 0 }: Breath): void {
  let low = 0;
  let band = 0;
  let g = 0;
  let damping = 0;
  for (let i = 0; i < out.length; i++) {
    if ((i & 31) === 0) {
      g = Math.tan((Math.PI * Math.min(rate * 0.45, from * (to / from) ** (i / out.length))) / rate);
      damping = 1 / (1 + g * (g + 1 / focus));
    }
    const input = NOISE[(i + offset) & (NOISE.length - 1)];
    const high = (input - low - (g + 1 / focus) * band) * damping;
    const middle = band + g * high;
    const bottom = low + g * middle;
    band = middle + g * high;
    low = bottom + g * middle;
    out[i] += (middle / focus) * level;
  }
}

/** Stretches the first half of the array to its full length. Dull sounds can be computed at half the rate. */
export function stretch(out: Samples): void {
  const half = out.length >> 1;
  for (let i = half - 1; i >= 0; i--) {
    out[2 * i + 1] = (out[i] + out[Math.min(i + 1, half - 1)]) / 2;
    out[2 * i] = out[i];
  }
}

const smooth = (x: number) => x * x * (3 - 2 * x);

/** Fades in, holds, and fades out after `hold` seconds. Sounds that begin and end at zero never click. */
export function envelope(out: Samples, rate: number, attack: number, hold: number, release: number): void {
  const rise = Math.min(out.length, Math.round(attack * rate));
  for (let i = 0; i < rise; i++) out[i] *= smooth(i / rise);
  const start = Math.min(out.length, Math.max(rise, Math.round(hold * rate)));
  const fall = Math.min(out.length - start, Math.round(release * rate));
  for (let i = 0; i < fall; i++) out[start + i] *= smooth(1 - i / fall);
  out.fill(0, start + fall);
}
