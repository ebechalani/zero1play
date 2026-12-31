import type { Lang } from '@zero1/core';
import { phraseProblems, unvowelledWords } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { lengthOf, pageOf } from './dates.ts';
import { DAYS_AGO, EVENT, IN_DAYS, PAPER, S, WHOLE } from './strings.ts';
import { arabicFromNow, dateWords, dayName, lengthWords, monthAfter, monthName, rankName, rankSign, seasonName, shortDayName } from './words.ts';

const LANGS: Lang[] = ['en', 'fr', 'ar'];
const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const march = pageOf(2026, 2);

describe('the words of the calendar', () => {
  it('has clean phrases in three languages', () => {
    const phrases = [S, WHOLE, EVENT, PAPER].flatMap((group) => Object.values(group));
    expect(phrases.flatMap((phrase) => phraseProblems(phrase).map((problem) => `${phrase.en}: ${problem}`))).toEqual([]);
  });
  it('writes every Arabic name and number with its vowel marks', () => {
    const texts = [
      ...range(7).flatMap((day) => [dayName(day, 'ar'), shortDayName(day, 'ar')]),
      ...range(12).flatMap((month) => (['levant', 'other'] as const).flatMap((names) => [monthName(month, 'ar', names), monthAfter(month, 'ar', names)])),
      ...range(4).map((season) => seasonName(season, 'ar')),
      ...range(5).flatMap((rank) => [rankName(rank, 'ar'), rankSign(rank, 'ar')]),
      ...range(31).flatMap((i) => [dateWords({ page: march, day: i + 1 }, 'ar'), dateWords({ page: march, day: i + 1 }, 'ar', 'levant')]),
      ...range(31).flatMap((i) => [lengthWords(i + 1, 'day', 'ar'), lengthWords(i + 1, 'month', 'ar'), arabicFromNow(i + 1, true), arabicFromNow(i + 1, false)]),
      ...Object.values({ ...IN_DAYS, ...DAYS_AGO }).flatMap((phrase) => (typeof phrase === 'object' && 'ar' in phrase ? [String(phrase.ar)] : [])),
    ];
    expect(texts.every((text) => text.trim() && !text.includes('undefined'))).toBe(true);
    expect(texts.flatMap(unvowelledWords)).toEqual([]);
  });
  it('gives every day of a month its own name', () => {
    for (const lang of LANGS) {
      expect(new Set(range(lengthOf(march)).map((i) => dateWords({ page: march, day: i + 1 }, lang))).size).toBe(31);
      expect(new Set(range(7).map((day) => shortDayName(day, lang))).size).toBe(7);
      expect(new Set(range(12).map((month) => monthName(month, lang, 'other'))).size).toBe(12);
    }
  });
  it('knows the endings', () => {
    const date = (day: number, lang: Lang) => dateWords({ page: march, day }, lang, 'levant');
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 31].map((day) => dateWords({ page: march, day }, 'en'))).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '31st']);
    expect([date(1, 'fr'), date(2, 'fr'), date(14, 'en')]).toEqual(['1er mars', '2 mars', '14th of March']);
    expect([date(4, 'ar'), date(14, 'ar'), date(20, 'ar'), date(23, 'ar')]).toEqual(['الرَّابِعُ مِنْ آذَار', 'الرَّابِعَ عَشَرَ مِنْ آذَار', 'الْعِشْرُونَ مِنْ آذَار', 'الثَّالِثُ وَالْعِشْرُونَ مِنْ آذَار']);
    expect([1, 2, 9, 12].map((count) => lengthWords(count, 'day', 'ar'))).toEqual(['يَوْم', 'يَوْمَيْن', 'تِسْعَةِ أَيَّام', 'اثْنَيْ عَشَرَ يَوْمًا']);
    expect([lengthWords(1, 'month', 'en'), lengthWords(3, 'day', 'fr')]).toEqual(['1 month', '3 jours']);
  });
});
