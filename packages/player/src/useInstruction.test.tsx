// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react';
import { createActivity, type Activity, type Difficulty, type Library } from '@zero1/core';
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

function open(change: Partial<Activity> = {}, difficulty: Difficulty = 1) {
  const template = CATALOG.templates.find(({ id }) => id === 'good-night-house')!;
  const made = createActivity({ engine: ENGINES.lights, template, catalog: CATALOG, resources: [], lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'act_1' });
  const activity = { ...made, ...change };
  const { game, issue } = openGame({ activity, library, lang: 'en', numerals: 'western', difficulty, seed: 3 });
  if (issue) throw new Error(issue.en);
  const inEnglish = ({ children }: { children: ReactNode }) => <LocaleProvider lang="en">{children}</LocaleProvider>;
  return { game: game!, ...renderHook(() => useInstruction(activity, game!), { wrapper: inEnglish }) };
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

it('asks the first question again when somebody goes back to a round', () => {
  const { game, result } = open();
  const first = result.current.instruction.en;
  act(() => result.current.ask(LEFT));
  act(() => game.goTo(1));
  act(() => game.goTo(0));
  expect(result.current.instruction.en).toBe(first);
  // Now it comes once more, and is as new as the first time.
  act(() => result.current.ask(LEFT));
  expect(result.current.instruction).toBe(LEFT);
});

it('adds what only this round asks for when somebody has written one sentence for all of them', () => {
  // At the third level some rounds want all lights off, and others all lights on.
  const tasks = (change: Partial<Activity>, difficulty: Difficulty) => {
    const { game, result } = open(change, difficulty);
    return game.rounds().map((_, round) => {
      act(() => game.goTo(round));
      return result.current.task?.en ?? null;
    });
  };
  const own = { instructions: { en: 'Good night, everybody!' } };
  const added = tasks(own, 3);
  expect(new Set(added)).toEqual(new Set(['Everybody is sleepy. Let’s turn off all the lights!', 'It’s party time! Let’s light up every window!']));
  // Also when the sentence is only heard.
  expect(tasks({ voice: { en: { path: 'files/voice.webm', mime: 'audio/webm' } as never } }, 3)).toEqual(added);
  // At the first level every round wants the same, and the teacher has said that.
  expect(new Set(tasks(own, 1))).toEqual(new Set([null]));
  // Here the engine speaks for itself, also because the teacher wrote in another language.
  expect(new Set(tasks({}, 3))).toEqual(new Set([null]));
  expect(new Set(tasks({ instructions: { fr: 'Bonne nuit !' } }, 3))).toEqual(new Set([null]));
});

it('does not play the recorded voice of the instruction for a second question', () => {
  const voice = { path: 'files/voice.webm', mime: 'audio/webm' } as never;
  const { result } = open({ voice: { en: voice } });
  expect(result.current.recording).toBe(voice);
  act(() => result.current.ask(LEFT));
  expect(result.current.recording).toBeNull();
});
