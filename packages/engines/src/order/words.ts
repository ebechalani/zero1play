// Words for the alphabet, no two with the same first letter in one language. And what letters are called.
import type { Lang } from '@zero1/core';

export const WORDS: Record<Lang, readonly string[]> = {
  en: 'apple ball cat dog egg fish goat hat ice jam key lion moon nest orange pen queen rain sun tree van water yellow zebra'.split(' '),
  fr: 'arbre ballon chat dent eau fleur glace herbe image jupe kiwi lune maison nid orange pomme quatre robe soleil table usine vache wagon yeux zèbre'.split(' '),
  ar: 'أَسَد بَيْت تُفَّاح ثَعْلَب جَمَل حِصَان خُبْز دُبّ ذِئْب رُمَّان زَهْرَة سَمَكَة شَمْس صَابُون ضِفْدَع طَاوُوس ظَرْف عِنَب غَزَال فِيل قَمَر كَلْب لَيْمُون مَوْز نَحْلَة هِلَال وَرْدَة يَد'.split(' '),
};

/** In the order of the alphabet. A voice would read the sign alone in many ways. */
const ARABIC_NAMES = 'أَلِف بَاء تَاء ثَاء جِيم حَاء خَاء دَال ذَال رَاء زَاي سِين شِين صَاد ضَاد طَاء ظَاء عَيْن غَيْن فَاء قَاف كَاف لَام مِيم نُون هَاء وَاو يَاء'.split(' ');

export const nameOfLetter = (letter: string, alphabet: readonly string[], lang: Lang) => (lang === 'ar' ? (ARABIC_NAMES[alphabet.indexOf(letter)] ?? letter) : letter);
