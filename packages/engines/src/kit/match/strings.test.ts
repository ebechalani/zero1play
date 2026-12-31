import { ordersIn, unvowelledWords, type Phrase } from '@zero1/i18n';
import { expect, it } from 'vitest';
import { S as LINE_UP } from '../../line-up/strings.ts';
import { S } from './strings.ts';

it('speaks to every child in Arabic, with all vowel marks', () => {
  const phrases: Phrase[] = [...Object.values(S), ...Object.values(LINE_UP)];
  expect(phrases.flatMap(({ id, ar }) => [...unvowelledWords(ar), ...ordersIn(ar)].map((word) => `${id}: ${word}`))).toEqual([]);
  // Every placeholder exists in all three languages.
  for (const { id, en, fr, ar } of phrases) for (const text of [fr, ar]) expect((text.match(/{\w+}/g) ?? []).sort(), id).toEqual((en.match(/{\w+}/g) ?? []).sort());
});
