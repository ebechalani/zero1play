// @vitest-environment happy-dom
import { createDeviceSpeaker, type DeviceSpeaker } from '@zero1/audio/voice/device.ts';
import type { DeviceVoice } from '@zero1/audio';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { androidSpeech } from './android-speech.ts';

const VOICE: DeviceVoice = { name: 'fr-fr-x-vlf-local', voiceURI: 'fr-fr-x-vlf-local', lang: 'fr-FR', localService: true, default: false };
const ARABIC: DeviceVoice = { ...VOICE, name: 'ar-xa-x-arc-local', voiceURI: 'ar-xa-x-arc-local', lang: 'ar' };
const ONLINE: DeviceVoice = { ...VOICE, name: 'fr-fr-x-vlf-network', voiceURI: 'fr-fr-x-vlf-network', localService: false };

interface Said {
  id: string;
  text: string;
  voice: string;
  rate: number;
  volume: number;
}

/** What DeviceVoicePlugin.java does, as far as the page can see it. */
const tablet = vi.hoisted(() => ({
  installed: [] as unknown[],
  said: [] as { id: string; text: string; voice: string; rate: number; volume: number }[],
  stopped: 0,
  isBroken: false,
  listeners: new Map<string, (event?: unknown) => void>(),
}));
vi.mock('@capacitor/core', () => ({
  registerPlugin: () => ({
    async addListener(event: string, listener: (event?: unknown) => void) {
      tablet.listeners.set(event, listener);
    },
    voices: async () => ({ voices: tablet.installed }),
    async speak(text: Said) {
      if (tablet.isBroken) throw new Error('This voice does not speak.');
      tablet.said.push(text);
    },
    async stop() {
      tablet.stopped++;
    },
  }),
}));

const tell = (id: string, what: string) => tablet.listeners.get('speech')?.({ id, what });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const options = (more = {}) => ({ rate: 0.8, volume: 0.5, signal: new AbortController().signal, onStart: vi.fn(), ...more });

async function wakeUp(...voices: DeviceVoice[]): Promise<DeviceSpeaker> {
  const speaker = createDeviceSpeaker(androidSpeech());
  tablet.installed = voices;
  tablet.listeners.get('voices')?.();
  await settle();
  return speaker;
}

beforeEach(() => {
  Object.assign(tablet, { installed: [], said: [], stopped: 0, isBroken: false });
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
});

describe('the voices of an Android tablet', () => {
  it('are there as soon as they have woken up', async () => {
    const speaker = createDeviceSpeaker(androidSpeech());
    const changed = vi.fn();
    speaker.onChange(changed);
    await settle();
    expect(speaker.canSpeak('fr')).toBe(false);
    tablet.installed = [VOICE];
    tablet.listeners.get('voices')?.();
    await settle();
    expect(changed).toHaveBeenCalled();
    expect([speaker.canSpeak('fr'), speaker.canSpeak('ar')]).toEqual([true, false]);
  });

  it('are looked up again when somebody comes back from the settings of the tablet', async () => {
    const speaker = await wakeUp(VOICE);
    tablet.installed = [VOICE, ARABIC];
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(speaker.canSpeak('ar')).toBe(true);
  });

  it('say a text from beginning to end', async () => {
    const speaker = await wakeUp(VOICE);
    const asked = options();
    const speaking = speaker.speak('Bonjour', 'fr', asked);
    await settle();
    expect(tablet.said).toEqual([{ id: '1', text: 'Bonjour', voice: VOICE.voiceURI, rate: 0.8, volume: 0.5 }]);
    expect(asked.onStart).not.toHaveBeenCalled();
    tell('1', 'start');
    expect(asked.onStart).toHaveBeenCalledOnce();
    tell('1', 'end');
    expect(await speaking).toBe(true);
  });

  it('fall silent at once, and the end of the old text is not taken for the end of the new one', async () => {
    const speaker = await wakeUp(VOICE);
    const first = new AbortController();
    const old = speaker.speak('Un, deux, trois', 'fr', options({ signal: first.signal }));
    await settle();
    tell('1', 'start');
    first.abort();
    expect(await old).toBe(true);
    expect(tablet.stopped).toBe(1);
    let isOver = false;
    const next = speaker.speak('Bravo', 'fr', options()).then(() => (isOver = true));
    await vi.waitFor(() => expect(tablet.said).toHaveLength(2));
    tell('1', 'end');
    await settle();
    expect(isOver).toBe(false);
    tell('2', 'end');
    await next;
  });

  it('give way to the next voice when one does not speak, and to silence when none does', async () => {
    const speaker = await wakeUp(VOICE, ONLINE);
    const speaking = speaker.speak('Bonjour', 'fr', options());
    await settle();
    tell('1', 'error');
    await vi.waitFor(() => expect(tablet.said.map(({ voice }) => voice)).toEqual([VOICE.voiceURI, ONLINE.voiceURI]));
    tell('2', 'end');
    expect(await speaking).toBe(true);
    tablet.isBroken = true;
    expect(await speaker.speak('Bonjour', 'fr', options())).toBe(false);
  });

  it('never tell the internet the name of a child', async () => {
    const speaker = await wakeUp(ONLINE);
    void speaker.speak('Bonjour Maya !', 'fr', options({ toStrangers: 'Bonjour !' }));
    await settle();
    expect(tablet.said.map(({ text }) => text)).toEqual(['Bonjour !']);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(speaker.canSpeak('fr')).toBe(false);
  });
});
