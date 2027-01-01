// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import { LANGS, type Lang } from '@zero1/core';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { LocaleProvider, useLocale } from './locale.tsx';
import { definePlural } from './strings.ts';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const inLang = (lang: Lang) =>
  renderHook(useLocale, { wrapper: ({ children }: { children: ReactNode }) => <LocaleProvider lang={lang}>{children}</LocaleProvider> }).result.current;

it('writes names one after the other with the comma of the language', () => {
  expect(inLang('en').listOf(['Zero', 'One'])).toBe('Zero, One');
  expect(inLang('fr').listOf(['Zero', 'One'])).toBe('Zero, One');
  expect(inLang('ar').listOf(['زيرو', 'وان'])).toBe('زيرو، وان');
  expect(inLang('ar').listOf([])).toBe('');
});

it('leaves out vowel marks that the browser cannot place, whatever the language of the page', () => {
  // This browser moves a letter down as soon as it gets a mark.
  let top = 0;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    clearRect: () => {},
    fillText: (text: string) => (top = text.length > 1 ? 31 : 20),
    getImageData: (_x: number, _y: number, width: number, height: number) => ({ data: Uint8ClampedArray.from({ length: width * height * 4 }, (_, at) => (at >= top * width * 4 ? 255 : 0)) }),
  } as never);
  for (const lang of LANGS) {
    const { t, spoken } = inLang(lang);
    expect([t('قِطَّة'), spoken('قِطَّة')], lang).toEqual(['قطة', 'قِطَّة']);
  }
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
