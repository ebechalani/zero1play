import type { Samples } from './tone.ts';

/*
 * Finds out what a sound is like without listening to it. The tests, the scripts
 * that build sounds and tools/audio-check.mjs look through these eyes; the app
 * itself never does.
 */

export const toDecibels = (gain: number) => (gain > 0 ? 20 * Math.log10(gain) : -Infinity);

/** Average level in steps of this many seconds, in decibels below the loudest possible sound. */
export function levels(channels: readonly Samples[], rate: number, step = 0.01): number[] {
  const size = Math.max(1, Math.round(step * rate));
  const out: number[] = [];
  for (let start = 0; start < channels[0].length; start += size) {
    const end = Math.min(channels[0].length, start + size);
    let energy = 0;
    for (const samples of channels) for (let i = start; i < end; i++) energy += samples[i] ** 2;
    out.push(toDecibels(Math.sqrt(energy / (end - start) / channels.length)));
  }
  return out;
}

export interface Span {
  /** In seconds. */
  from: number;
  to: number;
}

/** Stretches of at least `shortest` seconds in which nothing can be heard. */
export function silences(channels: readonly Samples[], rate: number, shortest: number, below = -60): Span[] {
  const step = 0.01;
  const found: Span[] = [];
  let from = -1;
  [...levels(channels, rate, step), 0].forEach((level, i, all) => {
    const quiet = level < below && i < all.length - 1;
    if (quiet && from < 0) from = i;
    if (quiet || from < 0) return;
    if ((i - from) * step >= shortest) found.push({ from: from * step, to: i * step });
    from = -1;
  });
  return found;
}

export interface Click {
  /** In seconds. */
  at: number;
  /** How much more abrupt it is than the sound around it. Noise reaches 5. */
  size: number;
}

/** Weaker jumps than this are lost in any sound. */
const FAINT = 0.0005;

/**
 * Places where the wave jumps instead of moving, which a loudspeaker turns into a
 * click. The sound is taken to stand between two silences, so one that starts or
 * ends in the middle of a swing is found as well.
 */
export function findClicks(samples: Samples, rate: number, limit = 8): Click[] {
  const reach = Math.round(0.002 * rate);
  const at = (i: number) => samples[i] ?? 0;
  /** How sharply the wave bends at every position, squared and summed up. */
  const bends = new Float64Array(samples.length + 2);
  for (let i = -1; i <= samples.length; i++) bends[i + 1] = at(i + 1) - 2 * at(i) + at(i - 1);
  const sums = new Float64Array(bends.length + 1);
  for (let i = 0; i < bends.length; i++) sums[i + 1] = sums[i] + bends[i] ** 2;
  const usual = (from: number, to: number) => {
    const [a, b] = [Math.max(0, from), Math.min(bends.length, to)];
    return a < b ? Math.sqrt(Math.max(0, sums[b] - sums[a]) / (b - a)) : 0;
  };

  const found: Click[] = [];
  for (let i = 0; i < bends.length; i++) {
    const bend = Math.abs(bends[i]);
    if (bend < FAINT * limit) continue;
    const size = bend / Math.max(FAINT, usual(i - reach - 2, i - 2), usual(i + 3, i + reach + 3));
    if (size < limit) continue;
    const last = found.at(-1);
    const seconds = Math.max(0, i - 1) / rate;
    if (last && seconds - last.at < 0.003) last.size = Math.max(last.size, size);
    else found.push({ at: seconds, size });
  }
  return found;
}

/** Strength of every frequency, as the squared amplitude of a sine wave. `bins[k]` stands for `k * width` hertz. */
export interface Spectrum {
  bins: Float64Array;
  width: number;
}

