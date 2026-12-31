// What a voice says for a letter. Arabic letters have names; the others are read as they are.
import type { Lang } from '@zero1/core';

const NAMES =
  'ا أَلِف ب بَاء ت تَاء ث ثَاء ج جِيم ح حَاء خ خَاء د دَال ذ ذَال ر رَاء ز زَاي س سِين ش شِين ص صَاد ض ضَاد ط طَاء ظ ظَاء ع عَيْن غ غَيْن ف فَاء ق قَاف ك كَاف ل لَام م مِيم ن نُون ه هَاء و وَاو ي يَاء'.split(' ');
const ARABIC = new Map(NAMES.flatMap((letter, i) => (i % 2 === 0 ? [[letter, NAMES[i + 1]] as const] : [])));

export const nameOfLetter = (letter: string, lang: Lang) => (lang === 'ar' && ARABIC.get(letter)) || letter;

/** Capital letters are easier to know from each other. French ones keep their accents. */
export const written = (letter: string, lang: Lang) => (lang === 'ar' ? letter : letter.toLocaleUpperCase(lang));
