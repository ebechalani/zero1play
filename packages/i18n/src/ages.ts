import { definePlural } from './strings.ts';

/** How old somebody is, or how old one should be: `tn(YEARS, 7)`. */
export const YEARS = definePlural('age.years', {
  en: { one: '{count} year', other: '{count} years' },
  fr: { one: '{count} an', other: '{count} ans' },
  ar: { zero: 'أقل من سنة', one: 'سنة واحدة', two: 'سنتان', few: '{count} سنوات', many: '{count} سنة', other: '{count} سنة' },
});

/** From one age to another: `tn(YEARS_FROM, 7, { from: n(3) })`. The word follows the second number. */
export const YEARS_FROM = definePlural('age.from', {
  en: { one: '{from} to {count} year', other: '{from} to {count} years' },
  fr: { one: '{from} à {count} an', other: '{from} à {count} ans' },
  ar: { zero: 'أقل من سنة', one: 'حتى سنة واحدة', two: 'من {from} إلى سنتين', few: 'من {from} إلى {count} سنوات', many: 'من {from} إلى {count} سنة', other: 'من {from} إلى {count} سنة' },
});
