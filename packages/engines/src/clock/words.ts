// How people say what time it is, in three languages. It is read aloud, too, so Arabic has all its vowel marks.
import type { Lang } from '@zero1/core';
import { dialHour, hourOf, HOUR, minuteOf } from './times.ts';

/* ---------- English ---------- */

const EN_ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];
const enNumber = (n: number) => EN_ONES[n] ?? EN_TENS[Math.floor(n / 10)] + (n % 10 ? `-${EN_ONES[n % 10]}` : '');

function english(time: number): string {
  const minutes = minuteOf(time);
  const hour = EN_ONES[dialHour(time)];
  if (minutes === 0) return `${hour} o’clock`;
  const isPast = minutes <= 30;
  const count = isPast ? minutes : HOUR - minutes;
  const part = count === 15 ? 'a quarter' : count === 30 ? 'half' : count % 5 === 0 ? enNumber(count) : `${enNumber(count)} ${count === 1 ? 'minute' : 'minutes'}`;
  return isPast ? `${part} past ${hour}` : `${part} to ${EN_ONES[dialHour(time + HOUR)]}`;
}

/* ---------- French ---------- */

const FR_ONES = 'zéro une deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'.split(' ');
const FR_TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante'];
/** Minutes are feminine: "vingt et une". */
const frNumber = (n: number) => FR_ONES[n] ?? FR_TENS[Math.floor(n / 10)] + (n % 10 === 0 ? '' : n % 10 === 1 ? ' et une' : `-${FR_ONES[n % 10]}`);

const frHour = (time: number) => {
  const hour = hourOf(time);
  if (hour === 0) return 'minuit';
  if (hour === 12) return 'midi';
  return hour % 12 === 1 ? 'une heure' : `${FR_ONES[hour % 12]} heures`;
};

function french(time: number): string {
  const minutes = minuteOf(time);
  const hour = frHour(time);
  if (minutes === 0) return hour;
  if (minutes === 15) return `${hour} et quart`;
  // Noon and midnight are masculine, an hour is not.
  if (minutes === 30) return `${hour} ${hourOf(time) % 12 === 0 ? 'et demi' : 'et demie'}`;
  if (minutes === 45) return `${frHour(time + HOUR)} moins le quart`;
  if (minutes > 30 && minutes % 5 === 0) return `${frHour(time + HOUR)} moins ${frNumber(HOUR - minutes)}`;
  return `${hour} ${frNumber(minutes)}`;
}

/* ---------- Arabic ---------- */

/** Before another word. At the end of a sentence nobody speaks the last vowel. */
const AR_HOURS = ['', 'الْوَاحِدَةُ', 'الثَّانِيَةُ', 'الثَّالِثَةُ', 'الرَّابِعَةُ', 'الْخَامِسَةُ', 'السَّادِسَةُ', 'السَّابِعَةُ', 'الثَّامِنَةُ', 'التَّاسِعَةُ', 'الْعَاشِرَةُ', 'الْحَادِيَةَ عَشْرَةَ', 'الثَّانِيَةَ عَشْرَةَ'];
const AR_FEW = ['', '', '', 'ثَلَاثُ', 'أَرْبَعُ', 'خَمْسُ', 'سِتُّ', 'سَبْعُ', 'ثَمَانِي', 'تِسْعُ', 'عَشْرُ'];
const AR_TEENS = ['', 'إِحْدَى', 'اثْنَتَا', 'ثَلَاثَ', 'أَرْبَعَ', 'خَمْسَ', 'سِتَّ', 'سَبْعَ', 'ثَمَانِيَ', 'تِسْعَ'];
const AR_ONES = ['', 'إِحْدَى', 'اثْنَتَانِ', 'ثَلَاثٌ', 'أَرْبَعٌ', 'خَمْسٌ', 'سِتٌّ', 'سَبْعٌ', 'ثَمَانٍ', 'تِسْعٌ'];
const AR_TENS = ['', '', 'عِشْرُونَ', 'ثَلَاثُونَ', 'أَرْبَعُونَ', 'خَمْسُونَ'];

/** "and seven minutes": the noun changes with the number, and 2 needs no number at all. */
function arMinutes(count: number): string {
  if (count === 1) return 'دَقِيقَةٌ وَاحِدَة';
  if (count === 2) return 'دَقِيقَتَان';
  if (count <= 10) return `${AR_FEW[count]} دَقَائِق`;
  if (count < 20) return `${AR_TEENS[count - 10]} عَشْرَةَ دَقِيقَة`;
  const tens = AR_TENS[Math.floor(count / 10)];
  return `${count % 10 === 0 ? tens : `${AR_ONES[count % 10]} وَ${tens}`} دَقِيقَة`;
}

