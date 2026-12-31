// Names of days and months, and how people say a date, in three languages. It is read aloud, too, so Arabic
// has all its vowel marks. A word at the end of a sentence has none on its last letter.
import type { Lang } from '@zero1/core';
import { monthOf, weekdayOf, type Day } from './dates.ts';

export type MonthNames = 'levant' | 'other';
type Words = Record<Lang, readonly string[]>;

/* ---------- Days of the week ---------- */

const DAYS: Words = {
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  fr: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
  ar: ['الِاثْنَيْن', 'الثُّلَاثَاء', 'الْأَرْبِعَاء', 'الْخَمِيس', 'الْجُمُعَة', 'السَّبْت', 'الْأَحَد'],
};
/** For narrow columns. */
const SHORT_DAYS: Words = {
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  fr: ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'],
  // As on many wall calendars, without the article.
  ar: ['اِثْنَيْن', 'ثُلَاثَاء', 'أَرْبِعَاء', 'خَمِيس', 'جُمُعَة', 'سَبْت', 'أَحَد'],
};
export const dayName = (weekday: number, lang: Lang) => DAYS[lang][weekday];
export const shortDayName = (weekday: number, lang: Lang) => SHORT_DAYS[lang][weekday];
/** After "the day of" and before another word. Only Arabic changes. */
export const dayBefore = (weekday: number, lang: Lang) => dayName(weekday, lang) + (lang === 'ar' ? '\u0650' : '');

/* ---------- Months and seasons ---------- */

const MONTHS: Words = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  ar: ['كَانُونُ الثَّانِي', 'شُبَاط', 'آذَار', 'نَيْسَان', 'أَيَّار', 'حَزِيرَان', 'تَمُّوز', 'آب', 'أَيْلُول', 'تِشْرِينُ الْأَوَّل', 'تِشْرِينُ الثَّانِي', 'كَانُونُ الْأَوَّل'],
};
const OTHER_MONTHS = ['يَنَايِر', 'فِبْرَايِر', 'مَارِس', 'أَبْرِيل', 'مَايُو', 'يُونْيُو', 'يُولْيُو', 'أَغُسْطُس', 'سِبْتَمْبَر', 'أُكْتُوبَر', 'نُوفَمْبَر', 'دِيسَمْبَر'];
export const monthName = (month: number, lang: Lang, names: MonthNames) => (lang === 'ar' && names === 'other' ? OTHER_MONTHS : MONTHS[lang])[month];
/** After "of" and "after". In Arabic the first of two words changes: مِنْ كَانُونِ الثَّانِي. */
export const monthAfter = (month: number, lang: Lang, names: MonthNames) => monthName(month, lang, names).replace('نُ ', 'نِ ');

const SEASONS: Words = {
  en: ['winter', 'spring', 'summer', 'autumn'],
  fr: ['hiver', 'printemps', 'été', 'automne'],
  ar: ['الشِّتَاء', 'الرَّبِيع', 'الصَّيْف', 'الْخَرِيف'],
};
export const seasonName = (season: number, lang: Lang) => SEASONS[lang][season];

/* ---------- The second Tuesday ---------- */

/** The rank 0 is the last one. */
const RANKS: Words = {
  en: ['last', 'first', 'second', 'third', 'fourth'],
  fr: ['dernier', 'premier', 'deuxième', 'troisième', 'quatrième'],
  ar: ['الْأَخِير', 'الْأَوَّل', 'الثَّانِي', 'الثَّالِث', 'الرَّابِع'],
};
/** Short, for a small leaf. */
const RANK_SIGNS: Words = { en: ['last', '1st', '2nd', '3rd', '4th'], fr: ['dernier', '1er', '2e', '3e', '4e'], ar: RANKS.ar };
export const rankSign = (rank: number, lang: Lang) => RANK_SIGNS[lang][rank];
export const rankName = (rank: number, lang: Lang) => RANKS[lang][rank];

/* ---------- The 14th of March ---------- */

const AR_FIRST = ['', 'الْأَوَّل', 'الثَّانِي', 'الثَّالِث', 'الرَّابِع', 'الْخَامِس', 'السَّادِس', 'السَّابِع', 'الثَّامِن', 'التَّاسِع', 'الْعَاشِر'];
const AR_TEENS = ['', 'الْحَادِيَ', 'الثَّانِيَ', 'الثَّالِثَ', 'الرَّابِعَ', 'الْخَامِسَ', 'السَّادِسَ', 'السَّابِعَ', 'الثَّامِنَ', 'التَّاسِعَ'];
const AR_TENS = ['', '', 'الْعِشْرُون', 'الثَّلَاثُون'];

