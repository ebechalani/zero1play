// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import { LocaleProvider } from '@zero1/i18n';
import type { ReactNode } from 'react';
import { afterEach, expect, it } from 'vitest';
import { useSums } from './sums.ts';

afterEach(cleanup);

it('says what stones and lamps make, also where a small stone is taken away from a big one', () => {
  const { ask, tell } = renderHook(useSums, { wrapper: ({ children }: { children: ReactNode }) => <LocaleProvider lang="en">{children}</LocaleProvider> }).result.current;
  expect([40, 47, 50].map((value) => tell('roman', value))).toEqual(['50 minus 10 makes 40.', '40 plus 5 plus 1 plus 1 makes 47.', '50']);
  expect([9, 12, 10].map((value) => ask('roman', value))).toEqual(['What does 10 minus 1 make?', 'What does 10 plus 1 plus 1 make?', null]);
  expect([6, 8].map((value) => tell('binary', value))).toEqual(['4 plus 2 makes 6.', '8']);
  expect(ask('binary', 8)).toBeNull();
});
