import { describe, expect, it } from 'vitest';
import { toHz } from '../music/theory.ts';
import { peak } from './loudness.ts';
import { findClicks, partials, spectrumOf } from './measure.ts';
import { TIMBRES, type TimbreName } from './timbres.ts';
import { envelope, slide, stretch, strike, tremble } from './tone.ts';

const RATE = 24_000;
const names = Object.keys(TIMBRES) as TimbreName[];
/** These make a noise instead of a note. */
const NOISES: TimbreName[] = ['shaker', 'handdrum'];

function play(name: TimbreName, pitch: number, seconds = 0.6, force = 0.8) {
  const { play: sing, release } = TIMBRES[name];
  const out = new Float32Array(Math.round((seconds + release) * RATE));
  const length = sing(out, RATE, pitch, seconds, force);
  return { out, length };
}

describe.each(names)('%s', (name) => {
  it('begins and ends in silence, without a click', () => {
    for (const [pitch, seconds] of [[48, 0.6], [72, 0.6], [84, 0.12]]) {
      const { out, length } = play(name, pitch, seconds);
      expect(length).toBeGreaterThan(0);
      expect(length).toBeLessThanOrEqual(out.length);
      expect(out.every(Number.isFinite)).toBe(true);
      expect(Math.abs(out[0])).toBeLessThan(0.001);
      expect(Math.abs(out[length - 1])).toBeLessThan(0.002);
      expect(findClicks(out, RATE)).toEqual([]);
    }
  });
  it('is louder when played harder', () => {
    expect(peak([play(name, 67, 0.5, 0.9).out])).toBeGreaterThan(1.3 * peak([play(name, 67, 0.5, 0.45).out]));
  });
  if (NOISES.includes(name)) return;
  it('plays the note it is asked for', () => {
    // A woodblock is over so soon that its pitch is a matter of taste.
    const [size, tolerance] = ['tick', 'woodblock', 'tok'].includes(name) ? [2048, 0.7] : [8192, 0.25];
    for (const pitch of [67, 79]) {
      const { out } = play(name, pitch, 0.6);
      const found = partials(spectrumOf(out, RATE, size, { from: 0, to: size / RATE }), 26);
      const nearest = Math.min(...found.map(({ hz }) => Math.abs(12 * Math.log2(hz / toHz(pitch)))));
      expect(nearest).toBeLessThan(tolerance);
      // Nothing louder below it, or the ear would take that for the note.
      expect(found[0].hz).toBeGreaterThan(toHz(pitch) * 0.95);
    }
  });
});

describe('raw material', () => {
  it('strikes tones that fade by 60 dB in the given time', () => {
    const out = new Float32Array(RATE);
    strike(out, RATE, 500, [[1, 1, 0.5]]);
    const around = (seconds: number) => peak([out.subarray(seconds * RATE, seconds * RATE + 100)]);
    expect(around(0)).toBeCloseTo(1, 1);
    expect(20 * Math.log10(around(0.25))).toBeCloseTo(-30, 0);
  });
  it('leaves out tones that no loudspeaker could play', () => {
    const out = new Float32Array(1000);
    expect(strike(out, RATE, 11_500, [[1, 1, 1]])).toBe(0);
    expect(out.every((value) => value === 0)).toBe(true);
  });
  it('slides from one pitch to another', () => {
    const out = new Float32Array(RATE);
    slide(out, RATE, 300, 900, 0.5, 3);
    const strongest = (from: number) => partials(spectrumOf(out, RATE, 2048, { from, to: from + 2048 / RATE }), 3)[0].hz;
    expect(strongest(0)).toBeLessThan(400);
    expect(strongest(0.6)).toBeCloseTo(900, -2);
  });
  it('lets a long tone swell evenly until its end', () => {
    const out = new Float32Array(10 * RATE).fill(1);
    tremble(out, RATE, 4, 0.3);
    for (const second of [0, 5, 9.75]) expect(out[second * RATE]).toBeCloseTo(1, 5);
    for (const second of [0.125, 5.125, 9.875]) expect(out[second * RATE]).toBeCloseTo(0.7, 5);
  });
  it('stretches half a sound to its full length', () => {
    const out = Float32Array.of(1, 3, 5, 0, 0, 0);
    stretch(out);
    expect([...out]).toEqual([1, 2, 3, 4, 5, 5]);
  });
  it('shapes the beginning and the end, even when there is no time for both', () => {
    const out = new Float32Array(100).fill(1);
    envelope(out, 1000, 0.02, 0.05, 0.03);
    expect(out[0]).toBe(0);
    expect(out[30]).toBe(1);
    expect(out[65]).toBeCloseTo(0.5, 1);
    expect(out[85]).toBe(0);
    const short = new Float32Array(10).fill(1);
    envelope(short, 1000, 0.02, 0.005, 0.03);
    expect(short.every((value) => value >= 0 && value <= 1)).toBe(true);
  });
});
