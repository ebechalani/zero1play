import type { Samples } from './tone.ts';

/*
 * Loudness the way broadcasters measure it (ITU-R BS.1770): the signal is
 * filtered like the ear hears it, then averaged. The unit is LUFS.
 */

interface Biquad {
  b: [number, number, number];
  a: [number, number];
}

function earFilters(rate: number): Biquad[] {
  const shelf = Math.tan((Math.PI * 1681.974450955533) / rate);
  const q = 0.7071752369554196;
  const high = 10 ** (3.999843853973347 / 20);
  const middle = high ** 0.4996667741545416;
  const n = 1 + shelf / q + shelf * shelf;
  const cut = Math.tan((Math.PI * 38.13547087602444) / rate);
  const cutQ = 0.5003270373238773;
  const m = 1 + cut / cutQ + cut * cut;
  return [
    {
      b: [(high + (middle * shelf) / q + shelf * shelf) / n, (2 * (shelf * shelf - high)) / n, (high - (middle * shelf) / q + shelf * shelf) / n],
      a: [(2 * (shelf * shelf - 1)) / n, (1 - shelf / q + shelf * shelf) / n],
    },
    { b: [1, -2, 1], a: [(2 * (cut * cut - 1)) / m, (1 - cut / cutQ + cut * cut) / m] },
  ];
}

/** Energy of the ear-filtered signal in steps of 10 milliseconds, all channels together. */
function energy(channels: readonly Samples[], rate: number): Float64Array {
  const step = Math.round(rate / 100);
  const out = new Float64Array(Math.ceil(channels[0].length / step));
  const [shelf, cut] = earFilters(rate);
  for (const samples of channels) {
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    let z1 = 0;
    let z2 = 0;
    for (let k = 0; k < out.length; k++) {
      let sum = out[k];
      const end = Math.min(samples.length, (k + 1) * step);
      for (let i = k * step; i < end; i++) {
        const x = samples[i];
        const y = shelf.b[0] * x + shelf.b[1] * x1 + shelf.b[2] * x2 - shelf.a[0] * y1 - shelf.a[1] * y2;
        const z = cut.b[0] * y + cut.b[1] * y1 + cut.b[2] * y2 - cut.a[0] * z1 - cut.a[1] * z2;
        x2 = x1;
        x1 = x;
        y2 = y1;
        y1 = y;
        z2 = z1;
        z1 = z;
        sum += (z * z) / step;
      }
      out[k] = sum;
    }
  }
  return out;
}

const toLufs = (power: number) => (power > 0 ? -0.691 + 10 * Math.log10(power) : -Infinity);

/** Average over every window of this many seconds, in steps of 10 milliseconds. */
function windows(channels: readonly Samples[], rate: number, seconds: number): number[] {
  const steps = energy(channels, rate);
  const size = Math.round(seconds * 100);
  const out: number[] = [];
  let sum = 0;
  for (let i = 0; i < Math.max(steps.length, size); i++) {
    sum += steps[i] ?? 0;
    if (i >= size) sum -= steps[i - size] ?? 0;
    if (i >= size - 1) out.push(Math.max(0, sum) / size);
  }
  return out;
}

/** How loud a short sound seems: its loudest fifth of a second, which is how long the ear listens before it decides. */
export function impactLoudness(channels: readonly Samples[], rate: number): number {
  return toLufs(Math.max(...windows(channels, rate, 0.2)));
}

/** Average loudness of a longer piece. Pauses do not count, as in the standard. */
export function averageLoudness(channels: readonly Samples[], rate: number): number {
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const blocks = windows(channels, rate, 0.4).filter((power) => toLufs(power) > -70);
  if (blocks.length === 0) return -Infinity;
  const gate = toLufs(mean(blocks)) - 10;
  return toLufs(mean(blocks.filter((power) => toLufs(power) > gate)));
}

export function peak(channels: readonly Samples[]): number {
  let highest = 0;
  for (const samples of channels) for (let i = 0; i < samples.length; i++) highest = Math.max(highest, Math.abs(samples[i]));
  return highest;
}

export const toGain = (decibels: number) => 10 ** (decibels / 20);