/** What is still missing to the next hour, after "except". */
const AR_MISSING: Record<number, string> = { 25: 'خَمْسًا وَعِشْرِينَ دَقِيقَة', 20: 'عِشْرِينَ دَقِيقَة', 15: 'الرُّبْع', 10: 'عَشْرَ دَقَائِق', 5: 'خَمْسَ دَقَائِق' };

function arabic(time: number): string {
  const minutes = minuteOf(time);
  const hour = `السَّاعَةُ ${AR_HOURS[dialHour(time)]}`;
  if (minutes === 0) return hour.replace(/[\u064E\u064F]$/, '');
  if (minutes === 15) return `${hour} وَالرُّبْع`;
  if (minutes === 30) return `${hour} وَالنِّصْف`;
  const missing = AR_MISSING[HOUR - minutes];
  if (missing) return `السَّاعَةُ ${AR_HOURS[dialHour(time + HOUR)]} إِلَّا ${missing}`;
  return `${hour} وَ${arMinutes(minutes)}`;
}

/** "a quarter past three", "trois heures et quart", "السَّاعَةُ الثَّالِثَةُ وَالرُّبْع". */
export const timeWords = (time: number, lang: Lang): string => ({ en: english, fr: french, ar: arabic })[lang](time);

/* ---------- How long ---------- */

const LATER: Record<number, Record<Lang, string>> = {
  5: { en: 'in five minutes', fr: 'dans cinq minutes', ar: 'بَعْدَ خَمْسِ دَقَائِق' },
  10: { en: 'in ten minutes', fr: 'dans dix minutes', ar: 'بَعْدَ عَشْرِ دَقَائِق' },
  15: { en: 'in a quarter of an hour', fr: 'dans un quart d’heure', ar: 'بَعْدَ رُبْعِ سَاعَة' },
  20: { en: 'in twenty minutes', fr: 'dans vingt minutes', ar: 'بَعْدَ عِشْرِينَ دَقِيقَة' },
  25: { en: 'in twenty-five minutes', fr: 'dans vingt-cinq minutes', ar: 'بَعْدَ خَمْسٍ وَعِشْرِينَ دَقِيقَة' },
  30: { en: 'in half an hour', fr: 'dans une demi-heure', ar: 'بَعْدَ نِصْفِ سَاعَة' },
  35: { en: 'in thirty-five minutes', fr: 'dans trente-cinq minutes', ar: 'بَعْدَ خَمْسٍ وَثَلَاثِينَ دَقِيقَة' },
  40: { en: 'in forty minutes', fr: 'dans quarante minutes', ar: 'بَعْدَ أَرْبَعِينَ دَقِيقَة' },
  45: { en: 'in three quarters of an hour', fr: 'dans trois quarts d’heure', ar: 'بَعْدَ ثَلَاثَةِ أَرْبَاعِ السَّاعَة' },
  50: { en: 'in fifty minutes', fr: 'dans cinquante minutes', ar: 'بَعْدَ خَمْسِينَ دَقِيقَة' },
  55: { en: 'in fifty-five minutes', fr: 'dans cinquante-cinq minutes', ar: 'بَعْدَ خَمْسٍ وَخَمْسِينَ دَقِيقَة' },
  60: { en: 'in an hour', fr: 'dans une heure', ar: 'بَعْدَ سَاعَة' },
  75: { en: 'in an hour and a quarter', fr: 'dans une heure et quart', ar: 'بَعْدَ سَاعَةٍ وَرُبْع' },
  80: { en: 'in an hour and twenty minutes', fr: 'dans une heure vingt', ar: 'بَعْدَ سَاعَةٍ وَعِشْرِينَ دَقِيقَة' },
  90: { en: 'in an hour and a half', fr: 'dans une heure et demie', ar: 'بَعْدَ سَاعَةٍ وَنِصْف' },
  120: { en: 'in two hours', fr: 'dans deux heures', ar: 'بَعْدَ سَاعَتَيْن' },
};

/** Only these can be said, so only these are asked. */
export const LENGTHS = Object.keys(LATER).map(Number);
export const laterWords = (minutes: number, lang: Lang): string => LATER[minutes][lang];
