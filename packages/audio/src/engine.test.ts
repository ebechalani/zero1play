// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FAKES, FakeAudioContext, FakeSource } from '../test/fake-web-audio.ts';
import { createAudioEngine } from './engine.ts';
import { DEFAULT_AUDIO_SETTINGS } from './settings.ts';
import { microphone } from './microphone.ts';
import type { AudioEngine } from './types.ts';
import type { SpeechPlatform } from './voice/platform.ts';

const speech: SpeechPlatform = {
  voices: () => [{ name: 'Zira', lang: 'en-US', voiceURI: 'zira', localService: true, default: true }],
  onVoicesChanged() {},
  speak(_, { start, end }) {
    start();
    setTimeout(end, 100);
  },
  cancel() {},
};

let hidden = false;
function hide(now: boolean): void {
  hidden = now;
  document.dispatchEvent(new Event('visibilitychange'));
}
/** Effects are short, bars of music last for seconds. */
const effects = () => FakeSource.started.filter(({ buffer }) => buffer.duration < 1.7);
const music = () => FakeSource.started.filter(({ buffer }) => buffer.duration >= 1.7);
const context = () => FakeAudioContext.all[0];

function createTouched(settings = {}): AudioEngine {
  const engine = createAudioEngine({ settings, speech });
  engine.unlock();
  return engine;
}

