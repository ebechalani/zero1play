import { createRng, WORLD_IDS } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { TIMBRES } from '../synth/timbres.ts';
import { arrangementFor, MUSIC_TRACKS, type Arrangement } from './arrangement.ts';
import { createComposer, readPattern, type Bar, type Note } from './composer.ts';
import { pitchClass, readChord, rubs, scaleTone } from './theory.ts';

const BARS = 64;
const compose = (track: string, seed: number, bars = BARS): Bar[] => {
  const composer = createComposer(arrangementFor(track), createRng(seed));
  return Array.from({ length: bars }, () => composer.next());
};
const scaleOf = ({ key }: Arrangement) => [0, 1, 2, 3, 4, 5, 6].map((step) => scaleTone(key, step));
const spell = ({ notes }: Bar) => notes.map(({ part, at, pitch }) => `${part}:${Math.round(at * 4)}:${pitch}`).sort().join(' ');
const isMelody = ({ part }: Note) => part === 'melody' || part === 'second';

describe('arrangements', () => {
  it('has a piece for every world, a welcome and one for quiet moments', () => {
    for (const id of [...WORLD_IDS, 'home', 'calm']) expect(MUSIC_TRACKS).toContain(id);
    expect(arrangementFor('something-newer')).toBe(arrangementFor('home'));
    expect(arrangementFor('toString')).toBe(arrangementFor('home'));
  });

  describe.each(MUSIC_TRACKS)('%s', (track) => {
    const arrangement = arrangementFor(track);
    const { slots, bass, chords, melody, second, pad, sparkle, rhythm = [], motifs, endings, questions, answers } = arrangement;

    it('fits the sound effects: the scale contains C D E G A', () => {
      for (const tone of [0, 2, 4, 7, 9]) expect(scaleOf(arrangement)).toContain(tone);
    });
    it('is written without mistakes', () => {
      const check = (patterns: string[], symbols: RegExp) => {
        expect(patterns.length).toBeGreaterThanOrEqual(2);
        for (const pattern of patterns) {
          expect([slots, 2 * slots]).toContain(pattern.length);
          expect(pattern).toMatch(symbols);
        }
      };
      check(bass.patterns, /^r[rfota.-]*$/);
      check(chords.patterns, /^[0-5c.][0-5c.-]*$/);
      check(motifs, /^[0-9.][0-9.-]*$/);
      check(endings, /^[0-9.][0-9.-]*$/);
      rhythm.forEach(({ patterns }) => check(patterns, /^[xX.]+$/));
      for (const part of [bass, chords, melody, second, pad, sparkle, ...rhythm]) if (part) expect(TIMBRES).toHaveProperty(part.timbre);
      for (const part of [bass, chords, melody, second, pad]) if (part) expect(part.high - part.low).toBeGreaterThanOrEqual(12);
    });
    it('leaves home and comes back', () => {
      for (const line of [...questions, ...answers]) expect(line.split(' ')).toHaveLength(4);
      for (const line of answers) expect(readChord(line.split(' ')[3], arrangement.key).tones[0]).toBe(arrangement.key.tonic);
    });
  });
});

describe('readPattern', () => {
  it('reads notes, held notes and silence', () => {
    expect(readPattern('r-.f', 4)).toEqual([
      { at: 0, length: 2, symbol: 'r' },
      { at: 3, length: 1, symbol: 'f' },
    ]);
    expect(readPattern('x.x-', 2)).toEqual([
      { at: 0, length: 0.5, symbol: 'x' },
      { at: 1, length: 1, symbol: 'x' },
    ]);
  });
});

