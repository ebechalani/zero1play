// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { lineRules, startOf } from '../../line-up/board.ts';
import type { Side } from './rules.ts';
import type { Strength } from './search.ts';
import { useMatch, type MatchOptions } from './useMatch.ts';

const shape = { cols: 3, rows: 3, need: 3, falls: false };
const rules = lineRules(shape);
const strong: Strength = { positions: 6000, depth: 9, overlooks: 0, variety: 0 };
/** A friend that always takes the first free place from the upper left. */
const simple = {
  rules: { ...rules, judge: ({ last }: ReturnType<typeof startOf>, side: Side) => (side === 1 ? -1 : 1) * last! },
  strength: { positions: 100, depth: 1, overlooks: 0, variety: 0 },
};

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function table(options: Partial<MatchOptions<ReturnType<typeof startOf>, number>> & { begins?: Side } = {}) {
  const api = {
    attempt: vi.fn(), markSolved: vi.fn(), complete: vi.fn(), announce: vi.fn(), sfx: vi.fn(),
    say: vi.fn(() => Promise.resolve('none')),
  };
  const start = startOf(shape, options.begins ?? 0);
  const env = { friend: 'one', hint: 0, paused: false, reveal: false, speed: 1, resource: () => undefined } as unknown as StageEnv;
  const { result, rerender } = renderHook(
    (change: Partial<StageEnv>) => useMatch({ rules, start, seed: 5, strength: strong, describe: String, ...options, env: { ...env, ...change }, api: api as unknown as StageApi }),
    { wrapper: StrictMode, initialProps: {} },
  );
  return {
    api,
    match: () => result.current,
    now: (change: Partial<StageEnv>) => act(() => rerender(change)),
    play: (move: number) => act(() => result.current.play(move)),
    /** In small steps, because React draws nothing new before an `act` is over. */
    async wait(ms: number) {
      for (let rest = ms; rest > 0; rest -= 250) await act(() => vi.advanceTimersByTimeAsync(Math.min(rest, 250)));
    },
    do: (what: () => void) => act(what),
  };
}
const answers = ({ api }: ReturnType<typeof table>) => api.attempt.mock.calls.map(([{ question, correct }]) => `${question} ${correct}`);

it('lets the friend answer once, after a natural pause', async () => {
  const { match, play, wait, api } = table();
  play(4);
  expect(match()).toMatchObject({ count: 1, isThinking: true, moves: [], last: 4 });
  await wait(450);
  expect(match().count).toBe(1);
  await wait(500);
  expect(match()).toMatchObject({ count: 2, isThinking: false });
  await wait(5000);
  expect(match().count).toBe(2);
  expect(api.announce.mock.calls[0]![0]).toBe('Me: 4');
  expect(api.announce.mock.calls[1]![0]).toMatch(/^One: \d$/);
});

it('begins with the friend when it is its turn, and stands still while the game is paused', async () => {
  const { match, wait, now, play } = table({ begins: 1 });
  now({ paused: true });
  await wait(3000);
  expect(match().count).toBe(0);
  now({});
  await wait(1000);
  expect(match().count).toBe(1);
  now({ paused: true });
  play(match().state.cells.indexOf('.'));
  expect(match()).toMatchObject({ count: 1, moves: [], canUndo: false });
});

it('refuses what does not fit: a full place, a second tap, a tap while the friend thinks', async () => {
  const { match, play, do: act_, wait } = table();
  const before = match();
  act_(() => {
    expect(before.play(4)).toBe(true);
    expect(before.play(0)).toBe(false);
  });
  expect(match().count).toBe(1);
  play(0);
  expect(match()).toMatchObject({ count: 1, nudge: 1 });
  await wait(1000);
  play(4);
  expect(match().count).toBe(2);
});

it('shows a tip until somebody moves, as often as somebody asks', async () => {
  const { match, play, wait, now } = table();
  play(4);
  await wait(1000);
  now({ hint: 1 });
  await wait(500);
  const { tip } = match();
  expect(match().moves).toContain(tip);
  await wait(5000);
  expect(match().tip).toBe(tip);
  play(tip!);
  expect(match().tip).toBeNull();
  await wait(1000);
  // The hint of before is not given again, a new one is.
  expect(match().tip).toBeNull();
  now({ hint: 2 });
  await wait(500);
  expect(match().tip).not.toBeNull();
});

it('takes back a move with its answer, and starts again', async () => {
  const { match, play, wait, do: act_ } = table();
  play(4);
  await wait(1000);
  act_(() => match().undo());
  expect(match()).toMatchObject({ count: 0, canUndo: false });
  play(4);
  act_(() => match().undo());
  await wait(3000);
  expect(match().count).toBe(0);
  play(0);
  act_(() => match().again());
  await wait(3000);
  expect(match().count).toBe(0);
});

