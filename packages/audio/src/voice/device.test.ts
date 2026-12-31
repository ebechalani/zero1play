import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDeviceSpeaker, LONGEST_PART_SECONDS, timeLimitMs } from './device.ts';
import type { DeviceVoice, SpeechPlatform, Utterance, UtteranceEvents } from './platform.ts';
import { estimateSeconds } from './text.ts';

const ENGLISH: DeviceVoice = { name: 'Zira', lang: 'en-US', voiceURI: 'zira', localService: true, default: true };
const OTHER: DeviceVoice = { ...ENGLISH, name: 'David', voiceURI: 'david', default: false };
const FRENCH: DeviceVoice = { ...ENGLISH, name: 'Paul', lang: 'fr-FR', voiceURI: 'paul' };

/** A device whose voices do what the test tells them. */
function createPlatform(behave: (utterance: Utterance, events: UtteranceEvents) => void, voices: DeviceVoice[] = [ENGLISH, OTHER, FRENCH]) {
  const said: Utterance[] = [];
  const listeners: (() => void)[] = [];
  const platform = {
    installed: voices,
    said,
    cancel: vi.fn(),
    voices: () => platform.installed,
    onVoicesChanged: (listener: () => void) => void listeners.push(listener),
    announce: () => listeners.forEach((listener) => listener()),
    speak(utterance: Utterance, events: UtteranceEvents) {
      said.push(utterance);
      behave(utterance, events);
    },
  };
  return platform satisfies SpeechPlatform;
}
/** Speaks at the speed of a person. */
const talk = ({ text }: Utterance, { start, end }: UtteranceEvents) => {
  setTimeout(start, 50);
  setTimeout(end, 50 + estimateSeconds(text, 'en') * 1000);
};
const options = (more = {}) => ({ rate: 1, volume: 1, signal: new AbortController().signal, onStart: vi.fn(), ...more });

