// Fractions in words. Every language has its own way: "three quarters", "trois quarts", "ثَلَاثَةُ أَرْبَاع".
import { defineStrings, type Locale } from '@zero1/i18n';
import { splitTenths, type Fraction } from './amounts.ts';

/**
 * One, two, a few (3 to 10) and many (11 and more) halves, thirds and so on. English and French only know
 * one and several. Arabic has a form for two of them, and counts from 11 on in the singular.
 */
const W = defineStrings('fractions.words', {
  one2: { en: 'one half', fr: 'un demi', ar: 'نِصْف' },
  two2: { en: 'two halves', fr: 'deux demis', ar: 'نِصْفَان' },
  few2: { en: '{count} halves', fr: '{count} demis', ar: '{count} أَنْصَاف' },
  many2: { en: '{count} halves', fr: '{count} demis', ar: '{count} نِصْفًا' },
  one3: { en: 'one third', fr: 'un tiers', ar: 'ثُلُث' },
  two3: { en: 'two thirds', fr: 'deux tiers', ar: 'ثُلُثَان' },
  few3: { en: '{count} thirds', fr: '{count} tiers', ar: '{count} أَثْلَاث' },
  many3: { en: '{count} thirds', fr: '{count} tiers', ar: '{count} ثُلُثًا' },
  one4: { en: 'one quarter', fr: 'un quart', ar: 'رُبُع' },
  two4: { en: 'two quarters', fr: 'deux quarts', ar: 'رُبُعَان' },
  few4: { en: '{count} quarters', fr: '{count} quarts', ar: '{count} أَرْبَاع' },
  many4: { en: '{count} quarters', fr: '{count} quarts', ar: '{count} رُبُعًا' },
  one5: { en: 'one fifth', fr: 'un cinquième', ar: 'خُمُس' },
  two5: { en: 'two fifths', fr: 'deux cinquièmes', ar: 'خُمُسَان' },
  few5: { en: '{count} fifths', fr: '{count} cinquièmes', ar: '{count} أَخْمَاس' },
  many5: { en: '{count} fifths', fr: '{count} cinquièmes', ar: '{count} خُمُسًا' },
  one6: { en: 'one sixth', fr: 'un sixième', ar: 'سُدُس' },
  two6: { en: 'two sixths', fr: 'deux sixièmes', ar: 'سُدُسَان' },
  few6: { en: '{count} sixths', fr: '{count} sixièmes', ar: '{count} أَسْدَاس' },
  many6: { en: '{count} sixths', fr: '{count} sixièmes', ar: '{count} سُدُسًا' },
  one7: { en: 'one seventh', fr: 'un septième', ar: 'سُبُع' },
  two7: { en: 'two sevenths', fr: 'deux septièmes', ar: 'سُبُعَان' },
  few7: { en: '{count} sevenths', fr: '{count} septièmes', ar: '{count} أَسْبَاع' },
  many7: { en: '{count} sevenths', fr: '{count} septièmes', ar: '{count} سُبُعًا' },
  one8: { en: 'one eighth', fr: 'un huitième', ar: 'ثُمُن' },
  two8: { en: 'two eighths', fr: 'deux huitièmes', ar: 'ثُمُنَان' },
  few8: { en: '{count} eighths', fr: '{count} huitièmes', ar: '{count} أَثْمَان' },
  many8: { en: '{count} eighths', fr: '{count} huitièmes', ar: '{count} ثُمُنًا' },
  one9: { en: 'one ninth', fr: 'un neuvième', ar: 'تُسُع' },
  two9: { en: 'two ninths', fr: 'deux neuvièmes', ar: 'تُسُعَان' },
  few9: { en: '{count} ninths', fr: '{count} neuvièmes', ar: '{count} أَتْسَاع' },
  many9: { en: '{count} ninths', fr: '{count} neuvièmes', ar: '{count} تُسُعًا' },
  one10: { en: 'one tenth', fr: 'un dixième', ar: 'عُشُر' },
  two10: { en: 'two tenths', fr: 'deux dixièmes', ar: 'عُشُرَان' },
  few10: { en: '{count} tenths', fr: '{count} dixièmes', ar: '{count} أَعْشَار' },
  many10: { en: '{count} tenths', fr: '{count} dixièmes', ar: '{count} عُشُرًا' },
  one11: { en: 'one eleventh', fr: 'un onzième', ar: 'جُزْءٌ مِنْ أَحَدَ عَشَر' },
  two11: { en: 'two elevenths', fr: 'deux onzièmes', ar: 'جُزْءَانِ مِنْ أَحَدَ عَشَر' },
  few11: { en: '{count} elevenths', fr: '{count} onzièmes', ar: '{count} أَجْزَاءٍ مِنْ أَحَدَ عَشَر' },
  many11: { en: '{count} elevenths', fr: '{count} onzièmes', ar: '{count} جُزْءًا مِنْ أَحَدَ عَشَر' },
  one12: { en: 'one twelfth', fr: 'un douzième', ar: 'جُزْءٌ مِنِ اثْنَيْ عَشَر' },
  two12: { en: 'two twelfths', fr: 'deux douzièmes', ar: 'جُزْءَانِ مِنِ اثْنَيْ عَشَر' },
  few12: { en: '{count} twelfths', fr: '{count} douzièmes', ar: '{count} أَجْزَاءٍ مِنِ اثْنَيْ عَشَر' },
  many12: { en: '{count} twelfths', fr: '{count} douzièmes', ar: '{count} جُزْءًا مِنِ اثْنَيْ عَشَر' },
});

