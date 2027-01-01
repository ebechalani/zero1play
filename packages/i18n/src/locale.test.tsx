// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import type { Lang } from '@zero1/core';
import type { ReactNode } from 'react';
import { afterEach, expect, it } from 'vitest';
import { LocaleProvider, useLocale } from './locale.tsx';
import { definePlural } from './strings.ts';

afterEach(cleanup);

const inLang = (lang: Lang) =>
  renderHook(useLocale, { wrapper: ({ children }: { children: ReactNode }) => <LocaleProvider lang={lang}>{children}</LocaleProvider> }).result.current;

it('writes names one after the other with the comma of the language', () => {
  expect(inLang('en').listOf(['Zero', 'One'])).toBe('Zero, One');
  expect(inLang('fr').listOf(['Zero', 'One'])).toBe('Zero, One');
  expect(inLang('ar').listOf(['زيرو', 'وان'])).toBe('زيرو، وان');
  expect(inLang('ar').listOf([])).toBe('');
});

it('reads counted words aloud as they are shown, also in the words of the portal, and with all vowel marks', () => {
  const STARS = definePlural('test-stars', {
    en: { one: '{count} star', other: '{count} stars' },
    fr: { one: '{count} étoile', other: '{count} étoiles' },
    ar: { zero: 'لَا نُجُوم', one: 'نَجْمَةٌ وَاحِدَة', two: 'نَجْمَتَان', few: '{count} نُجُوم', many: '{count} نَجْمَةً', other: '{count} نَجْمَة' },
  });
  const overrides = new Map([['test-stars.few', { en: '', fr: '', ar: '{count} نَجَمَات' }]]);
  const { tn, spokenCount } = renderHook(useLocale, {
    wrapper: ({ children }: { children: ReactNode }) => <LocaleProvider lang="ar" tashkeel={false} overrides={overrides}>{children}</LocaleProvider>,
  }).result.current;
  expect([tn(STARS, 2), spokenCount(STARS, 2)]).toEqual(['نجمتان', 'نَجْمَتَان']);
  expect([tn(STARS, 3), spokenCount(STARS, 3)]).toEqual(['3 نجمات', '3 نَجَمَات']);
  expect(inLang('en').spokenCount(STARS, 5)).toBe('5 stars');
});
