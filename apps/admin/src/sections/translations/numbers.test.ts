import { describe, expect, it } from 'vitest';
import type { Lang } from '@zero1/core';
import { pluralForm, translate, type Phrase } from '@zero1/i18n';
import phrases from './app-phrases.ts';
import { numbersOf, stretchesOf } from './numbers.ts';
import { textsOf } from './texts.ts';

type Form = NonNullable<Phrase['form']>;
const words = { t: (text: Parameters<typeof translate>[0], values?: Record<string, string | number>) => translate(text, { lang: 'en', tashkeel: false }, values), n: String };
const all = (lang: Lang, forms: Form[]) => Object.fromEntries(forms.map((form) => [form, numbersOf(lang, forms, form, words)]));

describe('the numbers of a form', () => {
  it('are named in plain words', () => {
    expect(all('en', ['one', 'other'])).toEqual({ one: '1', other: '0, 2 and more' });
    expect(all('fr', ['one', 'other'])).toEqual({ one: '0 and 1', other: '2 and more' });
    expect(all('ar', ['zero', 'one', 'two', 'few', 'many', 'other'])).toEqual({
      zero: '0',
      one: '1',
      two: '2',
      few: '3 to 10, 103 to 110 …',
      many: '11 to 99, 111 to 199 …',
      other: '100 to 102, 200 to 202 …',
    });
  });

  it('go to the general form where a language has no form of its own', () => {
    expect(all('ar', ['one', 'two', 'other'])).toEqual({ one: '1', two: '2', other: '0, 3 and more' });
    expect(all('en', ['other'])).toEqual({ other: '0 and more' });
  });

  it('are the ones for which the app takes this form, in every text that it has', () => {
    for (const { id, phrases: forms } of textsOf(phrases).filter(({ phrases: [first] }) => first.form)) {
      for (const lang of ['en', 'fr', 'ar'] as const) {
        const written = forms.filter((phrase) => phrase[lang]).map((phrase) => phrase.form!);
        const plural = { id, forms: { [lang]: Object.fromEntries(written.map((form) => [form, form])) } } as unknown as Parameters<typeof pluralForm>[0];
        for (const form of written) {
          const stretches = stretchesOf(lang, written, form);
          expect(stretches.length, `${id}.${form}`).toBeGreaterThan(0);
          for (const [from, to] of stretches) expect([from, to].map((number) => pluralForm(plural, number, lang))).toEqual([form, form]);
        }
      }
    }
  });
});
