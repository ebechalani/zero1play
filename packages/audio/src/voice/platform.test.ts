import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserSpeech, type DeviceVoice } from './platform.ts';

class FakeUtterance {
  text: string;
  voice: DeviceVoice | null = null;
  lang = '';
  rate = 1;
  volume = 1;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}
const local: DeviceVoice = { name: 'Kate', lang: 'en_GB', voiceURI: 'kate', localService: true, default: true };
const online: DeviceVoice = { ...local, name: 'Google', voiceURI: 'google', localService: false };
const synth = { getVoices: () => [local, online], speak: vi.fn<(utterance: FakeUtterance) => void>(), cancel: vi.fn(), resume: vi.fn(), addEventListener: vi.fn() };
const network = { onLine: true, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0', maxTouchPoints: 10 };

beforeEach(() => {
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  vi.stubGlobal('navigator', network);
  vi.stubGlobal('addEventListener', vi.fn());
  network.onLine = true;
  for (const mock of [synth.speak, synth.cancel]) mock.mockClear();
});
afterEach(() => void vi.unstubAllGlobals());

const events = () => ({ start: vi.fn(), end: vi.fn(), error: vi.fn() });

describe('the voices of the browser', () => {
  it('do not exist everywhere', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    expect(browserSpeech()).toBeNull();
  });
  it('are only offered when they can be used: without a network the online ones are not', () => {
    const speech = browserSpeech()!;
    expect(speech.voices()).toEqual([local, online]);
    network.onLine = false;
    expect(speech.voices()).toEqual([local]);
  });
  it('cannot be told from strangers on Android, where all of them claim to be local', () => {
    expect(browserSpeech()!.mixesStrangers).toBe(false);
    vi.stubGlobal('navigator', { ...network, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0.0.0' });
    expect(browserSpeech()!.mixesStrangers).toBe(true);
    // A large tablet asks for the pages that computers get, and then only its touches give it away.
    const computer = { ...network, userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/143.0.0.0' };
    vi.stubGlobal('navigator', computer);
    expect(browserSpeech()!.mixesStrangers).toBe(true);
    vi.stubGlobal('navigator', { ...computer, maxTouchPoints: 0 });
    expect(browserSpeech()!.mixesStrangers).toBe(false);
  });
  it('get a tidy language tag, the speed and the volume, and report back', () => {
    const report = events();
    browserSpeech()!.speak({ text: 'Hello', voice: local, rate: 0.8, volume: 0.4 }, report);
    const [utterance] = synth.speak.mock.calls[0];
    expect(utterance).toMatchObject({ text: 'Hello', voice: local, lang: 'en-GB', rate: 0.8, volume: 0.4 });
    utterance.onstart!();
    utterance.onend!();
    expect(report.start).toHaveBeenCalledOnce();
    expect(report.end).toHaveBeenCalledOnce();
    expect(report.error).not.toHaveBeenCalled();
  });
  it('need a silent word during the first touch on an iPad', () => {
    vi.stubGlobal('GestureEvent', class {});
    const speech = browserSpeech()!;
    speech.unlock!();
    speech.unlock!();
    expect(synth.speak).toHaveBeenCalledOnce();
    expect(synth.speak.mock.calls[0][0].volume).toBe(0);
    vi.unstubAllGlobals();
  });
  it('need nothing of that kind elsewhere', () => {
    browserSpeech()!.unlock!();
    expect(synth.speak).not.toHaveBeenCalled();
  });
});
