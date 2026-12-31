// Numbers up to 1000 in words. A voice reads digits, too, but in Arabic it cannot know their
// ending: "خَمْسَةٌ أَكْبَرُ مِنِ اثْنَيْن".
import type { Lang } from '@zero1/core';

/** What a number does in an Arabic sentence. Only its form depends on it. */
export type Role = 'subject' | 'after-min' | 'object';

const EN = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function english(n: number): string {
  if (n < 20) return EN[n];
  if (n < 100) return EN_TENS[Math.floor(n / 10)] + (n % 10 ? `-${EN[n % 10]}` : '');
  if (n === 1000) return 'one thousand';
  return `${EN[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${english(n % 100)}` : ''}`;
}

const FR = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'.split(' ');
const FR_TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
function french(n: number): string {
  if (n < 20) return FR[n];
  if (n < 100) {
    const tens = Math.floor(n / 10);
    // Seventy and ninety count on from sixty and eighty: soixante-dix, quatre-vingt-onze.
    const rest = tens === 7 || tens === 9 ? (n % 10) + 10 : n % 10;
    if (rest === 0) return tens === 8 ? 'quatre-vingts' : FR_TENS[tens];
    return FR_TENS[tens] + ((rest === 1 || rest === 11) && tens < 8 ? ` et ${FR[rest]}` : `-${FR[rest]}`);
  }
  if (n === 1000) return 'mille';
  const hundreds = Math.floor(n / 100);
  const front = hundreds === 1 ? 'cent' : `${FR[hundreds]} cent`;
  if (n % 100 === 0) return hundreds === 1 ? front : `${front}s`;
  return `${front} ${french(n % 100)}`;
}

const AR = ['صِفْر', 'وَاحِد', '', 'ثَلَاثَة', 'أَرْبَعَة', 'خَمْسَة', 'سِتَّة', 'سَبْعَة', 'ثَمَانِيَة', 'تِسْعَة', 'عَشَرَة'];
/** Before the ending of twenty to ninety, and before the word for hundred. */
const AR_TENS = ['', '', 'عِشْر', 'ثَلَاث', 'أَرْبَع', 'خَمْس', 'سِتّ', 'سَبْع', 'ثَمَان', 'تِسْع'];
const ENDINGS: Record<Role, string> = { subject: '\u064C', 'after-min': '\u064D', object: '\u064B' };
const TWO: Record<Role, string> = { subject: 'انِ', 'after-min': 'يْنِ', object: 'يْنِ' };
const TWO_AT_END: Record<Role, string> = { subject: 'ان', 'after-min': 'يْن', object: 'يْن' };

/** At the end of a sentence nobody speaks the last vowel. */
function arabic(n: number, role: Role, isLast: boolean): string {
  const one = (word: string) => {
    const isObject = role === 'object' && !word.endsWith('ة');
    if (isObject) return `${word}\u064Bا`;
    return isLast ? word : word + ENDINGS[role];
  };
  const two = (stem: string) => stem + (isLast ? TWO_AT_END : TWO)[role];
  if (n === 1000) return one('أَلْف');
  if (n >= 100) {
    const [hundreds, rest] = [Math.floor(n / 100), n % 100];
    const before = isLast && rest === 0;
    const vowel = { subject: '\u064F', 'after-min': '\u0650', object: '\u064E' }[role];
    const front =
      hundreds === 1 ? `مِئَة${before ? '' : ENDINGS[role]}`
      : hundreds === 2 ? `مِئَت\u064E${(before ? TWO_AT_END : TWO)[role]}`
      : `${AR_TENS[hundreds]}${hundreds === 8 ? '\u0650' : vowel}مِئَة${before ? '' : '\u064D'}`;
    return rest === 0 ? front : `${front} وَ${joined(arabic(rest, role, isLast))}`;
  }
  if (n === 2) return two('اِثْن\u064E');
  if (n <= 10) return one(AR[n]);
  const end = isLast ? '' : '\u064E';
  if (n === 11) return `أَحَدَ عَشَر${end}`;
  if (n === 12) return `${role === 'subject' ? 'اِثْنَا' : 'اِثْنَيْ'} عَشَر${end}`;
  if (n < 20) return `${AR[n - 10]}\u064E عَشَر${end}`;
  const tens = `${AR_TENS[Math.floor(n / 10)]}${role === 'subject' ? '\u064Fون' : '\u0650ين'}${end}`;
  return n % 10 === 0 ? tens : `${arabic(n % 10, role, false)} وَ${tens}`;
}
/** Two and twelve lose their first vowel after another word. */
const joined = (word: string) => word.replace(/^اِ/, 'ا');

export function numberWord(n: number, lang: Lang, role: Role = 'subject', isLast = true): string {
  if (lang === 'en') return english(n);
  if (lang === 'fr') return french(n);
  return arabic(n, role, isLast);
}

/** Inside a sentence two loses its first vowel, and "from two" is spoken as one: مِنِ اثْنَيْن. */
export const smooth = (sentence: string) => sentence.replace(/مِنْ اِ/g, 'مِنِ ا').replace(/ اِ/g, ' ا');
