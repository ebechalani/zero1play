// What a sign is called. In English and French the voice of the device knows it.
import { stripTashkeel, type Lang } from '@zero1/core';

const ARABIC: Record<string, string> = {
  ا: 'أَلِف', ب: 'بَاء', ت: 'تَاء', ث: 'ثَاء', ج: 'جِيم', ح: 'حَاء', خ: 'خَاء', د: 'دَال', ذ: 'ذَال', ر: 'رَاء', ز: 'زَاي', س: 'سِين', ش: 'شِين', ص: 'صَاد',
  ض: 'ضَاد', ط: 'طَاء', ظ: 'ظَاء', ع: 'عَيْن', غ: 'غَيْن', ف: 'فَاء', ق: 'قَاف', ك: 'كَاف', ل: 'لَام', م: 'مِيم', ن: 'نُون', ه: 'هَاء', و: 'وَاو', ي: 'يَاء',
  ء: 'هَمْزَة', أ: 'أَلِفٌ عَلَيْهَا هَمْزَة', إ: 'أَلِفٌ تَحْتَهَا هَمْزَة', آ: 'أَلِفٌ عَلَيْهَا مَدَّة', ؤ: 'وَاوٌ عَلَيْهَا هَمْزَة', ئ: 'يَاءٌ عَلَيْهَا هَمْزَة', ة: 'تَاءٌ مَرْبُوطَة', ى: 'أَلِفٌ مَقْصُورَة', لا: 'لَام أَلِف',
};

/** The words for the voice. A letter has one name in all its forms. A capital letter is read as a letter, a small one often as a word. */
export const nameOfSign = (sign: string, lang: Lang): string => (lang === 'ar' ? (ARABIC[stripTashkeel(sign)] ?? sign) : sign.toLocaleUpperCase(lang));
