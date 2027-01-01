// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react';
import { createActivity, type Activity, type Difficulty, type EngineId, type Library } from '@zero1/core';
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

function open(change: Partial<Activity> = {}, difficulty: Difficulty = 1, templateId = 'good-night-house') {
  const template = CATALOG.templates.find(({ id }) => id === templateId)!;
  const made = createActivity({ engine: ENGINES[template.engineId as EngineId], template, catalog: CATALOG, resources: [], lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'act_1' });
  const activity = { ...made, ...change };
  const { game, issue } = openGame({ activity, library, lang: 'en', numerals: 'western', difficulty, seed: 3 });
  if (issue) throw new Error(issue.en);
  const inEnglish = ({ children }: { children: ReactNode }) => <LocaleProvider lang="en">{children}</LocaleProvider>;
  return { game: game!, activity, ...renderHook((now: Activity) => useInstruction(now, game!), { wrapper: inEnglish, initialProps: activity }) };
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

const SENTENCE = 'Good night, everybody!';
const OFF = 'Everybody is sleepy. Let’s turn off all the lights!';
const ON = 'It’s party time! Let’s light up every window!';
const VOICE = { path: 'files/voice.webm', mime: 'audio/webm' } as never;

/** What the friend says in every round by itself. A star stands for the recorded voice. */
function told(change: Partial<Activity>, difficulty: Difficulty, templateId?: string) {
  const { game, result } = open(change, difficulty, templateId);
  let before: unknown;
  const lines = game.rounds().map((_, round) => {
    act(() => game.goTo(round));
    const now = result.current.now!;
    const isNew = now !== before;
    before = now;
    return isNew ? now.map(({ text, recording }) => (recording ? '*' : text.en)) : [];
  });
  return { lines, result };
}

it('says what somebody has written for the whole game once, and then only what changes', () => {
  // At the third level some rounds want all lights off, and others all lights on.
  const { lines } = told({}, 3);
  expect(new Set(lines.flat())).toEqual(new Set([OFF, ON]));
  // Every change is said, also the way back.
  expect(lines.filter((line) => line.length > 0).length).toBeGreaterThan(2);
  const own = told({ instructions: { en: SENTENCE } }, 3).lines;
  expect(own[0][0]).toBe(SENTENCE);
  // The sentence may say already what the first round wants. From then on nothing is missing.
  expect(own.slice(1)).toEqual(lines.slice(1));
  expect(told({ voice: { en: VOICE } }, 3).lines.slice(1)).toEqual(lines.slice(1));
  // At the first level every round wants the same, and the teacher has said that.
  expect(told({ instructions: { en: SENTENCE } }, 1).lines.flat()).toEqual([SENTENCE]);
  expect(told({ voice: { en: VOICE } }, 1).lines.flat()).toEqual(['*']);
  // Here the engine speaks for itself, because the teacher wrote in another language.
  expect(told({ instructions: { fr: 'Bonne nuit !' } }, 3).lines).toEqual(lines);
});

it('repeats both sentences for whoever wants to hear the task again, and shows what this round asks for', () => {
  const { lines, result } = told({ instructions: { en: SENTENCE } }, 3);
  const last = lines.flat().at(-1);
  expect(result.current.whole.map(({ text }) => text.en)).toEqual([SENTENCE, last]);
  expect(result.current.instruction.en).toBe(last);
});

it('never says the usual sentence where a teacher has replaced it, also not when it is its turn again', () => {
  let mixed = 0;
  for (const { id, engineId } of CATALOG.templates) for (const difficulty of [1, 2, 3] as const) {
    let usual: ReturnType<typeof told>;
    try {
      usual = told({}, difficulty, id);
    } catch {
      // This game needs pictures.
      continue;
    }
    const { game } = open({}, difficulty, id);
    const general = ENGINES[engineId as EngineId].instructions(game.config, difficulty).en;
    const own = told({ instructions: { en: SENTENCE } }, difficulty, id).lines;
    const where = `${id} ${difficulty}`;
    expect(own[0], where).toEqual(usual.lines[0]![0] === general ? [SENTENCE] : [SENTENCE, ...usual.lines[0]!]);
    expect(own.slice(1), where).toEqual(usual.lines.slice(1).map((line) => line.map((text) => (text === general ? SENTENCE : text))));
    if (own.slice(1).flat().includes(SENTENCE)) mixed++;
    cleanup();
  }
  // There are such games.
  expect(mixed).toBeGreaterThan(2);
});

it('tells nothing again when only something else changes', () => {
  const { activity, result, rerender } = open({ instructions: { en: SENTENCE } });
  const { now } = result.current;
  rerender({ ...activity, title: { en: 'The night' } });
  expect(result.current.now).toBe(now);
});

it('shows what a teacher is writing in every round, also where the round asks for something else', () => {
  const { game, activity, result, rerender } = open({ instructions: { en: SENTENCE } }, 3);
  const goTo = (words: string) => act(() => game.goTo(game.rounds().findIndex((round) => ENGINES.lights.instructions(game.config, 3, round).en === words)));
  goTo(ON);
  for (const words of ['Dear', 'Dear children']) {
    rerender({ ...activity, instructions: { en: words } });
    expect(result.current.own?.en).toBe(words);
    // Nobody reads it out after every letter, but whoever wants to hear it hears everything.
    expect(result.current.now).toEqual([]);
    expect(result.current.whole.map(({ text }) => text.en)).toEqual([words, ON]);
  }
  // Whoever goes on playing hears again what is new.
  goTo(OFF);
  expect(result.current.now?.map(({ text }) => text.en)).toEqual([OFF]);
  rerender({ ...activity, instructions: {} });
  expect(result.current.own).toBeNull();
  expect(result.current.instruction.en).toBe(OFF);
  // Who writes while the game asks its second question hears the new words as well.
  act(() => result.current.ask(LEFT));
  rerender({ ...activity, instructions: { en: 'Dear children' } });
  expect(result.current.whole.map(({ text }) => text.en)).toEqual(['Dear children', LEFT.en]);
});

it('leaves room only for what can be heard', () => {
  // The usual sentence of this game is longer, but nobody hears it after the teacher has found a shorter one.
  expect(open().result.current.words).toBe('some');
  expect(open({ instructions: { en: 'Well, go!' } }).result.current.words).toBe('few');
  expect(open({ instructions: { en: 'Well, go!' } }, 3).result.current.words).toBe('some');
});

it('does not say the sentence for the whole game again after a second question', () => {
  const { game, result } = open({ instructions: { en: SENTENCE }, voice: { en: VOICE } });
  expect(result.current.now).toEqual([{ text: { en: SENTENCE }, recording: VOICE }]);
  act(() => result.current.ask(LEFT));
  expect(result.current.now).toEqual([expect.objectContaining({ text: LEFT })]);
  expect(result.current.whole).toEqual(result.current.now);
  // The next round begins with the first question again, and that is the one of the teacher.
  act(() => game.goTo(1));
  expect(result.current.now).toEqual([{ text: { en: SENTENCE }, recording: VOICE }]);
  // Whoever plays once more begins at the beginning.
  act(() => game.restart());
  expect(result.current.now?.map(({ text }) => text.en)).toEqual([SENTENCE]);
});
