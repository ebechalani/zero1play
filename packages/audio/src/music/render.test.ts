import { createRng } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { averageLoudness, peak } from '../synth/loudness.ts';
import { findClicks, levels, silences } from '../synth/measure.ts';
import { SAMPLE_RATE, type Samples } from '../synth/tone.ts';
import { finish } from '../work.ts';
import { arrangementFor, MUSIC_TRACKS } from './arrangement.ts';
import { createComposer, type Bar } from './composer.ts';
import { createStream } from './player.ts';
import { createRenderer } from './render.ts';
import { readChord } from './theory.ts';

/** Plays bars one after the other, the way the player starts them. */
function join(parts: { left: Samples; right: Samples }[], barSeconds: number): Samples[] {
  const step = Math.round(barSeconds * SAMPLE_RATE);
  return (['left', 'right'] as const).map((side) => {
    const out = new Float32Array(step * parts.length + parts[0][side].length);
    parts.forEach((part, i) => part[side].forEach((value, k) => (out[i * step + k] += value)));
    return out;
  });
}

const BARS = 8;
describe.each(MUSIC_TRACKS)('the sound of %s', (track) => {
  const { barSeconds, next } = createStream(track, createRng(7));
  const channels = join(Array.from({ length: BARS }, () => finish(next())), barSeconds);
  const music = channels.map((samples) => samples.subarray(0, Math.round(barSeconds * BARS * SAMPLE_RATE)));

  it('has no clicks, not even where one bar meets the next', () => {
    for (const side of channels) expect(findClicks(side, SAMPLE_RATE)).toEqual([]);
  });
  it('is as loud as the other pieces and leaves room for everything else', () => {
    expect(Math.abs(averageLoudness(music, SAMPLE_RATE) + 20)).toBeLessThan(2);
    expect(peak(channels)).toBeLessThan(1);
  });
  it('never falls silent', () => {
    expect(silences(music, SAMPLE_RATE, 0.8)).toEqual([]);
  });
});

describe('renderer', () => {
  const arrangement = arrangementFor('home');
  const bar = (notes: Bar['notes']): Bar => ({ chord: readChord('I', arrangement.key), scene: 'theme', notes });

  it('carries over what still rings at the end of a bar', () => {
    const renderer = createRenderer(arrangement);
    // A bell in the last moment of the bar, which goes on in the next one.
    const first = finish(renderer.render(bar([{ part: 'sparkle', at: 7, length: 1, free: 8, pitch: 91, force: 0.8 }])));
    const parts = [first, finish(renderer.render(bar([]))), finish(renderer.render(bar([])))];
    const [left] = join(parts, renderer.barSeconds);
    expect(findClicks(left, SAMPLE_RATE)).toEqual([]);
    const curve = levels([left], SAMPLE_RATE, 0.1).map((level) => Math.max(level, -100));
    const start = curve.findIndex((level) => level > -60);
    expect(start * 0.1).toBeCloseTo((7 / 8) * renderer.barSeconds, 0);
    // It fades evenly: no step up anywhere after the stroke.
    curve.slice(start + 1).forEach((level, i) => expect(level).toBeLessThan(curve[start + i] + 2));
    expect(curve[start + 10]).toBeGreaterThan(-70);
  });
  it('gives both sides the same length, a little longer than the bar', () => {
    const renderer = createRenderer(arrangement);
    const { left, right } = finish(renderer.render(bar([])));
    expect(left).toHaveLength(right.length);
    const extra = left.length / SAMPLE_RATE - renderer.barSeconds;
    expect(extra).toBeGreaterThan(0.005);
    expect(extra).toBeLessThan(0.05);
  });
  it('works in small portions, so that the screen can move in between', () => {
    const renderer = createRenderer(arrangement);
    const composer = createComposer(arrangement, createRng(1));
    let portions = 0;
    for (const job = renderer.render(composer.next()); !job.next().done; ) portions++;
    expect(portions).toBeGreaterThan(15);
  });
});
