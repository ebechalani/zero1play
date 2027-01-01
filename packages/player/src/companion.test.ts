import type { FileRef, LocalizedText } from '@zero1/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCompanion, readingTime } from './companion.ts';

const HELLO: LocalizedText = { en: 'Find the pairs!' };
const AGAIN: LocalizedText = { en: 'Look again.' };
const FILE = { hash: 'a'.repeat(64), mime: 'audio/mpeg', bytes: 10 } as FileRef;

/** A voice that needs a second for every text. */
function fakeAudio(ms = 1000) {
  const say = vi.fn((_text: string, _lang: string, _options?: object) => new Promise<'device'>((resolve) => setTimeout(() => resolve('device'), ms)));
  const playUrl = vi.fn(async (_url: string, _options?: object) => true);
  return { say, playUrl, stopVoice: vi.fn() };
}
const make = (audio = fakeAudio(), urlOf = async () => 'blob:voice') => ({
  audio,
  companion: createCompanion({ audio, lang: 'en', spoken: (text) => text.en ?? '', urlOf }),
});

describe('companion', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('moves its mouth while it speaks, and leaves time to read', async () => {
    const { companion, audio } = make();
    const told = companion.tell({ text: HELLO });
    await vi.advanceTimersByTimeAsync(0);
    expect(companion.getState()).toEqual({ line: HELLO, expression: 'explaining', talking: true });
    await vi.advanceTimersByTimeAsync(1000);
    expect(companion.getState()).toMatchObject({ line: HELLO, talking: false });
    await vi.advanceTimersByTimeAsync(readingTime('Find the pairs!') - 1000);
    await told;
    expect(companion.getState()).toEqual({ line: null, expression: 'idle', talking: false });
    expect(audio.say).toHaveBeenCalledExactlyOnceWith('Find the pairs!', 'en', { recording: null });
  });

  it('knows whether the game has spoken for itself', () => {
    const { companion } = make();
    const before = companion.wishes();
    void companion.tell({ text: HELLO });
    expect(companion.wishes()).toBe(before);
    void companion.say('Brake with the flame!');
    expect(companion.wishes()).toBe(before + 1);
  });

  it('keeps a text in view when there is no voice for it', async () => {
    const { companion } = make(fakeAudio(0));
    void companion.tell({ text: HELLO });
    await vi.advanceTimersByTimeAsync(1000);
    expect(companion.getState()).toMatchObject({ line: HELLO, talking: false });
  });

  it('lets a newer line take over, whatever the older one was doing', async () => {
    const { companion } = make();
    void companion.tell({ text: HELLO });
    await vi.advanceTimersByTimeAsync(300);
    void companion.tell({ text: AGAIN, expression: 'encouraging' });
    await vi.advanceTimersByTimeAsync(800);
    expect(companion.getState()).toEqual({ line: AGAIN, expression: 'encouraging', talking: true });
    await vi.advanceTimersByTimeAsync(5000);
    expect(companion.getState().line).toBeNull();
  });

  it('makes the words of the game wait, but not behind a line that is over', async () => {
    const { companion, audio } = make();
    void companion.tell({ text: HELLO });
    await vi.advanceTimersByTimeAsync(0);
    const said = companion.say('Where is the cow?');
    await vi.advanceTimersByTimeAsync(900);
    expect(audio.say).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(100);
    // The line of the companion can still be read, but nobody has to wait for that.
    expect(companion.getState().line).toBe(HELLO);
    expect(audio.say).toHaveBeenLastCalledWith('Where is the cow?', 'en', { recording: null });
    await vi.advanceTimersByTimeAsync(1000);
    expect(await said).toBe('device');
    void companion.say('cow', FILE);
    await vi.advanceTimersByTimeAsync(0);
    expect(audio.say).toHaveBeenLastCalledWith('cow', 'en', { recording: 'blob:voice' });
  });

  it('says only the newest of the words that waited', async () => {
    const { companion, audio } = make();
    void companion.tell({ text: HELLO });
    await vi.advanceTimersByTimeAsync(0);
    const names = ['cow', 'duck', 'hen'].map((name) => companion.say(name));
    await vi.advanceTimersByTimeAsync(2000);
    expect(await Promise.all(names)).toEqual(['none', 'none', 'device']);
    expect(audio.say.mock.calls.map(([text]) => text)).toEqual(['Find the pairs!', 'hen']);
  });

  it('keeps the words of the game back until the last of its lines is over', async () => {
    const { companion, audio } = make();
    void companion.tell({ text: HELLO });
    await vi.advanceTimersByTimeAsync(500);
    void companion.say('cow');
    void companion.tell({ text: AGAIN });
    await vi.advanceTimersByTimeAsync(900);
    expect(audio.say.mock.calls.map(([text]) => text)).toEqual(['Find the pairs!', 'Look again.']);
    await vi.advanceTimersByTimeAsync(200);
    expect(audio.say).toHaveBeenLastCalledWith('cow', 'en', { recording: null });
  });

  it('lets the sounds of the game wait as well, and tells when one is lost', async () => {
    const { companion, audio } = make();
    void companion.tell({ text: HELLO });
    await vi.advanceTimersByTimeAsync(0);
    const played = companion.play(FILE);
    await vi.advanceTimersByTimeAsync(900);
    expect(audio.playUrl).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    expect(await played).toBe(true);
    expect(audio.playUrl).toHaveBeenLastCalledWith('blob:voice');
    expect(await make(undefined, () => Promise.reject(new Error('gone'))).companion.play(FILE)).toBe(false);
  });

  it('uses the voice of the device when a recording is missing', async () => {
    const audio = fakeAudio();
    const { companion } = make(audio, () => Promise.reject(new Error('gone')));
    void companion.tell({ text: HELLO, recording: FILE });
    await vi.advanceTimersByTimeAsync(0);
    expect(audio.say).toHaveBeenCalledWith('Find the pairs!', 'en', { recording: null });
  });

  it('shows a feeling for a moment', async () => {
    const { companion } = make();
    companion.react('happy', 500);
    expect(companion.getState().expression).toBe('happy');
    await vi.advanceTimersByTimeAsync(500);
    expect(companion.getState().expression).toBe('idle');
  });

  it('lets nobody talk while a menu is open, and then only whoever spoke up last', async () => {
    const { companion, audio } = make();
    void companion.tell({ text: HELLO });
    await vi.advanceTimersByTimeAsync(0);
    const first = companion.say('Where is the cow?');
    // The menu cuts the companion off. The words that waited for that must not cut off the menu.
    const close = companion.hold();
    await vi.advanceTimersByTimeAsync(3000);
    const second = companion.say('Where is the hen?');
    const sound = companion.play(FILE);
    await vi.advanceTimersByTimeAsync(3000);
    expect(audio.say).toHaveBeenCalledTimes(1);
    expect(audio.playUrl).not.toHaveBeenCalled();
    close();
    await vi.advanceTimersByTimeAsync(0);
    expect(await Promise.all([first, second, sound])).toEqual(['none', 'none', true]);
    expect(audio.say).toHaveBeenCalledTimes(1);
  });

  it('keeps a line of its own until the last of two menus is closed', async () => {
    const { companion, audio } = make();
    const [one, two] = [companion.hold(), companion.hold()];
    void companion.tell({ text: HELLO });
    one();
    // Nobody can close a menu twice.
    one();
    await vi.advanceTimersByTimeAsync(3000);
    expect(audio.say).not.toHaveBeenCalled();
    two();
    await vi.advanceTimersByTimeAsync(0);
    expect(audio.say).toHaveBeenCalledExactlyOnceWith('Find the pairs!', 'en', { recording: null });
    expect(companion.getState()).toMatchObject({ line: HELLO, talking: true });
  });

  it('stops at once when it has to be quiet', async () => {
    const { companion, audio } = make();
    void companion.tell({ text: HELLO });
    await vi.advanceTimersByTimeAsync(100);
    void companion.say('cow');
    companion.quiet();
    expect(audio.stopVoice).toHaveBeenCalled();
    expect(companion.getState()).toEqual({ line: null, expression: 'idle', talking: false });
    await vi.advanceTimersByTimeAsync(5000);
    expect(companion.getState().line).toBeNull();
    expect(audio.say).toHaveBeenCalledTimes(1);
  });
});
