// Words as they are played with: letter by letter, each with the vowel marks that stand on it.
import type { Lang, Resource } from '@zero1/core';
import { ACCENTS, ALPHABET } from '@zero1/engine-sdk/pads/layouts.ts';
import { matches, plainSign } from '@zero1/engine-sdk/pads/match.ts';

/** One place of a word. `marks` are the Arabic vowel marks: children see them and are never asked for them. */
export interface Letter {
  sign: string;
  marks: string;
}

const MARK = /\p{Mn}/u;
/** Spaces, hyphens and apostrophes stand in the word already. */
export const isGiven = (sign: string) => /[ ’-]/.test(sign);

export function lettersOf(word: string): Letter[] {
  const letters: Letter[] = [];
  for (const sign of word) {
    if (MARK.test(sign) && letters.length > 0) letters.at(-1)!.marks += sign;
    else letters.push({ sign, marks: '' });
  }
  return letters;
}

/** The letters that somebody has to find. */
export const lengthOf = (word: string) => lettersOf(word).filter(({ sign }) => !isGiven(sign)).length;

const KNOWN: Record<Lang, ReadonlySet<string>> = {
  en: new Set(ALPHABET.en),
  fr: new Set([...ALPHABET.fr, ...ACCENTS.fr, ...'äöüÿæ']),
  ar: new Set([...ALPHABET.ar, ...'ءأإآؤئةى']),
};

/** The name of a picture with its vowel marks, or null when it has none or is written with signs that are no letters. */
export function wordOf(resource: Resource, lang: Lang): string | null {
  const word = resource.name[lang]?.normalize('NFC').replace(/\u0640/g, '').replace(/[ʼ']/g, '’').replace(/\s+/g, ' ').trim();
  if (!word) return null;
  const letters = lettersOf(word);
  return letters.some(({ sign }) => !isGiven(sign)) && letters.every(({ sign }) => isGiven(sign) || KNOWN[lang].has(sign.toLowerCase())) ? word : null;
}

/** Nobody has a key for œ. Its first letter is welcome, and so is its second one. */
const PARTS: Record<string, string> = { œ: 'oe', æ: 'ae' };

/** Whether a typed letter is good for this place. e is accepted for é, and ا for أ: the word shows how it is written. */
export const fits = (typed: string, wanted: string) => matches(typed, wanted, { loose: true }) || Boolean(PARTS[wanted.toLowerCase()]?.includes(plainSign(typed)));

/** Letters that are easily taken for each other when a word is written, so that a question must not depend on them. */
const KIN = ['اأإآىء', 'وؤء', 'يئىء', 'تة', 'هة'];
const known = new Map<string, boolean>();
/** Remembers its answers: a game asks for the same few hundred pairs again and again. */
export function areKin(one: string, other: string): boolean {
  const pair = one + other;
  const isKin = known.get(pair) ?? (fits(one, other) || fits(other, one) || KIN.some((kin) => kin.includes(one) && kin.includes(other)));
  known.set(pair, isKin);
  return isKin;
}

/** Arabic letters that are not joined to the one after them. */
const ALONE = 'اأإآٱدذرزوؤةىء';
/** Whether two neighbours in a word are written in one stroke. */
export const areJoined = (one: string | undefined, next: string | undefined) => /[\u0621-\u064A]/.test(one ?? '') && /[\u0622-\u064A]/.test(next ?? '') && !ALONE.includes(one!);
