import { describe, expect, it } from 'vitest';
import { findSound } from './files.ts';

const RATE = 24_000;
/** Silence, a tone, and silence again. */
function recording(before: number, tone: number, after: number, noise = 0): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.round((before + tone + after) * RATE));
  for (let i = 0; i < out.length; i++) {
    const seconds = i / RATE - before;
    out[i] = noise * Math.sin(i * 1.7) + (seconds >= 0 && seconds < tone ? 0.3 * Math.sin(2 * Math.PI * 300 * seconds) : 0);
  }
  return out;
}

describe('findSound', () => {
  it('cuts the silence around a recording, but not the breath before a word', () => {
    const { from, seconds } = findSound([recording(1, 0.5, 2)], RATE);
    expect(from).toBeCloseTo(0.94, 2);
    expect(seconds).toBeCloseTo(0.5 + 0.06 + 0.15, 1);
  });
  it('is not fooled by the hiss of a microphone', () => {
    const { from, seconds } = findSound([recording(1, 0.5, 2, 0.0005)], RATE);
    expect(from).toBeCloseTo(0.94, 1);
    expect(seconds).toBeLessThan(1);
  });
  it('listens to all channels', () => {
    const channels = [new Float32Array(3 * RATE), recording(1, 0.5, 1.5)];
    expect(findSound(channels, RATE).from).toBeCloseTo(0.94, 2);
  });
  it('leaves tight recordings and complete silence alone', () => {
    expect(findSound([recording(0, 0.5, 0)], RATE)).toEqual({ from: 0, seconds: 0.5 });
    expect(findSound([new Float32Array(RATE)], RATE)).toEqual({ from: 0, seconds: 1 });
  });
});
