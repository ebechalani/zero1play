// Two people who write in the same place at the same time. The one who saves last counts, and hears what it said before.
import { LANGS, type LocalizedText } from '@zero1/core';

/** Whether somebody else's text goes when `mine` is saved, although this person has never read it: when they began to write, it said what they have `seen`. */
export const isLost = (theirs: string, seen: string, mine: string): boolean => theirs !== '' && mine !== seen && theirs !== seen && theirs !== mine;

const textIn = (text: LocalizedText | undefined, lang: keyof LocalizedText) => text?.[lang]?.trim() ?? '';

/** What somebody has written, on top of what is there by now. A language that they left alone stays as it is. */
export const writeOver = (now: LocalizedText | undefined, seen: LocalizedText | undefined, mine: LocalizedText | undefined): LocalizedText =>
  Object.fromEntries(
    LANGS.flatMap((lang) => {
      const text = textIn(textIn(mine, lang) === textIn(seen, lang) ? now : mine, lang);
      return text ? [[lang, text]] : [];
    }),
  );

/** The texts that go lost by that. */
export const lostTexts = (now: LocalizedText | undefined, seen: LocalizedText | undefined, mine: LocalizedText | undefined): string[] =>
  LANGS.map((lang) => [textIn(now, lang), textIn(seen, lang), textIn(mine, lang)] as const).flatMap((texts) => (isLost(...texts) ? [texts[0]] : []));
