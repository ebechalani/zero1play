// The signs of braille and of Morse code for the letters of our three languages.
import { stripTashkeel, type Lang } from '@zero1/core';

export type Code = 'braille' | 'morse';

/** The first three rows of braille are the same in all languages with Latin letters. */
const LATIN_DOTS =
  'a1 b12 c14 d145 e15 f124 g1245 h125 i24 j245 k13 l123 m134 n1345 o135 p1234 q12345 r1235 s234 t2345 u136 v1236 w2456 x1346 y13456 z1356';
const FRENCH_DOTS = 'é123456 è2346 à12356 ç12346 ê126 â16 î146 ô1456 û156 ù23456 ë1246 ï12456 ü1256 œ246';
/** Unified Arabic braille. It is written from left to right, like all braille. */
const ARABIC_DOTS =
  'ا1 ب12 ت2345 ث1456 ج245 ح156 خ1346 د145 ذ2346 ر1235 ز1356 س234 ش146 ص12346 ض1246 ط23456 ظ123456 ع12356 غ126 ف124 ق12345 ك13 ل123 م134 ن1345 ه125 و2456 ي24';

const LATIN_MORSE =
  'a.- b-... c-.-. d-.. e. f..-. g--. h.... i.. j.--- k-.- l.-.. m-- n-. o--- p.--. q--.- r.-. s... t- u..- v...- w.-- x-..- y-.-- z--..';
const FRENCH_MORSE = 'é..-.. è.-..- à.--.- ç-.-..';
const ARABIC_MORSE =
  'ا.- ب-... ت- ث-.-. ج.--- ح.... خ--- د-.. ذ--.. ر.-. ز---. س... ش---- ص-..- ض...- ط..- ظ-.-- ع.-.- غ--. ف..-. ق--.- ك-.- ل.-.. م-- ن-. ه..-.. و.-- ي..';

const read = (...tables: string[]): ReadonlyMap<string, string> => new Map(tables.flatMap((table) => table.split(' ').map((entry) => [entry[0], entry.slice(1)] as const)));

/** A sign is the numbers of the raised dots ("145"), or shorts and longs ("-.."). In the order of the alphabet. */
const TABLES: Record<Code, Record<Lang, ReadonlyMap<string, string>>> = {
  braille: { en: read(LATIN_DOTS), fr: read(LATIN_DOTS, FRENCH_DOTS), ar: read(ARABIC_DOTS) },
  morse: { en: read(LATIN_MORSE), fr: read(LATIN_MORSE, FRENCH_MORSE), ar: read(ARABIC_MORSE) },
};

export const tableOf = (code: Code, lang: Lang) => TABLES[code][lang];
export const signOf = (code: Code, lang: Lang, letter: string) => TABLES[code][lang].get(letter) ?? '';

/** Letters that a child meets often enough to be asked for them. The table shows the others too. */
const RARE = new Set('âîôûùëïüœ');
export const lettersToLearn = (code: Code, lang: Lang) => [...tableOf(code, lang).keys()].filter((letter) => !RARE.has(letter));

/** Words for those who play without pictures. Only letters of the table, and nothing that needs two signs for one letter. */
export const WORDS: Record<Lang, readonly string[]> = {
  en: ['sun', 'map', 'star', 'moon', 'lamp', 'boat', 'robot', 'light', 'smile', 'cloud'],
  fr: ['clé', 'été', 'lune', 'chat', 'vélo', 'pain', 'robot', 'livre', 'fleur', 'école'],
  ar: ['قَمَر', 'شَمْس', 'نُور', 'بَيْت', 'بَاب', 'وَرْد', 'كِتَاب', 'سَلَام', 'قَارِب', 'مَطَر'],
};

/** What the voice gets for one of them. Nobody writes vowel marks in signs, but a voice guesses without them. */
export const saidWord = (lang: Lang, word: string) => WORDS[lang].find((one) => stripTashkeel(one) === word) ?? word;

/** Longer words do not fit on a phone, and shorter ones are no words. */
const [SHORTEST, LONGEST] = [3, 5];

/** The word as it is written in signs, or null when it cannot be: too long, two words, or a letter that is not in the table. */
export function wordFor(code: Code, lang: Lang, name: string): string | null {
  const plain = (lang === 'ar' ? name.normalize('NFC').replace(/\p{M}/gu, '') : name.normalize('NFC')).trim().toLowerCase();
  const letters = [...plain];
  const table = tableOf(code, lang);
  return letters.length >= SHORTEST && letters.length <= LONGEST && letters.every((letter) => table.has(letter)) ? plain : null;
}

/** How hard a sign is to read: fewer and shorter parts come first. */
export const weightOf = (sign: string) => [...sign].reduce((sum, part) => sum + (part === '-' ? 1.5 : 1), 0);
