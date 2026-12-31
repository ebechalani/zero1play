import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FAKES, FakeNode, FakeSource } from '../../test/fake-web-audio.ts';
import { createFilePlayer, findSound } from './files.ts';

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

describe('the player of files', () => {
  const RATE = 8000;
  /** The seconds of every file, by its address. */
  const files: Record<string, number> = { long: 90, longer: 130, short: 2 };
  const load = vi.fn(async (url: string) => ({ ok: true, arrayBuffer: async () => url }));
  const context = {
    currentTime: 0,
    async decodeAudioData(url: string) {
      const samples = new Float32Array(files[url] * RATE).fill(0.2);
      return { duration: files[url], sampleRate: RATE, length: samples.length, numberOfChannels: 1, getChannelData: () => samples };
    },
  } as unknown as BaseAudioContext;
  beforeEach(() => {
    vi.useFakeTimers();
    for (const [name, fake] of Object.entries(FAKES)) vi.stubGlobal(name, fake);
    vi.stubGlobal('fetch', load);
    load.mockClear();
    FakeSource.started = [];
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const createPlayer = () => {
    const player = createFilePlayer(context, new FakeNode(null) as unknown as AudioNode);
    return async (url: string) => {
      const played = player.play(url, new AbortController().signal, () => {});
      await vi.runAllTimersAsync();
      return played;
    };
  };

  it('plays a recording that is longer than a minute, and again without loading it again', async () => {
    const play = createPlayer();
    expect(await play('long')).toBe(true);
    expect(await play('long')).toBe(true);
    expect(FakeSource.started.map(({ buffer }) => buffer.duration)).toEqual([90, 90]);
    expect(load).toHaveBeenCalledTimes(1);
  });
  it('does not keep more than that at hand', async () => {
    const play = createPlayer();
    for (const url of ['long', 'short', 'longer', 'short']) expect(await play(url)).toBe(true);
    expect(load.mock.calls.map(([url]) => url)).toEqual(['long', 'short', 'longer', 'short']);
  });
});