describe.each(MUSIC_TRACKS)('music for %s', (track) => {
  const arrangement = arrangementFor(track);
  const { slots, beat, bass, chords, pad, melody, second, sparkle } = arrangement;
  const pieces = [1, 2, 3].map((seed) => compose(track, seed));
  const bars = pieces.flat();

  it('gives every player notes that can be played', () => {
    const ranges: Record<string, [number, number]> = {
      bass: [bass.low, bass.high],
      chords: [chords.low, chords.high + 12],
      melody: [melody.low, melody.high],
      ...(pad && { pad: [pad.low, pad.high] }),
      ...(second && { second: [second.low, second.high] }),
      ...(sparkle && { sparkle: [sparkle.low, sparkle.high] }),
    };
    const scale = scaleOf(arrangement);
    const isPlayable = ({ part, at, length, free, pitch, force }: Note) => {
      const [low, high] = ranges[part] ?? [0, 127];
      const inTime = at >= 0 && at < slots && length > 0 && length <= slots && free > 0;
      return inTime && force > 0 && force <= 1 && pitch >= low && pitch <= high && (part.startsWith('rhythm') || scale.includes(pitchClass(pitch)));
    };
    expect(bars.flatMap(({ notes }) => notes.filter((note) => !isPlayable(note)))).toEqual([]);
  });

  it('has a bass that says which chord it is', () => {
    for (const { notes, chord } of bars) {
      const first = notes.filter(({ part }) => part === 'bass').sort((a, b) => a.at - b.at)[0];
      expect(first.at).toBeLessThan(0.1);
      expect(pitchClass(first.pitch)).toBe(chord.bass);
    }
  });

  it('never lets two notes rub against each other', () => {
    const strong = slots === 6 && beat === 2 ? [0] : [0, slots / 2];
    const found: string[] = [];
    for (const { notes, chord } of bars) {
      const harmony = notes.filter(({ part }) => part === 'pad' || part === 'chords' || part === 'sparkle');
      const lead = notes.filter((note) => isMelody(note) && (note.length > beat || strong.some((slot) => Math.abs(slot - note.at) < 0.1)));
      for (const a of [...harmony, ...lead]) {
        for (const b of harmony) {
          if (a.part === b.part && a.part !== 'pad') continue;
          const together = Math.min(a.at + a.length, b.at + b.length) - Math.max(a.at, b.at);
          if (together > 0.5 && rubs(a.pitch, b.pitch)) found.push(`${a.part} ${a.pitch} and ${b.part} ${b.pitch} over ${chord.symbol}`);
        }
      }
    }
    expect(found).toEqual([]);
  });

  it('has a melody one can sing', () => {
    for (const piece of pieces) {
      const lines = piece.map(({ notes }) => notes.filter(isMelody).sort((a, b) => a.at - b.at));
      for (const line of lines) line.slice(1).forEach(({ pitch }, i) => expect(Math.abs(pitch - line[i].pitch)).toBeLessThanOrEqual(12));
      const steps = lines.flatMap((line) => line.slice(1).map(({ pitch }, i) => Math.abs(pitch - line[i].pitch)));
      expect(steps.reduce((sum, step) => sum + step, 0) / steps.length).toBeLessThan(5);
      // Every eight bars it comes to rest on a note of the chord.
      piece.forEach(({ chord }, i) => {
        if (i % 8 === 7 && lines[i].length > 0) expect(chord.tones).toContain(pitchClass(lines[i].at(-1)!.pitch));
      });
    }
  });

  it('breathes: the melody waits at first and pauses now and then', () => {
    for (const piece of pieces) {
      const scenes = piece.filter((_, i) => i % 8 === 0).map(({ scene }) => scene);
      expect(scenes[0]).toBe('opening');
      expect(scenes).toContain('air');
      expect(scenes.some((scene, i) => scene === 'air' && scenes[i + 1] === 'air')).toBe(false);
      piece.forEach(({ scene, notes }, i) => {
        expect(scene).toBe(scenes[Math.floor(i / 8)]);
        if (scene === 'air' || i < 4) expect(notes.some(isMelody)).toBe(false);
        // There is always something to hear.
        expect(notes.length).toBeGreaterThanOrEqual(2);
      });
    }
  });

  it('hardly ever repeats a bar, and never at once', () => {
    for (const piece of pieces) {
      const spelled = piece.map(spell);
      spelled.slice(1).forEach((bar, i) => expect(bar).not.toBe(spelled[i]));
      expect(new Set(spelled).size).toBeGreaterThanOrEqual(BARS - 3);
    }
  });

  it('writes the same music for the same seed only', () => {
    expect(compose(track, 1, 16)).toEqual(pieces[0].slice(0, 16));
    expect(pieces[1].slice(0, 8).map(spell)).not.toEqual(pieces[0].slice(0, 8).map(spell));
  });
});