/** Before the name of a part. The things that are counted are masculine in all three languages. */
const COUNT = defineStrings('fractions.counts', {
  n3: { en: 'three', fr: 'trois', ar: 'ثَلَاثَةُ' },
  n4: { en: 'four', fr: 'quatre', ar: 'أَرْبَعَةُ' },
  n5: { en: 'five', fr: 'cinq', ar: 'خَمْسَةُ' },
  n6: { en: 'six', fr: 'six', ar: 'سِتَّةُ' },
  n7: { en: 'seven', fr: 'sept', ar: 'سَبْعَةُ' },
  n8: { en: 'eight', fr: 'huit', ar: 'ثَمَانِيَةُ' },
  n9: { en: 'nine', fr: 'neuf', ar: 'تِسْعَةُ' },
  n10: { en: 'ten', fr: 'dix', ar: 'عَشَرَةُ' },
  n11: { en: 'eleven', fr: 'onze', ar: 'أَحَدَ عَشَرَ' },
  n12: { en: 'twelve', fr: 'douze', ar: 'اِثْنَا عَشَرَ' },
  n13: { en: 'thirteen', fr: 'treize', ar: 'ثَلَاثَةَ عَشَرَ' },
  n14: { en: 'fourteen', fr: 'quatorze', ar: 'أَرْبَعَةَ عَشَرَ' },
  n15: { en: 'fifteen', fr: 'quinze', ar: 'خَمْسَةَ عَشَرَ' },
});

/** Numbers with tenths. */
const POINT = defineStrings('fractions.point', {
  mixed: { en: '{ones} point {tenths}', fr: '{ones} virgule {tenths}', ar: '{ones} وَ{tenths}' },
  below: { en: 'zero point {tenths}', fr: 'zéro virgule {tenths}', ar: '{tenths}' },
  n0: { en: 'zero', fr: 'zéro', ar: 'صِفْر' },
  n1: { en: 'one', fr: 'un', ar: 'وَاحِدٌ' },
  n2: { en: 'two', fr: 'deux', ar: 'اِثْنَانِ' },
  n3: { en: 'three', fr: 'trois', ar: 'ثَلَاثَةٌ' },
  n4: { en: 'four', fr: 'quatre', ar: 'أَرْبَعَةٌ' },
  n5: { en: 'five', fr: 'cinq', ar: 'خَمْسَةٌ' },
  n6: { en: 'six', fr: 'six', ar: 'سِتَّةٌ' },
  n7: { en: 'seven', fr: 'sept', ar: 'سَبْعَةٌ' },
  n8: { en: 'eight', fr: 'huit', ar: 'ثَمَانِيَةٌ' },
  n9: { en: 'nine', fr: 'neuf', ar: 'تِسْعَةٌ' },
});

/** What stands behind the point. In Arabic schools 1.4 is read "one and four tenths". */
const BEHIND = defineStrings('fractions.behind', {
  n1: { en: 'one', fr: 'un', ar: 'عُشُر' },
  n2: { en: 'two', fr: 'deux', ar: 'عُشُرَان' },
  n3: { en: 'three', fr: 'trois', ar: 'ثَلَاثَةُ أَعْشَار' },
  n4: { en: 'four', fr: 'quatre', ar: 'أَرْبَعَةُ أَعْشَار' },
  n5: { en: 'five', fr: 'cinq', ar: 'خَمْسَةُ أَعْشَار' },
  n6: { en: 'six', fr: 'six', ar: 'سِتَّةُ أَعْشَار' },
  n7: { en: 'seven', fr: 'sept', ar: 'سَبْعَةُ أَعْشَار' },
  n8: { en: 'eight', fr: 'huit', ar: 'ثَمَانِيَةُ أَعْشَار' },
  n9: { en: 'nine', fr: 'neuf', ar: 'تِسْعَةُ أَعْشَار' },
});

/** `t` for reading, `spoken` for the voice. */
type Say = Locale['t'];

/** The names that the table knows: one half to fifteen eighths. */
export const isNamed = ({ above, below }: Fraction) => above >= 1 && above <= 15 && below >= 2 && below <= 12;

export function fractionWords(say: Say, { above, below }: Fraction): string {
  const form = above === 1 ? 'one' : above === 2 ? 'two' : above <= 10 ? 'few' : 'many';
  const count = above > 2 ? say(COUNT[`n${above}` as keyof typeof COUNT]) : '';
  return say(W[`${form}${below}` as keyof typeof W], { count });
}

const whole = (say: Say, value: number) => say(POINT[`n${value}` as keyof typeof POINT]);

export function tenthsWords(say: Say, tenths: number): string {
  const { wholes, slices } = splitTenths(tenths);
  if (slices === 0) return whole(say, wholes);
  return say(wholes === 0 ? POINT.below : POINT.mixed, { ones: whole(say, wholes), tenths: say(BEHIND[`n${slices}` as keyof typeof BEHIND]) });
}

/** 14 tenths as 1.4, 1,4 or ١٫٤. Put together from two whole numbers, never from a floating one. */
export function writeTenths({ n, lang, numerals }: Pick<Locale, 'n' | 'lang' | 'numerals'>, tenths: number): string {
  const { wholes, slices } = splitTenths(tenths);
  return `${n(wholes)}${pointOf({ lang, numerals })}${n(slices)}`;
}
export const pointOf = ({ lang, numerals }: Pick<Locale, 'lang' | 'numerals'>) => (lang === 'en' ? '.' : lang === 'ar' && numerals === 'arabic' ? '٫' : ',');