it('completes a won match once, after everybody has seen it', async () => {
  const hall = table(simple);
  // The friend fills 0 and 1, the child 6, 7 and 8.
  for (const move of [6, 7]) {
    hall.play(move);
    await hall.wait(1000);
  }
  hall.play(8);
  expect(hall.match()).toMatchObject({ outcome: 0, turn: null, ending: null });
  await hall.wait(1000);
  expect(answers(hall)).toEqual(['played true', 'not-lost true', 'won true']);
  expect(hall.match().ending).toMatchObject({ result: 'won', isChoice: false });
  expect(hall.api.complete).not.toHaveBeenCalled();
  await hall.wait(6000);
  expect(hall.api.complete).toHaveBeenCalledTimes(1);
});

it('offers the same match again when the friend has won, and only the last one counts', async () => {
  const hall = table(simple);
  const lose = async () => {
    for (const move of [3, 4, 8]) {
      hall.play(move);
      await hall.wait(1000);
    }
    await hall.wait(8000);
  };
  await lose();
  expect(hall.match()).toMatchObject({ outcome: 1, ending: { result: 'lost', isChoice: true } });
  expect(hall.api.complete).not.toHaveBeenCalled();
  // Nothing is counted, and nobody says "What else could it be?".
  expect(answers(hall)).toEqual([]);
  hall.do(() => hall.match().again());
  expect(hall.match()).toMatchObject({ count: 0, outcome: null, ending: null });
  // The next match does not begin with the rest of the question.
  expect(hall.api.say.mock.calls.at(-1)).toEqual(['']);
  await lose();
  // There is no tip any more. Whoever asks for help hears the question once more.
  const said = hall.api.say.mock.calls.length;
  hall.now({ hint: 1 });
  expect(hall.api.say.mock.calls.slice(said)).toEqual([hall.api.say.mock.calls[0]]);
  hall.do(() => hall.match().goOn());
  hall.do(() => hall.match().goOn());
  expect(answers(hall)).toEqual(['played true', 'not-lost false', 'won false']);
  // With a single try the answer would be shown after "won false", if the round was not solved already.
  expect(hall.api.markSolved.mock.invocationCallOrder[0]).toBeLessThan(hall.api.attempt.mock.invocationCallOrder[0]!);
  await hall.wait(10);
  expect(hall.api.complete).toHaveBeenCalledTimes(1);
});

it('says again what a menu has cut off, and asks its question again in any case', async () => {
  const hall = table(simple);
  // Without the silence at the beginning of a match.
  const said = () => (hall.api.say.mock.calls as unknown as string[][]).filter(([words]) => words !== '').length;
  const menu = async () => {
    hall.now({ paused: true, held: true });
    await hall.wait(20_000);
    hall.now({});
  };
  for (const move of [3, 4, 8]) {
    hall.play(move);
    await hall.wait(1000);
  }
  await hall.wait(8000);
  expect(said()).toBe(1);
  await menu();
  expect(said()).toBe(2);
  hall.do(() => hall.match().again());
  for (const move of [6, 7]) {
    hall.play(move);
    await hall.wait(1000);
  }
  hall.play(8);
  await hall.wait(1000);
  expect(said()).toBe(3);
  await menu();
  expect(said()).toBe(4);
  // The word of before the menu does not end the match in the middle of the new one.
  await hall.wait(1000);
  expect(hall.api.complete).not.toHaveBeenCalled();
  await hall.wait(5000);
  expect(said()).toBe(4);
  expect(hall.api.complete).toHaveBeenCalledTimes(1);
});

it('lets two children play, for this activity from now on', async () => {
  const hall = table();
  hall.play(4);
  hall.do(() => hall.match().setPartner('beside'));
  expect(hall.match()).toMatchObject({ count: 0, partner: 'beside', names: ['Zero', 'One'] });
  for (const move of [0, 3, 1, 4, 2]) hall.play(move);
  expect(hall.match()).toMatchObject({ count: 5, outcome: 0, isThinking: false });
  await hall.wait(8000);
  expect(answers(hall)).toEqual(['played true', 'not-lost true', 'won true']);
  expect(hall.api.complete).toHaveBeenCalledTimes(1);
});

it('waits until a move has been seen, but not in calm mode', async () => {
  const slow = { takes: () => 2000 };
  const { match, play, wait } = table(slow);
  play(4);
  await wait(2400);
  expect(match().count).toBe(1);
  await wait(600);
  expect(match().count).toBe(2);
  const calm = table({ ...slow });
  calm.now({ reducedMotion: true });
  calm.play(4);
  await calm.wait(1000);
  expect(calm.match().count).toBe(2);
});

it('leaves choosing to a game that can do it better', async () => {
  const choose = vi.fn((_state: ReturnType<typeof startOf>, _rng: unknown, why: 'answer' | 'tip') => (why === 'tip' ? 7 : 0));
  const { match, play, wait, now } = table({ choose });
  play(4);
  await wait(1000);
  expect(match().last).toBe(0);
  now({ hint: 1 });
  await wait(100);
  expect(match().tip).toBe(7);
});
