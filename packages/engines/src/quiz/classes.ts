// The classes of words, and which of them stand in which sentence. The sentences themselves are only loaded with the stage.
import type { Difficulty, Lang } from '@zero1/core';

export const CLASSES = ['noun', 'verb', 'adjective', 'pronoun', 'article', 'adverb', 'particle'] as const;
export type WordClass = (typeof CLASSES)[number];

/** How a class is written in the sentences. */
export const SIGN_OF: Record<WordClass, string> = { noun: 'n', verb: 'v', adjective: 'a', pronoun: 'p', article: 't', adverb: 'd', particle: 'h' };
export const classOf = (sign: string): WordClass | undefined => CLASSES.find((one) => SIGN_OF[one] === sign);

const EUROPEAN: Record<Difficulty, readonly WordClass[]> = { 1: ['verb', 'noun'], 2: ['noun', 'verb'], 3: ['adjective', 'pronoun', 'adverb', 'article'] };
/** Arabic grammar has three classes. Two kinds of nouns get a name of their own at the last level. */
const ARABIC: Record<Difficulty, readonly WordClass[]> = { 1: ['verb', 'noun', 'particle'], 2: ['noun', 'verb', 'particle'], 3: ['adjective', 'pronoun'] };
export const usualClasses = (lang: Lang, level: Difficulty) => (lang === 'ar' ? ARABIC : EUROPEAN)[level];

/** The classes of all words, sentence by sentence. A test compares this with the sentences. */
const LIKE_ENGLISH = { 1: 'tnv tnv tnv tnvtn nvn tnvtn tnvn onvtn', 2: 'tnvtnotn tnvotnv tnvtnotn tnvovtn nvtnonon tnvtnotn tnotnvotn tnvtnovtn' };
const TAGS: Record<Lang, Record<Difficulty, string>> = {
  en: { ...LIKE_ENGLISH, 3: 'tandvtan pdvan pdvtan tandvtan pdvtan pdvtanotan tandvtan pdvtanopvd' },
  fr: {
    1: 'tnv tnv tnv tnvtn tnvtn tnvtn tnvtn nvtn',
    2: 'tnvtnotn tnvotnv tnvtnotn tnvovtn nvtnotn tnvtnotn tnotnvotn tnvtnovtn',
    3: 'tanvdtan pvdtna pvdotan tanvdtna pvdtna pvdtnaotna tnavdtan pvdtanopvd',
  },
  ar: {
    1: 'vnhn vnn vnn vnhn vnhn vnhn vnn vnhn',
    2: 'vnnhvn hvnhn hvnhn vnhnhn vnnhvn hvnhn vnhnhn vnhnhn',
    3: 'pvna pvna pvhna pvna vnana pvnahna vnana pvnahna',
  },
};

export interface Place {
  level: Difficulty;
  index: number;
  /** How many words it has, and how many of them are looked for. */
  words: number;
  targets: number;
}

/** Where words of this class can be found: in the sentences of this level, or in the nearest others. */
export function placesOf(ask: WordClass, lang: Lang, level: Difficulty): Place[] {
  const levels = [level, ...([1, 2, 3] as const).filter((other) => other !== level)];
  for (const from of levels) {
    // What describes and what stands for a person are nouns in Arabic, too. Nobody asks for nouns where they have names of their own.
    if (lang === 'ar' && from === 3 && ask === 'noun') continue;
    const places = TAGS[lang][from].split(' ').flatMap((tags, index) => {
      const targets = [...tags].filter((sign) => sign === SIGN_OF[ask]).length;
      return targets > 0 ? { level: from, index, words: tags.length, targets } : [];
    });
    if (places.length > 0) return places;
  }
  return [];
}
