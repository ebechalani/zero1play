// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react';
import { createActivity, type Activity, type Library } from '@zero1/core';
import { CATALOG } from '@zero1/content';
import { ENGINES } from '@zero1/engines/logic.ts';
import { LocaleProvider } from '@zero1/i18n';
import type { ReactNode } from 'react';
import { afterEach, expect, it } from 'vitest';
import { openGame } from './game.ts';
import { useInstruction } from './useInstruction.ts';

afterEach(cleanup);

const LEFT = { en: 'And how many are left over?', fr: 'Et combien en reste-t-il ?', ar: 'وَكَمْ يَبْقَى؟' };
const library = { catalog: CATALOG, resource: () => undefined, fileUrl: async () => '' } as unknown as Library;

function open(change: Partial<Activity> = {}) {
  const template = CATALOG.templates.find(({ id }) => id === 'good-night-house')!;
  const made = createActivity({ engine: ENGINES.lights, template, catalog: CATALOG, resources: [], lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'act_1' });
  const activity = { ...made, ...change };
  const { game, issue } = openGame({ activity, library, lang: 'en', numerals: 'western', difficulty: 1, seed: 3 });
  if (issue) throw new Error(issue.en);
  const inEnglish = ({ children }: { children: ReactNode }) => <LocaleProvider lang="en">{children}</LocaleProvider>;
  return { game: game!, ...renderHook(() => useInstruction(activity, game!, 1), { wrapper: inEnglish }) };
}

it('keeps a second question in the bubble until the round is over', () => {
  const { game, result } = open();
  const first = result.current.instruction.en;
  act(() => result.current.ask(LEFT));
  expect(result.current.instruction).toBe(LEFT);
  act(() => {
    game.complete();
    game.next();
  });
  expect(result.current.instruction.en).toBe(first);
});

it('does not play the recorded voice of the instruction for a second question', () => {
  const voice = { path: 'files/voice.webm', mime: 'audio/webm' } as never;
  const { result } = open({ voice: { en: voice } });
  expect(result.current.recording).toBe(voice);
  act(() => result.current.ask(LEFT));
  expect(result.current.recording).toBeNull();
});