beforeEach(() => {
  vi.useFakeTimers();
  for (const [name, fake] of Object.entries(FAKES)) vi.stubGlobal(name, fake);
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  hidden = false;
  FakeAudioContext.all = [];
  FakeAudioContext.allowed = true;
  FakeSource.started = [];
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('without Web Audio', () => {
  it('is silent and otherwise works the same', async () => {
    vi.stubGlobal('AudioContext', undefined);
    const engine = createAudioEngine({ settings: { music: 0.5 }, speech });
    engine.unlock();
    engine.sfx('win');
    engine.music('home');
    engine.stopVoice();
    engine.update({ voiceRate: 9, effects: -1, muted: true });
    expect(engine.settings).toEqual({ ...DEFAULT_AUDIO_SETTINGS, music: 0.5, voiceRate: 1.2, effects: 0, muted: true });
    expect(await engine.say('Hello', 'en')).toBe('none');
    expect(await engine.playUrl('car.wav')).toBe(false);
    expect(engine.canSpeak('en')).toBe(false);
    expect(engine.speaking).toBe(false);
    for (const leave of [engine.onSpeaking(() => {}), engine.onVoicesChanged(() => {})]) expect(leave()).toBeUndefined();
  });
});

describe('the first touch', () => {
  it('opens the sound once, and nothing plays before it', async () => {
    const engine = createAudioEngine({ speech });
    engine.sfx('tap');
    engine.music('home');
    await vi.advanceTimersByTimeAsync(100);
    expect(FakeAudioContext.all).toEqual([]);
    engine.unlock();
    engine.unlock();
    engine.sfx('tap');
    await vi.advanceTimersByTimeAsync(3000);
    expect(FakeAudioContext.all).toHaveLength(1);
    expect(context().state).toBe('running');
    expect(effects()).toHaveLength(1);
    expect(music().length).toBeGreaterThan(0);
  });
  it('tries again with the next one when the browser refuses', async () => {
    FakeAudioContext.allowed = false;
    const engine = createTouched();
    await vi.advanceTimersByTimeAsync(1000);
    expect(context().state).toBe('suspended');
    engine.sfx('tap');
    // It would be heard much later, when nobody remembers why.
    expect(effects()).toEqual([]);
    FakeAudioContext.allowed = true;
    engine.unlock();
    engine.sfx('tap');
    await vi.advanceTimersByTimeAsync(10);
    expect(context().state).toBe('running');
    expect(effects()).toHaveLength(1);
  });
});

describe('effects', () => {
  it('plays the same effect once when two parts of a screen ask for it', async () => {
    const engine = createTouched();
    await vi.advanceTimersByTimeAsync(10);
    engine.sfx('tap');
    engine.sfx('tap');
    engine.sfx('pick');
    expect(effects()).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(50);
    engine.sfx('tap');
    expect(effects()).toHaveLength(3);
  });
  it('never plays the same version twice in a row', async () => {
    const engine = createTouched();
    await vi.advanceTimersByTimeAsync(10);
    for (let i = 0; i < 12; i++) {
      engine.sfx('tap');
      await vi.advanceTimersByTimeAsync(60);
    }
    const buffers = effects().map(({ buffer }) => buffer);
    buffers.slice(1).forEach((buffer, i) => expect(buffer).not.toBe(buffers[i]));
    expect(new Set(buffers).size).toBeLessThanOrEqual(4);
  });
  it('counts up by itself, and starts again after an answer', async () => {
    const engine = createTouched();
    await vi.advanceTimersByTimeAsync(10);
    const count = async () => {
      FakeSource.started = [];
      engine.sfx('count');
      await vi.advanceTimersByTimeAsync(60);
      return effects()[0].buffer;
    };
    const [one, two, three] = [await count(), await count(), await count()];
    expect(new Set([one, two, three]).size).toBe(3);
    engine.sfx('correct');
    await vi.advanceTimersByTimeAsync(60);
    expect(await count()).toBe(one);
    expect(await count()).toBe(two);
  });
  it('stays silent when turned off, muted, hidden or while somebody records', async () => {
    const engine = createTouched();
    await vi.advanceTimersByTimeAsync(10);
    engine.update({ effects: 0 });
    engine.sfx('tap');
    engine.update({ effects: 1, muted: true });
    engine.sfx('pick');
    engine.update({ muted: false });
    hide(true);
    engine.sfx('drop');
    hide(false);
    const close = microphone.open();
    engine.sfx('flip');
    close();
    expect(effects()).toEqual([]);
    engine.sfx('correct');
    expect(effects()).toHaveLength(1);
  });
});

describe('music', () => {
  it('goes on for as long as nobody stops it, each bar right after the one before', async () => {
    const engine = createTouched();
    engine.music('calm');
    await vi.advanceTimersByTimeAsync(30_000);
    const starts = music().map(({ startsAt }) => startsAt);
    expect(starts.length).toBeGreaterThan(6);
    const steps = starts.slice(1).map((start, i) => start - starts[i]);
    for (const step of steps) expect(step).toBeCloseTo(steps[0], 6);
    // Asking for the same piece again does not start it again.
    const count = music().length;
    engine.music('calm');
    await vi.advanceTimersByTimeAsync(100);
    expect(music()).toHaveLength(count);
  });
  it('fades out when it is turned off or another piece is asked for', async () => {
    const engine = createTouched();
    engine.music('calm');
    await vi.advanceTimersByTimeAsync(3000);
    const old = music();
    engine.music('home');
    for (const { stopsAt } of old) expect(stopsAt).toBeLessThan(context().currentTime + 4);
    await vi.advanceTimersByTimeAsync(3000);
    expect(music().length).toBeGreaterThan(old.length);
    engine.update({ music: 0 });
    const count = music().length;
    await vi.advanceTimersByTimeAsync(20_000);
    expect(music()).toHaveLength(count);
    engine.update({ music: 0.5 });
    await vi.advanceTimersByTimeAsync(1000);
    expect(music().length).toBeGreaterThan(count);
  });
});

describe('rest', () => {
  it.each([
    ['muted', (engine: AudioEngine, quiet: boolean) => engine.update({ muted: quiet })],
    ['hidden', (_: AudioEngine, quiet: boolean) => hide(quiet)],
  ])('lets the device sleep while %s, and wakes it up afterwards', async (_, turn) => {
    const engine = createTouched();
    engine.music('home');
    await vi.advanceTimersByTimeAsync(500);
    const talking = engine.say('A long story', 'en');
    await vi.advanceTimersByTimeAsync(20);
    expect(engine.speaking).toBe(true);
    turn(engine, true);
    await vi.advanceTimersByTimeAsync(0);
    expect(engine.speaking).toBe(false);
    expect(await talking).toBe('device');
    await vi.advanceTimersByTimeAsync(1000);
    expect(context().state).toBe('suspended');
    expect(await engine.say('Hello', 'en')).toBe('none');
    turn(engine, false);
    const before = music().length;
    await vi.advanceTimersByTimeAsync(1000);
    expect(context().state).toBe('running');
    expect(music().length).toBeGreaterThan(before);
  });
  it('stays awake when it was only a moment', async () => {
    const engine = createTouched();
    await vi.advanceTimersByTimeAsync(10);
    engine.update({ muted: true });
    await vi.advanceTimersByTimeAsync(300);
    engine.update({ muted: false });
    await vi.advanceTimersByTimeAsync(2000);
    expect(context().state).toBe('running');
  });
});

describe('speech', () => {
  it('speaks, says whether it can, and works before the first touch', async () => {
    const engine = createAudioEngine({ speech });
    expect(engine.canSpeak('en')).toBe(true);
    expect(engine.canSpeak('ar')).toBe(false);
    const heard: boolean[] = [];
    const leave = engine.onSpeaking((speaking) => heard.push(speaking));
    const talking = engine.say('Hello', 'en');
    await vi.advanceTimersByTimeAsync(200);
    expect(await talking).toBe('device');
    leave();
    const again = engine.say('Hello', 'en');
    await vi.advanceTimersByTimeAsync(200);
    await again;
    expect(heard).toEqual([true, false]);
  });
  it('has nobody to speak when asked to', async () => {
    const engine = createAudioEngine({ speech: null });
    expect(engine.canSpeak('en')).toBe(false);
    expect(await engine.say('Hello', 'en')).toBe('none');
  });
});
