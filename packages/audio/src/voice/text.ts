import { stripTashkeel, type Lang } from '@zero1/core';

/** Characters per second at normal speed. Written Arabic leaves out the short vowels, so it needs fewer letters. */
const PACE: Record<Lang, number> = { en: 13, fr: 13, ar: 9 };

/** Roughly how long a voice needs for a text. Rather too long than too short. */
export function estimateSeconds(text: string, lang: Lang, rate = 1): number {
  const plain = stripTashkeel(text);
  // `125` is short to write and long to say.
  const digits = plain.match(/\p{Nd}/gu)?.length ?? 0;
  const pauses = plain.match(/[.!?؟…,،;؛:]/g)?.length ?? 0;
  return (0.5 + (plain.length + digits * 6) / PACE[lang] + pauses * 0.3) / rate;
}

/** Where to cut, best places first: between sentences, at a comma, between words. */
const BORDERS = [/(?<=[.!?؟…]["'”»)]*)\s+/, /(?<=[,،;؛:–—])\s+/, /\s+/];

/** Cuts a long text into parts of which each `fits`, without tearing sentences apart unless it must be. */
export function splitText(text: string, fits: (part: string) => boolean): string[] {
  // A line without a full stop still ends a thought.
  const clean = text.replace(/([\p{L}\p{M}\p{N}])[^\S\n]*\n\s*/gu, '$1. ').replace(/\s+/g, ' ').trim();
  return clean === '' ? [] : cut(clean, 0);

  function cut(part: string, level: number): string[] {
    if (fits(part) || level === BORDERS.length) return [part];
    const parts: string[] = [];
    for (const piece of part.split(BORDERS[level])) {
      const joined = parts.length > 0 ? `${parts[parts.length - 1]} ${piece}` : '';
      if (joined && fits(joined)) parts[parts.length - 1] = joined;
      else parts.push(...cut(piece, level + 1));
    }
    return parts;
  }
}
