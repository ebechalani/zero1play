// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Side } from '../kit/match/rules.ts';
import type { MemoryCard } from './logic.ts';
import type { Play } from './play.ts';
import { EMPTY_TABLE } from './table.ts';
import { useDuel } from './useDuel.ts';

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** All pairs are found already: who has which one decides about the end. The child plays for side 0. */
function table(owners: Record<string, Side>) {
  const api = {
    attempt: vi.fn(), markSolved: vi.fn(), complete: vi.fn(), announce: vi.fn(), sfx: vi.fn(),
    say: vi.fn(() => Promise.resolve('none')),
  };
  const found = Object.keys(owners);
  const cards = found.flatMap((pair) => [{ key: `${pair}1` }, { key: `${pair}2` }]) as unknown as MemoryCard[];
  const play = { cards, table: { ...EMPTY_TABLE, found }, player: 0, owners, turned: [], turn: vi.fn(), restart: vi.fn() } as unknown as Play;
  const env = { friend: 'one', hint: 0, paused: false, reveal: false, speed: 1, resource: () => undefined } as unknown as StageEnv;
  const { result, rerender } = renderHook(
    (change: Partial<StageEnv>) =>
      useDuel({
        play, dealt: cards, match: { seed: 5, begins: 'child', friend: 1 } as never, child: 0, opponent: ['friend', vi.fn()], listen: 0, nudge: 0, onRestart: vi.fn(),
        env: { ...env, ...change }, api: api as unknown as StageApi,
      }),
    { wrapper: StrictMode, initialProps: {} },
  );
  return {
    api,
    duel: () => result.current,
    now: (change: Partial<StageEnv>) => act(() => rerender(change)),
    do: (what: () => void) => act(what),
    async wait(ms: number) {
      for (let rest = ms; rest > 0; rest -= 250) await act(() => vi.advanceTimersByTimeAsync(Math.min(rest, 250)));
    },
  };
}
const answers = ({ api }: ReturnType<typeof table>) => api.attempt.mock.calls.map(([{ question, correct }]) => `${question} ${correct}`);

it('ends a draw as a round that is solved, however few tries a teacher allows', async () => {
  const hall = table({ cat: 0, dog: 1 });
  await hall.wait(8000);
  expect(hall.duel().ending).toMatchObject({ result: 'draw', isChoice: false });
  expect(answers(hall)).toEqual(['played true', 'not-lost true', 'won false']);
  expect(hall.api.markSolved.mock.invocationCallOrder[0]).toBeLessThan(hall.api.attempt.mock.invocationCallOrder[0]!);
  expect(hall.api.complete).toHaveBeenCalledTimes(1);
});

it('says the ending again when a menu has cut it off, and only then', async () => {
  const hall = table({ cat: 0, dog: 0 });
  const said = () => hall.api.say.mock.calls.length;
  await vi.waitFor(async () => {
    await hall.wait(250);
    expect(said()).toBe(1);
  });
  hall.now({ paused: true, held: true });
  await hall.wait(20_000);
  expect(hall.api.complete).not.toHaveBeenCalled();
  hall.now({});
  expect(said()).toBe(2);
  await hall.wait(8000);
  expect(said()).toBe(2);
  expect(hall.api.complete).toHaveBeenCalledTimes(1);
});

it('asks after a lost match whether to play again, and once more after a menu or when somebody wants help', async () => {
  const hall = table({ cat: 1, dog: 1 });
  await hall.wait(8000);
  expect(hall.duel().ending).toMatchObject({ result: 'lost', isChoice: true });
  expect(answers(hall)).toEqual([]);
  expect(hall.api.say).toHaveBeenCalledTimes(1);
  hall.now({ paused: true, held: true });
  hall.now({});
  expect(hall.api.say).toHaveBeenCalledTimes(2);
  hall.now({ hint: 1 });
  const [question] = hall.api.say.mock.calls;
  expect(hall.api.say.mock.calls).toEqual([question, question, question]);
  hall.do(() => hall.duel().goOn());
  await hall.wait(10);
  expect(answers(hall)).toEqual(['played true', 'not-lost false', 'won false']);
  expect(hall.api.complete).toHaveBeenCalledTimes(1);
});

it('asks no more when the next match begins', async () => {
  const hall = table({ cat: 1, dog: 1 });
  await hall.wait(8000);
  hall.do(() => hall.duel().again());
  expect(hall.api.say.mock.calls.at(-1)).toEqual(['']);
});