/** The result of a promise, and how many seconds of pretended time it took. */
async function timed<T>(promise: Promise<T>): Promise<{ result: T; seconds: number }> {
  const start = performance.now();
  let end = start;
  const done = promise.then((result) => {
    end = performance.now();
    return result;
  });
  await vi.runAllTimersAsync();
  return { result: await done, seconds: (end - start) / 1000 };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('the voice of the device', () => {
  it('speaks with a voice of the right language, at the chosen speed and loudness', async () => {
    const platform = createPlatform(talk);
    const onStart = vi.fn();
    const { result } = await timed(createDeviceSpeaker(platform).speak('Bonjour', 'fr', options({ rate: 0.8, volume: 0.5, onStart })));
    expect(result).toBe(true);
    expect(platform.said).toEqual([{ text: 'Bonjour', voice: FRENCH, rate: 0.8, volume: 0.5 }]);
    expect(onStart).toHaveBeenCalledOnce();
  });
  it('stays silent at once when there is no voice for the language', async () => {
    const platform = createPlatform(talk);
    const speaker = createDeviceSpeaker(platform);
    expect(speaker.canSpeak('ar')).toBe(false);
    const { result, seconds } = await timed(speaker.speak('مَرْحَبًا', 'ar', options()));
    expect(result).toBe(false);
    expect(seconds).toBe(0);
    expect(platform.said).toEqual([]);
  });
  describe('when a text tells something about a child', () => {
    const ONLINE: DeviceVoice = { ...ENGLISH, name: 'Google US English', voiceURI: 'google', localService: false, default: false };
    const greet = (platform: SpeechPlatform) => timed(createDeviceSpeaker(platform).speak('Hello Maya!', 'en', options({ toStrangers: 'Hello!' })));

    it('reads it with a voice of the device', async () => {
      const platform = createPlatform(talk, [ONLINE, ENGLISH]);
      expect((await greet(platform)).result).toBe(true);
      expect(platform.said).toMatchObject([{ text: 'Hello Maya!', voice: ENGLISH }]);
    });
    it('gives a voice from the internet other words', async () => {
      const platform = createPlatform(talk, [ONLINE]);
      expect((await greet(platform)).result).toBe(true);
      expect(platform.said).toMatchObject([{ text: 'Hello!', voice: ONLINE }]);
    });
    it('gives every voice other words where strangers cannot be told apart', async () => {
      const platform = createPlatform(talk, [ENGLISH]);
      expect((await greet({ ...platform, mixesStrangers: true })).result).toBe(true);
      expect(platform.said).toMatchObject([{ text: 'Hello!', voice: ENGLISH }]);
    });
    it('rather stays silent than asks a voice from the internet for help', async () => {
      const platform = createPlatform((utterance, events) => (utterance.voice === ONLINE ? talk(utterance, events) : setTimeout(events.error, 20)), [ONLINE, ENGLISH, OTHER]);
      expect((await greet(platform)).result).toBe(false);
      expect(platform.said.map(({ voice }) => voice.name)).toEqual(['Zira', 'David']);
    });
  });
  it('says long texts in parts, because Chrome stops in the middle of them', async () => {
    const platform = createPlatform(talk);
    const text = Array.from({ length: 12 }, (_, i) => `This is sentence number ${i + 1} of a rather long story.`).join(' ');
    expect((await timed(createDeviceSpeaker(platform).speak(text, 'en', options()))).result).toBe(true);
    expect(platform.said.length).toBeGreaterThan(3);
    expect(platform.said.map((utterance) => utterance.text).join(' ')).toBe(text);
    for (const utterance of platform.said) expect(estimateSeconds(utterance.text, 'en')).toBeLessThanOrEqual(LONGEST_PART_SECONDS);
  });

  describe('when voices load late', () => {
    it('waits for them, but not for long', async () => {
      const platform = createPlatform(talk, []);
      const speaker = createDeviceSpeaker(platform);
      const changed = vi.fn();
      speaker.onChange(changed);
      setTimeout(() => {
        platform.installed = [ENGLISH];
        platform.announce();
      }, 400);
      expect((await timed(speaker.speak('Hello', 'en', options()))).result).toBe(true);
      expect(changed).toHaveBeenCalled();

      const empty = await timed(createDeviceSpeaker(createPlatform(talk, [])).speak('Hello', 'en', options()));
      expect(empty.result).toBe(false);
      expect(empty.seconds).toBeLessThanOrEqual(1.5);
    });
    it('finds voices that nobody announced, as in Safari', async () => {
      const platform = createPlatform(talk, []);
      const speaker = createDeviceSpeaker(platform);
      const changed = vi.fn();
      speaker.onChange(changed);
      setTimeout(() => (platform.installed = [ENGLISH]), 900);
      await vi.runAllTimersAsync();
      expect(changed).toHaveBeenCalledOnce();
      expect(speaker.canSpeak('en')).toBe(true);
    });
  });

  describe('when something goes wrong', () => {
    it('lets the next voice try the same text', async () => {
      const platform = createPlatform((utterance, events) => (utterance.voice === ENGLISH ? setTimeout(events.error, 20) : talk(utterance, events)));
      expect((await timed(createDeviceSpeaker(platform).speak('Hello', 'en', options()))).result).toBe(true);
      expect(platform.said.map(({ voice }) => voice.name)).toEqual(['Zira', 'David']);
    });
    it('gives up when every voice fails, and never changes to another language', async () => {
      const throwing = createPlatform(() => {
        throw new Error('broken');
      });
      expect((await timed(createDeviceSpeaker(throwing).speak('Hello', 'en', options()))).result).toBe(false);
      expect(throwing.said.map(({ voice }) => voice.lang)).toEqual(['en-US', 'en-US']);
    });
    it('does not wait forever for a voice that never begins', async () => {
      const mute = createPlatform(() => {});
      const { result, seconds } = await timed(createDeviceSpeaker(mute).speak('Hello', 'en', options()));
      expect(result).toBe(false);
      expect(seconds).toBeLessThan(11);
      expect(mute.cancel).toHaveBeenCalledTimes(2);
    });
    it('goes on when the end is never reported', async () => {
      const forgetful = createPlatform((_, { start }) => void setTimeout(start, 50));
      const { result, seconds } = await timed(createDeviceSpeaker(forgetful).speak('Hello', 'en', options()));
      expect(result).toBe(true);
      expect(seconds * 1000).toBeLessThanOrEqual(timeLimitMs('Hello', 'en', 1) + 100);
      expect(timeLimitMs('Hello', 'en', 1)).toBeGreaterThan(2 * estimateSeconds('Hello', 'en') * 1000);
    });
    it('survives a device that reports everything twice', async () => {
      const onStart = vi.fn();
      const echo = createPlatform((_, { start, end, error }) => [start, start, end, end, error].forEach((event, i) => setTimeout(event, i * 10)));
      expect((await timed(createDeviceSpeaker(echo).speak('Hello', 'en', options({ onStart })))).result).toBe(true);
      expect(onStart).toHaveBeenCalledOnce();
    });
  });

  it('stops at once when interrupted, and leaves a pause before the next text', async () => {
    const platform = createPlatform(talk);
    const speaker = createDeviceSpeaker(platform);
    const interruption = new AbortController();
    setTimeout(() => interruption.abort(), 300);
    const { result, seconds } = await timed(speaker.speak('This would take a while to say.', 'en', options({ signal: interruption.signal })));
    expect(result).toBe(true);
    expect(seconds).toBeCloseTo(0.3, 1);
    expect(platform.cancel).toHaveBeenCalledOnce();

    const second = createPlatform(talk);
    const other = createDeviceSpeaker(second);
    const aborted = AbortSignal.abort();
    expect((await timed(other.speak('Never said', 'en', options({ signal: aborted })))).result).toBe(false);
    expect(second.said).toEqual([]);
  });
});
