import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FAKES } from '../test/fake-web-audio.ts';
import { createNoteBox, drawNote } from './notes.ts';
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

describe('the box of notes', () => {
  /** Every sound that is computed becomes one buffer. */
  let made = 0;
  beforeEach(() => {
    vi.useFakeTimers();
    made = 0;
    const Fake = FAKES.AudioBuffer as unknown as new (options: AudioBufferOptions) => AudioBuffer;
    vi.stubGlobal('AudioBuffer', class extends Fake {
      constructor(options: AudioBufferOptions) {
        super(options);
        made++;
      }
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('keeps a note that was played', () => {
    const noteOf = createNoteBox();
    expect(noteOf('keys', 60, 0.1)).toBe(noteOf('keys', 60, 0.1));
    expect(made).toBe(1);
  });

  it('prepares the notes around it, so that the next one has no delay', () => {
    const noteOf = createNoteBox();
    noteOf('woodblock', 60, 0.1);
    vi.runAllTimers();
    expect(made).toBe(25);
    noteOf('woodblock', 64, 0.1);
    noteOf('woodblock', 48, 0.1);
    expect(made).toBe(25);
  });

  it('only completes a note that is asked for while it is prepared', () => {
    const noteOf = createNoteBox();
    noteOf('woodblock', 60, 0.1);
    // The nearest one is in work, and nothing of it is done yet.
    noteOf('woodblock', 61, 0.1);
    expect(made).toBe(2);
    vi.runAllTimers();
    expect(made).toBe(25);
  });

  it('stays inside of what a loudspeaker can play', () => {
    const noteOf = createNoteBox();
    noteOf('woodblock', 36, 0.1);
    vi.runAllTimers();
    expect(made).toBe(13);
  });
});
