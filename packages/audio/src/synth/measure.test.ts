import { describe, expect, it } from 'vitest';
import { averageLoudness, impactLoudness, peak } from './loudness.ts';
import { brightness, findClicks, levels, partials, pulseOf, share, silences, spectrumOf } from './measure.ts';
import { breathe, envelope, type Samples } from './tone.ts';
import { encodeWav } from './wav.ts';

const RATE = 24_000;
const tone = (hz: number, seconds: number, level = 1): Samples => new Float32Array(seconds * RATE).map((_, i) => level * Math.sin((2 * Math.PI * hz * i) / RATE));

describe('loudness', () => {
  it('follows the standard: a tone of 1 kHz at -20 dB in both ears has -20 LUFS', () => {
    const channel = tone(997, 3, 0.1);
    expect(averageLoudness([channel, channel], RATE)).toBeCloseTo(-20, 1);
    expect(averageLoudness([channel], RATE)).toBeCloseTo(-23, 1);
  });
  it('hears deep tones as softer and ignores pauses', () => {
    expect(averageLoudness([tone(60, 2)], RATE)).toBeLessThan(averageLoudness([tone(1000, 2)], RATE) - 1);
    const half = new Float32Array(4 * RATE);
    half.set(tone(997, 2, 0.1));
    expect(averageLoudness([half], RATE)).toBeCloseTo(-23, 0);
    expect(averageLoudness([new Float32Array(RATE)], RATE)).toBe(-Infinity);
  });
  it('judges a short sound by its loudest moment', () => {
    const knock = new Float32Array(RATE);
    knock.set(tone(997, 0.2, 0.1));
    expect(impactLoudness([knock], RATE)).toBeCloseTo(-23, 0);
    expect(peak([knock])).toBeCloseTo(0.1, 3);
  });
});

describe('findClicks', () => {
  const soft = (hz: number) => {
    const sound = tone(hz, 0.5, 0.5);
    envelope(sound, RATE, 0.01, 0.3, 0.2);
    return sound;
  };
  it('accepts sounds that begin and end gently', () => {
    expect(findClicks(soft(300), RATE)).toEqual([]);
    expect(findClicks(soft(5000), RATE)).toEqual([]);
    const wind = new Float32Array(RATE);
    breathe(wind, RATE, { from: 800, to: 3000, focus: 0.7, level: 0.8 });
    envelope(wind, RATE, 0.02, 0.5, 0.4);
    expect(findClicks(wind, RATE)).toEqual([]);
  });
  it('finds a jump in the middle, however small it looks in a picture', () => {
    const broken = soft(300);
    for (let i = 5000; i < broken.length; i++) broken[i] += 0.03;
    const [click, ...others] = findClicks(broken, RATE);
    expect(click.at).toBeCloseTo(5000 / RATE, 3);
    // The end, which now does not return to silence.
    expect(others.map(({ at }) => at)).toEqual([expect.closeTo(0.5, 2)]);
  });
  it('finds a sound that is cut off, at either end', () => {
    const wave = tone(200, 0.3, 0.5);
    expect(findClicks(wave.slice(30), RATE).map(({ at }) => at)).toEqual([0, expect.closeTo(0.299, 2)]);
  });
});

describe('levels and silences', () => {
  it('measures the level step by step and finds the holes', () => {
    const sound = new Float32Array(2 * RATE);
    sound.set(tone(500, 0.5, 0.5), 0);
    sound.set(tone(500, 0.5, 0.5), RATE);
    expect(levels([sound], RATE, 0.5).map(Math.round)).toEqual([-9, -Infinity, -9, -Infinity]);
    const holes = silences([sound], RATE, 0.2);
    expect(holes).toHaveLength(2);
    expect(holes[0].from).toBeCloseTo(0.5, 1);
    expect(holes[0].to).toBeCloseTo(1, 1);
    expect(silences([sound], RATE, 0.6)).toEqual([]);
  });
});

describe('spectrum', () => {
  it('finds the tones in a mixture', () => {
    const mix = tone(440, 1, 0.5).map((value, i) => value + 0.05 * Math.sin((2 * Math.PI * 1210 * i) / RATE));
    const found = partials(spectrumOf(mix, RATE));
    expect(found.map(({ hz }) => Math.round(hz))).toEqual([440, 1210]);
    expect(found[1].decibels).toBeCloseTo(-20, 0);
  });
  it('tells dull from bright', () => {
    const [low, high] = [spectrumOf(tone(200, 0.5), RATE), spectrumOf(tone(6000, 0.5), RATE)];
    expect(brightness(low)).toBeLessThan(300);
    expect(brightness(high)).toBeCloseTo(6000, -2);
    expect(share(high, 5000, 7000)).toBeGreaterThan(0.99);
  });
});

describe('pulseOf', () => {
  it('counts how often a sound swells', () => {
    const rotor = tone(120, 2, 0.5).map((value, i) => value * (0.5 + 0.5 * Math.sin((2 * Math.PI * 11 * i) / RATE)));
    expect(pulseOf([rotor], RATE)).toBeCloseTo(11, 0);
    expect(pulseOf([tone(120, 2, 0.5)], RATE)).toBe(0);
  });
});

describe('encodeWav', () => {
  it('writes a header that every player understands, and the samples after it', () => {
    const bytes = encodeWav(Float32Array.of(0, 0.5, -1, 2), 22_050);
    const view = new DataView(bytes.buffer);
    expect(new TextDecoder().decode(bytes.subarray(0, 4)) + new TextDecoder().decode(bytes.subarray(8, 16))).toBe('RIFFWAVEfmt ');
    expect(view.getUint32(4, true)).toBe(bytes.length - 8);
    expect(view.getUint32(24, true)).toBe(22_050);
    expect(view.getUint32(40, true)).toBe(8);
    expect([44, 46, 48, 50].map((at) => view.getInt16(at, true))).toEqual([0, 16384, -32767, 32767]);
  });
});
