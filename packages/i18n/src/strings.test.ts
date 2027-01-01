import { describe, expect, it } from 'vitest';
import { allPhrases, definePlural, defineStrings, pluralForm, translate, typeset } from './strings.ts';

const S = defineStrings('test', { hello: { en: 'Hello {name}', fr: 'Bonjour {name}', ar: 'مَرْحَبًا {name}' } });
const stars = definePlural('test.stars', {
  en: { one: '{count} star', other: '{count} stars' },
  fr: { one: '{count} étoile', other: '{count} étoiles' },
  ar: { zero: 'لا نجوم', one: 'نجمة واحدة', two: 'نجمتان', few: '{count} نجوم', many: '{count} نجمة', other: '{count} نجمة' },
});

describe('translate', () => {
  it('gives ids to phrases and fills placeholders', () => {
    expect(S.hello.id).toBe('test.hello');
    expect(translate(S.hello, { lang: 'fr', tashkeel: true }, { name: 'Maya' })).toBe('Bonjour Maya');
  });
  it('removes Arabic vowel marks only when asked', () => {
    expect(translate(S.hello, { lang: 'ar', tashkeel: true }, { name: 'مايا' })).toContain('مَرْحَبًا');
    expect(translate(S.hello, { lang: 'ar', tashkeel: false }, { name: 'مايا' })).toBe('مرحبا مايا');
    expect(translate('Le chat : قِطَّة', { lang: 'fr', tashkeel: false })).toBe('Le chat\u00A0: قطة');
  });
  it('uses published overrides, and falls back to another language when one is missing', () => {
    const overrides = new Map([['test.hello', { en: 'Hi {name}' }]]);
    expect(translate(S.hello, { lang: 'en', tashkeel: true, overrides }, { name: 'Sam' })).toBe('Hi Sam');
    expect(translate(S.hello, { lang: 'fr', tashkeel: true, overrides }, { name: 'Sam' })).toBe('Bonjour Sam');
    expect(translate({ en: 'Apple' }, { lang: 'ar', tashkeel: true })).toBe('Apple');
  });
  it('knows the six Arabic plural forms', () => {
    expect([0, 1, 2, 3, 11, 100].map((count) => pluralForm(stars, count, 'ar'))).toEqual([
      'لا نجوم', 'نجمة واحدة', 'نجمتان', '{count} نجوم', '{count} نجمة', '{count} نجمة',
    ]);
  });
});

describe('texts for the portal', () => {
  it('lists every form of a text with a number, and uses what was published for one of them', () => {
    expect(allPhrases().filter(({ id }) => id.startsWith('test.stars.')).map(({ form, en }) => [form, en])).toEqual([
      ['zero', ''], ['one', '{count} star'], ['two', ''], ['few', ''], ['many', ''], ['other', '{count} stars'],
    ]);
    const overrides = new Map([['test.stars.other', { en: '{count} shining stars', ar: '{count} نجمة' }], ['test.stars.few', { ar: '{count} نجوم لامعة' }]]);
    expect([1, 2].map((count) => pluralForm(stars, count, 'en', overrides))).toEqual(['{count} star', '{count} shining stars']);
    expect(pluralForm(stars, 3, 'ar', overrides)).toBe('{count} نجوم لامعة');
    expect(pluralForm(stars, 3, 'fr', overrides)).toBe('{count} étoiles');
  });
});

describe('typeset', () => {
  const NB = '\u00A0';
  it('curves apostrophes, and only those', () => {
    expect(typeset("The robot's first steps", 'en')).toBe('The robot’s first steps');
    expect(typeset("5' long", 'en')).toBe("5' long");
    expect(typeset("L'image d'à côté", 'fr')).toBe('L’image d’à côté');
  });
  it('keeps French signs on the line of their word', () => {
    expect(typeset('On joue ? « Oui ! »', 'fr')).toBe(`On joue${NB}? «${NB}Oui${NB}!${NB}»`);
    expect(typeset('Ready ? Go', 'en')).toBe('Ready ? Go');
  });
  it('never touches Arabic', () => {
    expect(typeset("مَا اسْمُهُ؟ 'أ'", 'ar')).toBe("مَا اسْمُهُ؟ 'أ'");
  });
  it('is applied to everything that is shown', () => {
    expect(translate({ fr: "Qu'est-ce que c'est ?" }, { lang: 'fr', tashkeel: true })).toBe(`Qu’est-ce que c’est${NB}?`);
  });
});
