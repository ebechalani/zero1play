import { describe, expect, it } from 'vitest';
import { countingShift, countRate, createCounter } from './counting.ts';
import { drawEffect, tune, versionsOf, wantedLoudness } from './effects.ts';
import { impactLoudness, peak } from './synth/loudness.ts';
import { findClicks, levels, partials, spectrumOf } from './synth/measure.ts';
import { SAMPLE_RATE } from './synth/tone.ts';
import { SFX_NAMES, type SfxName } from './types.ts';
import { finish } from './work.ts';

const draw = (name: SfxName, version = 0, shift = 0) => finish(drawEffect(name, version, shift));

/** Sounds that children hear with every touch must be out of the way quickly. */
const LONGEST: Partial<Record<SfxName, number>> = { tap: 0.4, pick: 0.5, flip: 0.5, step: 0.5, turn: 0.5, drop: 0.8, bump: 0.8, whoosh: 0.8 };

describe.each([...SFX_NAMES])('%s', (name) => {
  const versions = Array.from({ length: versionsOf(name) }, (_, version) => draw(name, version));

  it('is as loud as intended and never too loud', () => {
    for (const { left, right } of versions) {
      expect(Math.abs(impactLoudness([left, right], SAMPLE_RATE) - wantedLoudness(name))).toBeLessThan(0.5);
      expect(peak([left, right])).toBeLessThanOrEqual(0.751);
    }
  });
  it('begins and ends in silence and never clicks', () => {
    for (const { left, right } of versions)
      for (const side of [left, right]) {
        expect(side.every(Number.isFinite)).toBe(true);
        expect(Math.abs(side[0])).toBeLessThan(0.002);
        expect(Math.abs(side.at(-1)!)).toBeLessThan(0.0001);
        expect(findClicks(side, SAMPLE_RATE)).toEqual([]);
      }
  });
  it('answers at once and does not overstay', () => {
    for (const { left, right } of versions) {
      const curve = levels([left, right], SAMPLE_RATE);
      const loudest = Math.max(...curve);
      expect(curve.findIndex((level) => level > loudest - 20)).toBeLessThanOrEqual(4);
      expect(left.length / SAMPLE_RATE).toBeLessThan(LONGEST[name] ?? 2.5);
    }
  });
  it('sounds a little different each time it has versions, and the same for the same version', () => {
    versions.slice(1).forEach(({ left }) => expect(left).not.toEqual(versions[0].left));
    expect(draw(name).left).toEqual(versions[0].left);
  });
});

describe('counting', () => {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  /** The loudest tone of the sound for a number. */
  const noteOf = (index: number) => {
    const { left } = draw('count', 0, countingShift(index));
    const loudest = partials(spectrumOf(left, SAMPLE_RATE, 8192)).reduce((a, b) => (b.decibels > a.decibels ? b : a));
    const pitch = Math.round(69 + 12 * Math.log2(loudest.hz / 440));
    return `${names[pitch % 12]}${Math.floor(pitch / 12) - 1}`;
  };
  it('climbs the scale, two octaves for fifteen things', () => {
    expect(Array.from({ length: 15 }, (_, i) => noteOf(i)).join(' ')).toBe('C5 D5 E5 F5 G5 A5 B5 C6 D6 E6 F6 G6 A6 B6 C7');
  });
  it('stays in the upper octave for long counts, so it never gets shrill', () => {
    const shifts = Array.from({ length: 100 }, (_, i) => countingShift(i));
    expect(Math.max(...shifts)).toBe(24);
    shifts.forEach((shift, i) => i > 0 && expect(shift).not.toBe(shifts[i - 1]));
    expect(countRate(0)).toBe(1);
    expect(countRate(7)).toBe(2);
  });
  it('counts by itself and forgets when asked', () => {
    const counter = createCounter();
    expect([counter.next(), counter.next(), counter.next()]).toEqual([0, 2, 4]);
    counter.restart();
    expect(counter.next()).toBe(0);
  });
});

describe('tune', () => {
  it('keeps shifted notes in C major, close to where they should be', () => {
    for (let pitch = 60; pitch < 84; pitch++)
      for (let shift = -24; shift <= 24; shift++) {
        const tuned = tune(pitch, shift);
        if (shift === 0) expect(tuned).toBe(pitch);
        else {
          expect([0, 2, 4, 5, 7, 9, 11]).toContain(tuned % 12);
          expect(Math.abs(tuned - pitch - shift)).toBeLessThanOrEqual(1);
        }
      }
  });
});
