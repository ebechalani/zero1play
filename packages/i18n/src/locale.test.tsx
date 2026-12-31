// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import type { Lang } from '@zero1/core';
import type { ReactNode } from 'react';
import { afterEach, expect, it } from 'vitest';
import { LocaleProvider, useLocale } from './locale.tsx';

afterEach(cleanup);

const inLang = (lang: Lang) =>
  renderHook(useLocale, { wrapper: ({ children }: { children: ReactNode }) => <LocaleProvider lang={lang}>{children}</LocaleProvider> }).result.current;

it('writes names one after the other with the comma of the language', () => {
  expect(inLang('en').listOf(['Zero', 'One'])).toBe('Zero, One');
  expect(inLang('fr').listOf(['Zero', 'One'])).toBe('Zero, One');
  expect(inLang('ar').listOf(['زيرو', 'وان'])).toBe('زيرو، وان');
  expect(inLang('ar').listOf([])).toBe('');
});
