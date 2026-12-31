// The alphabets that children sing, in their order.
import type { Lang } from '@zero1/core';

const LATIN = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

/** Each letter with its name, because a voice cannot guess it from the letter alone. */
export const ARABIC_NAMES: Record<string, string> = {
  ا: 'أَلِف', ب: 'بَاء', ت: 'تَاء', ث: 'ثَاء', ج: 'جِيم', ح: 'حَاء', خ: 'خَاء', د: 'دَال', ذ: 'ذَال', ر: 'رَاء', ز: 'زَاي', س: 'سِين', ش: 'شِين', ص: 'صَاد',
  ض: 'ضَاد', ط: 'طَاء', ظ: 'ظَاء', ع: 'عَيْن', غ: 'غَيْن', ف: 'فَاء', ق: 'قَاف', ك: 'كَاف', ل: 'لَام', م: 'مِيم', ن: 'نُون', ه: 'هَاء', و: 'وَاو', ي: 'يَاء',
};
const ARABIC = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'];

/** Arabic has no capitals. */
export const alphabetOf = (lang: Lang, isSmall: boolean): string[] => (lang === 'ar' ? ARABIC : isSmall ? LATIN.map((letter) => letter.toLowerCase()) : LATIN);
