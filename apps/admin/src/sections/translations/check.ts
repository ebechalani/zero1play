// What must stay in a text, and what is worth a hint. The tests of the app are as strict with its own texts.
import type { Lang } from '@zero1/core';
import { phraseProblems, typeset, unvowelledWords, type Phrase } from '@zero1/i18n';
import { isForChildren } from '@zero1/i18n/check.ts';

/** One line without spaces too many. A part of a sentence, such as ", ", keeps those at its ends. */
export function tidy(text: string, builtIn: string): string {
  const words = text.replace(/\s+/g, ' ').trim();
  return words && `${/^\s/.test(builtIn) ? ' ' : ''}${words}${/\s$/.test(builtIn) ? ' ' : ''}`;
}

/** The app shows both alike: straight apostrophes become curved ones, for example. */
export const isSame = (text: string, other: string, lang: Lang) => typeset(text, lang) === typeset(other, lang);

/** The parts in braces that the app fills in, such as {name}. */
const slots = (text: string): string[] => [...new Set(text.match(/\{\w+\}/g))];
const NUMBER = '{count}';

/** A form for a single number may say it as a word: "one star". */
const isForOneNumber = ({ form }: Phrase, lang: Lang) => form === 'zero' || form === 'two' || (form === 'one' && lang !== 'fr');

export interface Gaps {
  /** Without these the app has no place for a name or a number. */
  missing: string[];
  /** The app knows nothing about these, and would show them with their braces. */
  unknown: string[];
}
export function gapsOf(phrase: Phrase, lang: Lang, text: string): Gaps {
  const [has, needs] = [slots(text), slots(phrase[lang])];
  const known = phrase.form ? [...needs, NUMBER] : needs;
  return {
    missing: needs.filter((slot) => !has.includes(slot) && !(slot === NUMBER && isForOneNumber(phrase, lang))),
    unknown: has.filter((slot) => !known.includes(slot)),
  };
}

/** An empty text is fine: it brings back the one of the app. */
export function canBeSaved(phrase: Phrase, lang: Lang, text: string): boolean {
  if (!text) return true;
  const { missing, unknown } = gapsOf(phrase, lang, text);
  return missing.length === 0 && unknown.length === 0;
}

const HINTS = { 'an emoji': 'emoji', 'no space before a sign': 'space', 'a sign that is not Arabic': 'sign' } as const;
export type Hint = (typeof HINTS)[keyof typeof HINTS];

export function hintsOf(lang: Lang, text: string): Hint[] {
  const alone: Phrase = { id: '', en: '', fr: '', ar: '', [lang]: text, form: 'other' };
  return phraseProblems(alone).flatMap((problem) => HINTS[problem.slice('en: '.length) as keyof typeof HINTS] ?? []);
}

/** The words without vowel marks in a text that is there for children. */
export const bareWords = (phrase: Phrase, lang: Lang, text: string): string[] => (lang === 'ar' && isForChildren(phrase.ar) ? unvowelledWords(text) : []);
