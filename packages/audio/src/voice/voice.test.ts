import { describe, expect, it, vi } from 'vitest';
import { wait } from '../signal.ts';
import { DEFAULT_AUDIO_SETTINGS } from '../settings.ts';
import type { DeviceSpeaker } from './device.ts';
import type { FilePlayer } from './files.ts';
import { createVoice } from './voice.ts';

/** A device and a player that need a moment for everything, like real ones. */
function setUp({ canSpeak = true, broken = [] as string[] } = {}) {
  const log: string[] = [];
  const settings = { ...DEFAULT_AUDIO_SETTINGS };
  const device: DeviceSpeaker = {
    canSpeak: () => canSpeak,
    onChange: () => () => {},
    async speak(text, _lang, { signal, onStart }) {
      if (!canSpeak) return false;
      log.push(`device: ${text}`);
      onStart();
      await wait(10, signal);
      return true;
    },
  };
  const files: FilePlayer = {
    async play(url, signal, onStart) {
      if (broken.includes(url)) return false;
      log.push(`file: ${url}`);
      onStart();
      await wait(10, signal);
      return true;
    },
  };
  const voice = createVoice({ settings: () => settings, device, files: () => files });
  const speaking: boolean[] = [];
  const busy: boolean[] = [];
  voice.onSpeaking((now) => speaking.push(now));
  voice.onBusy((now) => busy.push(now));
  return { voice, log, settings, speaking, busy };
}

describe('the voice', () => {
  it('prefers a recording, then the device, then silence', async () => {
    const { voice, log } = setUp({ broken: ['bad.mp3'] });
    expect(await voice.say('Cow', 'en', { recording: 'cow.mp3' })).toBe('recording');
    expect(await voice.say('Cow', 'en', { recording: 'bad.mp3' })).toBe('device');
    expect(await voice.say('Cow', 'en')).toBe('device');
    expect(log).toEqual(['file: cow.mp3', 'device: Cow', 'device: Cow']);
    expect(await setUp({ canSpeak: false }).voice.say('Cow', 'en')).toBe('none');
  });
  it('tells the device which words are meant for strangers', async () => {
    const speak = vi.fn<DeviceSpeaker['speak']>().mockResolvedValue(true);
    const voice = createVoice({ settings: () => DEFAULT_AUDIO_SETTINGS, device: { canSpeak: () => true, onChange: () => () => {}, speak }, files: () => null });
    await voice.say('Hello Maya!', 'en', { toStrangers: 'Hello!' });
    expect(speak).toHaveBeenCalledWith('Hello Maya!', 'en', expect.objectContaining({ toStrangers: 'Hello!' }));
  });
  it('lets a new text interrupt the old one', async () => {
    const { voice, speaking } = setUp();
    const first = voice.say('One', 'en');
    await wait(3, new AbortController().signal);
    const second = voice.say('Two', 'en');
    expect(await first).toBe('device');
    expect(await second).toBe('device');
    expect(voice.speaking).toBe(false);
    expect(speaking).toEqual([true, false, true, false]);
  });
  it('does not claim to have said what was interrupted before its first word', async () => {
    const { voice, log, speaking } = setUp();
    const first = voice.say('One', 'en');
    const second = voice.say('Two', 'en');
    expect(await first).toBe('none');
    expect(await second).toBe('device');
    expect(log).toEqual(['device: Two']);
    expect(speaking).toEqual([true, false]);
  });
  it('lets polite texts wait, and forgets them when somebody interrupts', async () => {
    const { voice, log } = setUp();
    const results = [voice.say('One', 'en'), voice.say('Two', 'en', { interrupt: false }), voice.say('Three', 'en', { interrupt: false })];
    expect(await Promise.all(results)).toEqual(['device', 'device', 'device']);
    expect(log).toEqual(['device: One', 'device: Two', 'device: Three']);

    const waiting = [voice.say('Four', 'en'), voice.say('Five', 'en', { interrupt: false })];
    await wait(3, new AbortController().signal);
    await voice.say('Six', 'en');
    expect(await Promise.all(waiting)).toEqual(['device', 'none']);
    expect(log.slice(3)).toEqual(['device: Four', 'device: Six']);
  });
  it('moves the lips for words only, and turns the music down for both', async () => {
    const { voice, speaking, busy } = setUp();
    await voice.playUrl('engine.wav');
    expect(speaking).toEqual([]);
    expect(busy).toEqual([true, false]);
    await voice.say('Car', 'en');
    expect(speaking).toEqual([true, false]);
    expect(busy).toEqual([true, false, true, false]);
  });
  it('tells whether a sound was heard, and lets it wait for its turn', async () => {
    const { voice, log } = setUp({ broken: ['lost.wav'] });
    const words = voice.say('Listen!', 'en');
    expect(await voice.playUrl('cow.wav', { interrupt: false })).toBe(true);
    expect(await words).toBe('device');
    expect(log).toEqual(['device: Listen!', 'file: cow.wav']);
    expect(await voice.playUrl('lost.wav')).toBe(false);
    // Without the option it comes at once, like a new text.
    const long = voice.say('A long story', 'en', { interrupt: false });
    expect(await voice.playUrl('car.wav')).toBe(true);
    expect(await long).toBe('none');
  });
  it('does not turn the music up and down between two sentences', async () => {
    const { voice, busy } = setUp();
    await Promise.all([voice.say('One', 'en'), voice.say('Two', 'en', { interrupt: false })]);
    expect(busy).toEqual([true, false]);
  });
  it('is stopped by stop()', async () => {
    const { voice } = setUp();
    const texts = [voice.say('One', 'en'), voice.say('Two', 'en', { interrupt: false })];
    await wait(3, new AbortController().signal);
    voice.stop();
    expect(await Promise.all(texts)).toEqual(['device', 'none']);
    expect(voice.speaking).toBe(false);
  });
  it('says nothing when muted or turned down completely', async () => {
    const { voice, settings, log } = setUp();
    settings.muted = true;
    expect(await voice.say('One', 'en', { recording: 'one.mp3' })).toBe('none');
    expect(await voice.playUrl('car.wav')).toBe(false);
    settings.muted = false;
    settings.voice = 0;
    expect(await voice.say('One', 'en')).toBe('none');
    expect(log).toEqual([]);
  });
  it('goes on after a failure', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failing: FilePlayer = { play: () => Promise.reject(new Error('broken')) };
    const voice = createVoice({ settings: () => DEFAULT_AUDIO_SETTINGS, device: null, files: () => failing });
    expect(await voice.say('One', 'en', { recording: 'one.mp3' })).toBe('none');
    expect(await voice.say('Two', 'en')).toBe('none');
    expect(quiet).toHaveBeenCalledOnce();
    quiet.mockRestore();
  });
});
