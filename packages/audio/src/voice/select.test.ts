import { describe, expect, it } from 'vitest';
import type { DeviceVoice } from './platform.ts';
import { chooseVoice } from './select.ts';

const voice = (name: string, lang: string, more: Partial<DeviceVoice> = {}): DeviceVoice => ({ name, lang, voiceURI: name, localService: true, default: false, ...more });
const pick = (voices: DeviceVoice[], lang: 'en' | 'fr' | 'ar', avoid?: ReadonlySet<string>) => chooseVoice(voices, lang, avoid)?.name ?? null;

/** What a new Windows computer in France, an iPad and an Android tablet offer. */
const WINDOWS = [
  voice('Microsoft Hortense - French (France)', 'fr-FR', { default: true }),
  voice('Microsoft Paul - French (France)', 'fr-FR'),
  voice('Microsoft Zira - English (United States)', 'en-US'),
  voice('Google français', 'fr-FR', { localService: false }),
  voice('Google US English', 'en-US', { localService: false }),
];
const IPAD = [
  voice('Majed', 'ar-001', { voiceURI: 'com.apple.voice.compact.ar-001.Maged' }),
  voice('Albert', 'en-US', { voiceURI: 'com.apple.speech.synthesis.voice.Albert' }),
  voice('Samantha', 'en-US', { voiceURI: 'com.apple.voice.compact.en-US.Samantha', default: true }),
  voice('Ava', 'en-US', { voiceURI: 'com.apple.voice.premium.en-US.Ava' }),
  voice('Thomas', 'fr-FR', { voiceURI: 'com.apple.voice.compact.fr-FR.Thomas' }),
  voice('Jacques', 'fr-FR', { voiceURI: 'com.apple.voice.enhanced.fr-FR.Jacques' }),
];
const ANDROID = [voice('Arabic', 'ara'), voice('English United Kingdom', 'eng-GBR'), voice('French France', 'fra_FRA')];

describe('chooseVoice', () => {
  it('never reads a text with the voice of another language', () => {
    expect(pick(WINDOWS, 'ar')).toBeNull();
    expect(pick([], 'en')).toBeNull();
    // Similar looking tags of other languages: Arawak, Middle English, Frisian.
    const lookalikes = [voice('A', 'arw'), voice('B', 'enm-GB'), voice('C', 'fry'), voice('D', 'es-AR'), voice('E', 'fa-FR'), voice('F', '')];
    for (const lang of ['en', 'fr', 'ar'] as const) expect(pick(lookalikes, lang)).toBeNull();
  });
  it('prefers voices that work without a network', () => {
    expect(pick(WINDOWS, 'fr')).toBe('Microsoft Hortense - French (France)');
    expect(pick(WINDOWS, 'en')).toBe('Microsoft Zira - English (United States)');
    expect(pick([WINDOWS[4]], 'en')).toBe('Google US English');
  });
  it('prefers voices that sound natural, even over the one from the settings', () => {
    expect(pick(IPAD, 'en')).toBe('Ava');
    expect(pick(IPAD, 'fr')).toBe('Jacques');
    expect(pick(IPAD, 'ar')).toBe('Majed');
  });
  it('takes a joke voice only when there is nothing else', () => {
    expect(pick(IPAD.slice(1, 3), 'en')).toBe('Samantha');
    expect(pick([IPAD[1]], 'en')).toBe('Albert');
  });
  it('understands every way to write a language', () => {
    expect(pick(ANDROID, 'ar')).toBe('Arabic');
    expect(pick(ANDROID, 'en')).toBe('English United Kingdom');
    expect(pick(ANDROID, 'fr')).toBe('French France');
    expect(pick([voice('X', 'en_GB')], 'en')).toBe('X');
    expect(pick([voice('Y', 'zh-Hans-CN'), voice('Z', 'EN-us')], 'en')).toBe('Z');
  });
  it('prefers the accents that children here are used to', () => {
    expect(pick([voice('Canada', 'fr-CA'), voice('France', 'fr-FR')], 'fr')).toBe('France');
  });
  it('tries the next best voice when one has failed', () => {
    expect(pick(IPAD, 'en', new Set(['com.apple.voice.premium.en-US.Ava']))).toBe('Samantha');
    expect(pick([IPAD[0]], 'ar', new Set([IPAD[0].voiceURI]))).toBeNull();
  });
});