/** The average spectrum of a sound, or of a part of it. A larger `size` separates tones that lie closer together. */
export function spectrumOf(samples: Samples, rate: number, size = 8192, span: Span = { from: 0, to: samples.length / rate }): Spectrum {
  const [from, to] = [Math.round(span.from * rate), Math.min(samples.length, Math.round(span.to * rate))];
  const bins = new Float64Array(size / 2);
  let count = 0;
  for (let start = from; count === 0 || start + size <= to; start += size / 2) {
    const re = new Float64Array(size);
    const im = new Float64Array(size);
    // A Hann window, so that tones do not smear over their neighbours. It halves every amplitude.
    for (let i = 0; i < size && start + i < to; i++) re[i] = samples[start + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
    transform(re, im);
    for (let k = 0; k < bins.length; k++) bins[k] += (re[k] ** 2 + im[k] ** 2) * (4 / size) ** 2;
    count++;
  }
  return { bins: bins.map((value) => value / count), width: rate / size };
}

/** The fast Fourier transform, in place. The length is a power of two. */
function transform(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const angle = (-2 * Math.PI) / size;
    for (let k = 0; k < size / 2; k++) {
      const [c, s] = [Math.cos(angle * k), Math.sin(angle * k)];
      for (let i = k; i < n; i += size) {
        const j = i + size / 2;
        const x = re[j] * c - im[j] * s;
        const y = re[j] * s + im[j] * c;
        re[j] = re[i] - x;
        im[j] = im[i] - y;
        re[i] += x;
        im[i] += y;
      }
    }
  }
}

/** Share of the energy between two frequencies, 0 to 1. */
export function share({ bins, width }: Spectrum, low: number, high: number): number {
  let inside = 0;
  let all = 0;
  bins.forEach((value, k) => {
    all += value;
    if (k * width >= low && k * width < high) inside += value;
  });
  return all > 0 ? inside / all : 0;
}

/** Where the middle of the energy lies, in hertz: low is dull, high is bright. */
export function brightness({ bins, width }: Spectrum): number {
  let weighted = 0;
  let all = 0;
  bins.forEach((value, k) => {
    all += value;
    weighted += value * k * width;
  });
  return all > 0 ? weighted / all : 0;
}

export interface Partial {
  hz: number;
  /** Compared with the strongest one. */
  decibels: number;
}

/** The tones a sound is made of, from low to high: everything that stands out and is not `depth` decibels weaker than the strongest. */
export function partials({ bins, width }: Spectrum, depth = 40): Partial[] {
  const strongest = Math.max(...bins);
  const floor = strongest * 10 ** (-depth / 10);
  const out: Partial[] = [];
  for (let k = 2; k < bins.length - 2; k++) {
    const value = bins[k];
    if (value < floor || value < bins[k - 1] || value <= bins[k + 1] || value < 4 * Math.max(bins[k - 2], bins[k + 2]) * 0.5) continue;
    // The true peak lies between two bins. A parabola through three points finds it.
    const [a, b, c] = [bins[k - 1], value, bins[k + 1]].map((power) => Math.log(power + 1e-30));
    const shift = (a - c) / (2 * (a - 2 * b + c)) || 0;
    out.push({ hz: (k + shift) * width, decibels: 10 * Math.log10(value / strongest) });
  }
  return out;
}

/** How often per second the level swells: the beat of a rotor, the clatter of a train. 0 when nothing repeats. */
export function pulseOf(channels: readonly Samples[], rate: number, slowest = 0.5, fastest = 60): number {
  const step = 0.004;
  const curve = levels(channels, rate, step).map((level) => 10 ** (Math.max(-80, level) / 20));
  const mean = curve.reduce((sum, value) => sum + value, 0) / curve.length;
  const swing = curve.map((value) => value - mean);
  // A steady tone ripples a little too, because it does not fit into the steps.
  if (Math.sqrt(swing.reduce((sum, value) => sum + value * value, 0) / swing.length) < 0.05 * mean) return 0;
  const similarity = (lag: number) => {
    let sum = 0;
    let own = 0;
    let other = 0;
    for (let i = 0; i + lag < swing.length; i++) {
      sum += swing[i] * swing[i + lag];
      own += swing[i] ** 2;
      other += swing[i + lag] ** 2;
    }
    return sum / Math.sqrt(own * other || 1);
  };
  const [first, last] = [Math.max(2, Math.round(1 / fastest / step)), Math.min(swing.length >> 1, Math.round(1 / slowest / step))];
  const values = Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => similarity(first + i));
  const best = Math.max(...values);
  if (!(best > 0.25)) return 0;
  // The first peak that is nearly as good as the best one. Later ones are its multiples.
  const place = values.findIndex((value, i) => value > best * 0.85 && value >= (values[i - 1] ?? -1) && value >= (values[i + 1] ?? -1));
  return place < 0 ? 0 : 1 / ((first + place) * step);
}
