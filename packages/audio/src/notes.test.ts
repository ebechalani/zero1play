import { describe, expect, it } from 'vitest';
import { drawNote } from './notes.ts';
import { impactLoudness, peak } from './synth/loudness.ts';
import { TIMBRES } from './synth/timbres.ts';
import type { Instrument } from './types.ts';
import { finish } from './work.ts';

const RATE = 24_000;
const INSTRUMENTS: Instrument[] = ['keys', 'marimba', 'xylophone', 'harp', 'flute', 'trumpet', 'woodblock', 'handdrum'];

describe.each(INSTRUMENTS)('a note of the %s', (instrument) => {
  it.each([48, 60, 84])('is as loud as the others, and starts and ends in silence (%i)', (pitch) => {
    const { left, right } = finish(drawNote(instrument, pitch, 0.5, RATE));
    expect(impactLoudness([left, right], RATE)).toBeGreaterThan(-25);
    expect(impactLoudness([left, right], RATE)).toBeLessThan(-15);
    expect(peak([left, right])).toBeLessThanOrEqual(0.76);
    expect(Math.abs(left[0])).toBeLessThan(0.05);
    expect(Math.abs(left.at(-1)!)).toBeLessThan(0.001);
  });
});

it('sounds longer when the key is held longer', () => {
  const length = (seconds: number) => finish(drawNote('flute', 60, seconds, RATE)).left.length;
  expect(length(1)).toBeGreaterThan(length(0.2) * 2);
  expect(Object.keys(TIMBRES).length).toBeGreaterThan(INSTRUMENTS.length);
});
