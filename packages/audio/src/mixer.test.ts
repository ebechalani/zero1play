import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FAKES, FakeAudioContext, FakeConstantSource, FakeNode } from '../test/fake-web-audio.ts';
import { createMixer } from './mixer.ts';
import { DEFAULT_AUDIO_SETTINGS } from './settings.ts';
import type { AudioSettings } from './types.ts';

const settings = (change: Partial<AudioSettings> = {}): AudioSettings => ({ ...DEFAULT_AUDIO_SETTINGS, ...change });
const setUp = (change?: Partial<AudioSettings>) => createMixer(new FakeAudioContext() as unknown as BaseAudioContext, settings(change));
const volume = (node: AudioNode) => (node as GainNode).gain.value;

beforeEach(() => {
  for (const [name, fake] of Object.entries(FAKES)) vi.stubGlobal(name, fake);
});
afterEach(() => vi.unstubAllGlobals());

describe('the sliders', () => {
  it('go from silence to full volume, along a curve made for the ear', () => {
    const { effects, voice, apply } = setUp({ effects: 0, voice: 1 });
    expect([volume(effects), volume(voice)]).toEqual([0, 1]);
    apply(settings({ effects: 1, voice: 0.5 }));
    expect(volume(effects)).toBe(1);
    expect(volume(voice)).toBeCloseTo(0.42, 2);
  });
  it('are kept moving by silence, because the browser forgets a slider through which nothing plays', () => {
    const { effects, music, voice } = setUp();
    for (const slider of [effects, music, voice]) {
      const { inputs } = slider as unknown as FakeNode;
      expect(inputs.some((input) => input instanceof FakeConstantSource && input.running)).toBe(true);
    }
  });
});

describe('the music', () => {
  it('steps back for the most important reason, and returns when the last one is gone', () => {
    const { music, duck } = setUp();
    const heard = () => volume(music);
    duck('voice', true);
    expect(heard()).toBe(0.3);
    duck('microphone', true);
    expect(heard()).toBe(0);
    duck('voice', false);
    expect(heard()).toBe(0);
    duck('microphone', false);
    expect(heard()).toBe(1);
  });
  it('is not disturbed by a reason that ends twice', () => {
    const { music, duck } = setUp();
    duck('voice', true);
    duck('fanfare', true);
    duck('fanfare', false);
    duck('fanfare', false);
    expect(volume(music)).toBe(0.3);
  });
});
