import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group, type Entry } from './define.ts';

/** Y is both: a vowel to French teachers, a consonant to English ones. */
const isVowel = (letter: string) => 'aeiouy'.includes(letter);
const isConsonant = (letter: string) => !'aeiou'.includes(letter);

const latin = (letter: string): Entry => {
  const capital = letter.toUpperCase();
  return { words: [capital, capital, capital], tags: ['Latin', 'English', 'French', ...(isVowel(letter) ? ['vowel'] : []), ...(isConsonant(letter) ? ['consonant'] : [])] };
};

/** The letter, and its name in Latin and in Arabic script. The Latin names are those of the ids, because "ha" and "ta" exist twice. */
const ARABIC = {
  alif: ['ا', 'alif', 'أَلِف'],
  ba: ['ب', 'ba', 'بَاء'],
  ta: ['ت', 'ta', 'تَاء'],
  tha: ['ث', 'tha', 'ثَاء'],
  jim: ['ج', 'jim', 'جِيم'],
  hah: ['ح', 'hah', 'حَاء'],
  kha: ['خ', 'kha', 'خَاء'],
  dal: ['د', 'dal', 'دَال'],
  dhal: ['ذ', 'dhal', 'ذَال'],
  ra: ['ر', 'ra', 'رَاء'],
  zay: ['ز', 'zay', 'زَاي'],
  sin: ['س', 'sin', 'سِين'],
  shin: ['ش', 'chin', 'شِين'],
  sad: ['ص', 'sad', 'صَاد'],
  dad: ['ض', 'dad', 'ضَاد'],
  tah: ['ط', 'tah', 'طَاء'],
  zah: ['ظ', 'zah', 'ظَاء'],
  ayn: ['ع', 'ayn', 'عَيْن'],
  ghayn: ['غ', 'ghayn', 'غَيْن'],
  fa: ['ف', 'fa', 'فَاء'],
  qaf: ['ق', 'qaf', 'قَاف'],
  kaf: ['ك', 'kaf', 'كَاف'],
  lam: ['ل', 'lam', 'لَام'],
  mim: ['م', 'mim', 'مِيم'],
  nun: ['ن', 'noun', 'نُون'],
  ha: ['ه', 'ha', 'هَاء'],
  waw: ['و', 'waw', 'وَاو'],
  ya: ['ي', 'ya', 'يَاء'],
} as const;

/** The l of the article disappears before these: "ash-shams", the sun. Before the others it is heard: "al-qamar", the moon. */
const SUN_LETTERS = 'تثدذرزسشصضطظلن';

const arabic = ([letter, french, name]: readonly [string, string, string], english: string): Entry => ({
  words: [letter, letter, letter],
  alt: text(`letter ${english}`, `lettre ${french}`, name),
  tags: ['Arabic', SUN_LETTERS.includes(letter) ? 'sun letter' : 'moon letter'],
});

export default group<typeof CORE_IDS['letters']>(
  { kind: 'letter', category: 'letters', tags: ['letter', 'alphabet'], worlds: ['letter-forest'] },
  Object.fromEntries([
    ...[...'abcdefghijklmnopqrstuvwxyz'].map((letter) => [`letter-en-${letter}`, latin(letter)]),
    ...Object.entries(ARABIC).map(([id, letter]) => [`letter-ar-${id}`, arabic(letter, id)]),
  ]),
);
