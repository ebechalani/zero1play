import { describe, expect, it } from 'vitest';
import { leadVoices, MODES, nearestPitch, parallels, pitchClass, pitchesIn, readChord, scaleTone, toHz, type Key, type Mode, type Voicing } from './theory.ts';

const C_MAJOR: Key = { tonic: 0, mode: 'ionian' };
const tones = (symbol: string, key = C_MAJOR) => readChord(symbol, key).tones;

describe('chords', () => {
  it('reads Roman numerals inside the scale', () => {
    expect(tones('I')).toEqual([0, 4, 7]);
    expect(tones('ii7')).toEqual([2, 5, 9, 0]);
    expect(tones('V7')).toEqual([7, 11, 2, 5]);
    expect(tones('Vsus')).toEqual([7, 0, 2]);
    expect(tones('I6')).toEqual([0, 4, 7, 9]);
    expect(tones('IV9')).toEqual([5, 9, 0, 7]);
    expect(tones('i', { tonic: 9, mode: 'aeolian' })).toEqual([9, 0, 4]);
  });
  it('knows which note is at the bottom', () => {
    expect(readChord('I', C_MAJOR).bass).toBe(0);
    expect(readChord('V/3', C_MAJOR).bass).toBe(11);
    expect(readChord('I/5', C_MAJOR).bass).toBe(7);
  });
  it('refuses what is not a chord', () => {
    for (const symbol of ['', 'X', 'IIII', 'V8', 'I/4', 'iv iv']) expect(() => readChord(symbol, C_MAJOR)).toThrow(/Unknown chord/);
  });
});

describe('pitches', () => {
  it('counts scale steps beyond the octave, in both directions', () => {
    expect([0, 1, 6, 7, 9, -1].map((step) => scaleTone(C_MAJOR, step))).toEqual([0, 2, 11, 0, 4, 11]);
    expect(toHz(69)).toBe(440);
    expect(toHz(81)).toBe(880);
    expect(pitchClass(-1)).toBe(11);
  });
  it('finds the closest pitch inside a range', () => {
    expect(nearestPitch(0, 59, 48, 72)).toBe(60);
    expect(nearestPitch(0, 71, 48, 71)).toBe(60);
    expect(() => nearestPitch(1, 60, 62, 70)).toThrow(/range/);
    expect(pitchesIn([0, 7], 60, 72)).toEqual([60, 67, 72]);
  });
});

describe('voice leading', () => {
  const chain = (symbols: string, key: Key) => {
    let previous: Voicing | null = null;
    return symbols.split(' ').map((symbol) => {
      const chord = readChord(symbol, key);
      previous = leadVoices(chord, nearestPitch(chord.bass, 43, 36, 50), 53, 71, previous);
      return { chord, voicing: previous };
    });
  };
  it.each(Object.keys(MODES) as Mode[])('keeps chords complete, clear and close to each other in %s', (mode) => {
    const steps = chain('I vi IV V7 I/3 ii7 V I9 iii IV7 V/3 I6 vi7 Vsus I', { tonic: 7, mode });
    steps.forEach(({ chord, voicing: { voices } }, i) => {
      expect(new Set(voices.map(pitchClass)).size).toBe(3);
      expect(voices.every((pitch) => chord.tones.includes(pitchClass(pitch)))).toBe(true);
      expect(voices.map(pitchClass)).toContain(chord.tones[1]);
      if (chord.tones.length === 4) expect(voices.map(pitchClass)).toContain(chord.tones[3]);
      expect(voices[1] - voices[0]).toBeGreaterThan(1);
      expect(voices[2] - voices[1]).toBeGreaterThan(1);
      if (i > 0) voices.forEach((pitch, k) => expect(Math.abs(pitch - steps[i - 1].voicing.voices[k])).toBeLessThanOrEqual(7));
    });
  });
  it('avoids voices that move in parallel fifths and octaves', () => {
    const steps = chain('I IV V I vi ii V I IV ii V7 I', C_MAJOR);
    const bad = steps.slice(1).reduce((sum, { voicing }, i) => sum + parallels(steps[i].voicing, voicing), 0);
    expect(bad).toBeLessThanOrEqual(2);
    const block = (bass: number): Voicing => ({ bass, voices: [bass + 12, bass + 16, bass + 19] });
    expect(parallels(block(48), block(50))).toBe(3);
    expect(parallels(block(48), block(48))).toBe(0);
  });
});
