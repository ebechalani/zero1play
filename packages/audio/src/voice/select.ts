import { LANG_INFO, type Lang } from '@zero1/core';
import type { DeviceVoice } from './platform.ts';

/** Some Android devices use the older three-letter codes. */
const LONG_CODES: Record<string, Lang> = { eng: 'en', fra: 'fr', fre: 'fr', ara: 'ar', arb: 'ar' };

/** Splits `en-GB`, `en_GB`, `eng-GBR` or `ar-001` into language and region. */
function readTag(tag: string): { lang: string; region: string } {
  const [lang, ...rest] = tag.toLowerCase().split(/[-_]/);
  return { lang: LONG_CODES[lang] ?? lang, region: rest.find((part) => /^([a-z]{2,3}|\d{3})$/.test(part)) ?? '' };
}

/** How vendors call their better voices. The addresses contain these words in English on every system. */
const NATURAL = /natural|neural|premium|enhanced|siri|wavenet/i;
/** Apple's joke voices and its retro ones from the nineties. They come last, even behind online voices. */
const RETRO =
  /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|eddy|flo|fred|good news|grandma|grandpa|hysterical|jester|junior|kathy|organ|pipe organ|princess|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i;

/** Penalty points, the most important reason first. */
function penalties(voice: DeviceVoice, lang: Lang): number[] {
  const { region } = readTag(voice.lang);
  const wanted = LANG_INFO[lang].speech.map((tag) => readTag(tag).region);
  const place = wanted.findIndex((code) => (code === '' ? region === '' : region.startsWith(code)));
  return [
    RETRO.test(voice.name) ? 1 : 0,
    voice.localService ? 0 : 1,
    NATURAL.test(`${voice.name} ${voice.voiceURI}`) ? 0 : 1,
    place < 0 ? wanted.length : place,
    voice.default ? 0 : 1,
  ];
}

/**
 * The best voice for a language: one that works offline, then one that sounds
 * natural, then one from the preferred region. Null when the device has no voice
 * for the language. Reading Arabic with an English voice would teach nonsense.
 */
export function chooseVoice(voices: readonly DeviceVoice[], lang: Lang, avoid: ReadonlySet<string> = new Set()): DeviceVoice | null {
  const candidates = voices
    .filter((voice) => readTag(voice.lang).lang === lang && !avoid.has(voice.voiceURI))
    .map((voice) => ({ voice, points: penalties(voice, lang) }));
  // The first reason that makes a difference decides. Equals stay in the order of the device.
  candidates.sort((a, b) => a.points.map((value, i) => value - b.points[i]).find((difference) => difference !== 0) ?? 0);
  return candidates[0]?.voice ?? null;
}
