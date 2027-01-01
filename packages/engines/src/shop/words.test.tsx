// @vitest-environment happy-dom
import { renderHook } from '@testing-library/react';
import type { Lang } from '@zero1/core';
import { LocaleProvider } from '@zero1/i18n';
import { expect, it } from 'vitest';
import type { Money } from './money.ts';
import { useMoneyWords } from './words.ts';

const said = (money: Money, lang: Lang, ...amounts: number[]) => {
  const { result } = renderHook(() => useMoneyWords(money), { wrapper: ({ children }) => <LocaleProvider lang={lang}>{children}</LocaleProvider> });
  return amounts.map((amount) => result.current.say(amount));
};

it('counts thousands of pounds as people do', () => {
  expect(said('lira', 'fr', 0, 1000, 2000, 5000)).toEqual(['0', 'mille livres', '2 mille livres', '5 mille livres']);
  expect(said('lira', 'en', 0, 1000, 5000)).toEqual(['0', '1 thousand pounds', '5 thousand pounds']);
  expect(said('lira', 'ar', 0, 1000, 2000, 5000)).toEqual(['0', 'أَلْفُ لِيرَة', 'أَلْفَا لِيرَة', '5 آلَافِ لِيرَة']);
});

it('says cents only when there are some', () => {
  expect(said('euro', 'en', 200, 50, 250)).toEqual(['2 euros', '50 cents', '2 euros and 50 cents']);
});
