// Words as they are typed: letter by letter, without vowel marks.
import { pickText, stripTashkeel, type Lang, type Resource } from '@zero1/core';

/** The two alphabets, in their order. */
export const LETTERS = { latin: 'abcdefghijklmnopqrstuvwxyz', arabic: 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي' };
export const alphabetOf = (lang: Lang): string[] => [...(lang === 'ar' ? LETTERS.arabic : LETTERS.latin)];

/** Arabic letters that are not joined to the one after them. */
export const ALONE = 'اأإآٱدذرزوؤةىء';
const LINE = '\u0640';
/** A letter as it looks at the beginning of a word, with the short line that leads on. */
export const beginning = (letter: string) => (ALONE.includes(letter) ? letter : letter + LINE);

/** More letters do not fit into one row on a phone. */
export const LONGEST_WORD = 12;
/** Nobody has to type these. They stand in the word already. */
export const isGiven = (sign: string) => /[ ’'-]/.test(sign);
const TYPABLE = { latin: /^[a-zàâäçéèêëîïôöùûüœæ ’'-]+$/, arabic: /^[\u0621-\u063A\u0641-\u064A ]+$/ };

/** A name in the letters that are on the keys, or null when it cannot be typed or is too long. */
export function wordOf(resource: Resource, lang: Lang): string | null {
  const name = resource.name[lang]?.trim();
  if (!name) return null;
  const word = stripTashkeel(pickText(resource.name, lang)).normalize('NFC').trim().toLowerCase().replace(/'/g, '’').replace(/\s+/g, ' ');
  return TYPABLE[lang === 'ar' ? 'arabic' : 'latin'].test(word) && [...word].length <= LONGEST_WORD ? word : null;
}
export const lettersIn = (word: string) => [...word].filter((sign) => !isGiven(sign)).length;