/** الثَّالِثُ وَالْعِشْرُون */
function arabicOrdinal(day: number): string {
  if (day <= 10) return AR_FIRST[day];
  if (day < 20) return `${AR_TEENS[day - 10]} عَشَر`;
  const tens = AR_TENS[Math.floor(day / 10)];
  const ones = day % 10;
  if (ones === 0) return tens;
  return `${ones === 1 ? 'الْحَادِي' : ones === 2 ? 'الثَّانِي' : `${AR_FIRST[ones]}\u064F`} وَ${tens}`;
}
/** The last vowel comes back when the sentence goes on: الرَّابِعُ مِنْ, الرَّابِعَ عَشَرَ مِنْ, الْعِشْرُونَ مِنْ. */
const goingOn = (ordinal: string) => (ordinal.endsWith('ي') ? ordinal : ordinal + (/(عَشَر|ُون)$/.test(ordinal) ? '\u064E' : '\u064F'));

const englishEnding = (day: number) => (day > 10 && day < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][day % 10] ?? 'th'));

/** "14th", "14", "الرَّابِعَ عَشَر", and with its month "14th of March", "14 mars", "الرَّابِعَ عَشَرَ مِنْ آذَار". */
export function dateWords({ page, day }: Day, lang: Lang, names?: MonthNames): string {
  const month = names && monthAfter(monthOf(page), lang, names);
  if (lang === 'ar') return month ? `${goingOn(arabicOrdinal(day))} مِنْ ${month}` : arabicOrdinal(day);
  if (lang === 'fr') return `${day === 1 ? '1er' : day}${month ? ` ${month}` : ''}`;
  return `${day}${englishEnding(day)}${month ? ` of ${month}` : ''}`;
}

/** What is filled into sentences about a day. */
export const dayParts = (day: Day, lang: Lang, names?: MonthNames) => ({ weekday: dayBefore(weekdayOf(day), lang), date: dateWords(day, lang, names) });

/* ---------- Nine days ---------- */

/** After a preposition. */
const AR_FEW = ['', '', '', 'ثَلَاثَةِ', 'أَرْبَعَةِ', 'خَمْسَةِ', 'سِتَّةِ', 'سَبْعَةِ', 'ثَمَانِيَةِ', 'تِسْعَةِ', 'عَشَرَةِ'];
const AR_UPTO_19 = ['', 'أَحَدَ', 'اثْنَيْ', 'ثَلَاثَةَ', 'أَرْبَعَةَ', 'خَمْسَةَ', 'سِتَّةَ', 'سَبْعَةَ', 'ثَمَانِيَةَ', 'تِسْعَةَ'];
const AR_ONES = ['', 'وَاحِدٍ', 'اثْنَيْنِ', 'ثَلَاثَةٍ', 'أَرْبَعَةٍ', 'خَمْسَةٍ', 'سِتَّةٍ', 'سَبْعَةٍ', 'ثَمَانِيَةٍ', 'تِسْعَةٍ'];
const AR_NOUNS = {
  day: ['يَوْم', 'يَوْمَيْن', 'أَيَّام', 'يَوْمًا'],
  month: ['شَهْر', 'شَهْرَيْن', 'أَشْهُر', 'شَهْرًا'],
} as const;
const NOUNS = {
  en: { day: ['day', 'days'], month: ['month', 'months'] },
  fr: { day: ['jour', 'jours'], month: ['mois', 'mois'] },
} as const;

/** "9 days", "9 jours", "تِسْعَةِ أَيَّام" as it is said after "in" and "before". */
export function lengthWords(count: number, noun: 'day' | 'month', lang: Lang): string {
  if (lang !== 'ar') return `${count} ${NOUNS[lang][noun][count === 1 ? 0 : 1]}`;
  const [one, two, few, many] = AR_NOUNS[noun];
  if (count === 1) return one;
  if (count === 2) return two;
  if (count <= 10) return `${AR_FEW[count]} ${few}`;
  if (count < 20) return `${AR_UPTO_19[count - 10]} عَشَرَ ${many}`;
  const tens = count < 30 ? 'عِشْرِينَ' : 'ثَلَاثِينَ';
  return `${count % 10 === 0 ? tens : `${AR_ONES[count % 10]} وَ${tens}`} ${many}`;
}
/** بَعْدَ تِسْعَةِ أَيَّام. The other languages can read a digit aloud, and Arabic would not know its ending. */
export const arabicFromNow = (days: number, isAgo: boolean) => (days === 1 ? (isAgo ? 'أَمْسِ' : 'غَدًا') : `${isAgo ? 'قَبْلَ' : 'بَعْدَ'} ${lengthWords(days, 'day', 'ar')}`);
