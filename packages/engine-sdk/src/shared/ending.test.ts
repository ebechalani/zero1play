// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { holdClock } from './clock.ts';
import { ANSWER_TIME, heard, showPace, useEnding, useShownSteps } from './ending.ts';

afterEach(cleanup);

const start = { isRight: false, isHeard: false, paused: false, reveal: false };
function round() {
  const api = { markSolved: vi.fn(), complete: vi.fn() };
  const { rerender } = renderHook(({ isRight, isHeard, ...env }) => useEnding(isRight, isHeard, env, api), { initialProps: start });
  return { api, now: (change: Partial<typeof start>) => rerender({ ...start, ...change }) };
}

it('tells at once that everything is right, and ends the round when its last word was heard', () => {
  const { api, now } = round();
  now({ isRight: true });
  expect([api.markSolved, api.complete].map(({ mock }) => mock.calls.length)).toEqual([1, 0]);
  // Nobody would notice the end of the round behind a window.
  now({ isRight: true, isHeard: true, paused: true });
  expect(api.complete).not.toHaveBeenCalled();
  now({ isRight: true, isHeard: true });
  now({ isRight: true, isHeard: true, paused: true });
  now({ isRight: true, isHeard: true });
  expect([api.markSolved, api.complete].map(({ mock }) => mock.calls.length)).toEqual([1, 1]);
});

it('says nothing about a round whose answer had to be shown', () => {
  const { api, now } = round();
  now({ isRight: true, isHeard: true, reveal: true });
  expect(api.markSolved).not.toHaveBeenCalled();
  expect(api.complete).not.toHaveBeenCalled();
});

it('shows a solution at the wished pace while there is time', () => {
  expect(showPace(3, 750)).toBe(750);
  expect(showPace(0, 750)).toBe(750);
});

it('shows a long solution quicker, so that its last step is seen too', () => {
  for (const steps of [1, 8, 10, 14, 25]) for (const wished of [420, 750, 1500]) expect(steps * showPace(steps, wished)).toBeLessThan(ANSWER_TIME - 1000);
});

describe('the last words of a round', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const listen = (saying: unknown, speed = 1) => {
    const over = vi.fn();
    void heard(saying, speed).then(over);
    return over;
  };
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

  it('leave time to look, and nobody waits for ever for a voice', async () => {
    const [short, lost] = [listen('said already'), listen(new Promise(() => {}))];
    await pass(1299);
    expect(short).not.toHaveBeenCalled();
    await pass(1);
    expect(short).toHaveBeenCalledTimes(1);
    await pass(3699);
    expect(lost).not.toHaveBeenCalled();
    await pass(1);
    expect(lost).toHaveBeenCalledTimes(1);
  });

  it('stand still while a menu is open, also when they begin behind it', async () => {
    const before = listen('said already');
    await pass(1000);
    const [one, two] = [holdClock(), holdClock()];
    const behind = listen('said already');
    await pass(60_000);
    one();
    one();
    await pass(60_000);
    expect([before, behind].map((over) => over.mock.calls.length)).toEqual([0, 0]);
    two();
    await pass(299);
    expect(before).not.toHaveBeenCalled();
    await pass(1);
    expect([before, behind].map((over) => over.mock.calls.length)).toEqual([1, 0]);
    await pass(1000);
    expect(behind).toHaveBeenCalledTimes(1);
  });
});

describe('the steps of a shown solution', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const solution = (count: number, wished: number, speed = 1) =>
    renderHook((env: { reveal: boolean; held: boolean }) => useShownSteps(count, wished, { ...env, speed }), { initialProps: { reveal: false, held: false } });
  const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  /** As on a screen, which is drawn again after every step. */
  const play = (ms: number) => Array.from({ length: ms / 20 }, () => pass(20));

  it('come one after the other, and only when the solution is asked for', () => {
    const { result, rerender } = solution(3, 600);
    pass(5000);
    expect(result.current).toBe(0);
    rerender({ reveal: true, held: false });
    const seen = Array.from({ length: 6 }, () => (pass(600), result.current));
    expect(seen).toEqual([0, 1, 2, 3, 3, 3]);
  });

  it('are all there before the player goes on, however many they are and however slow the game is', () => {
    for (const [count, speed] of [[1, 1], [12, 1], [40, 1], [8, 0.5], [60, 0.5]]) {
      const { result, rerender, unmount } = solution(count, 900, speed);
      rerender({ reveal: true, held: false });
      play(ANSWER_TIME - 700);
      expect(result.current, `${count} steps at speed ${speed}`).toBe(count);
      unmount();
    }
  });

  it('leave out a picture when the computer is late', () => {
    const { result, rerender } = solution(5, 500);
    rerender({ reveal: true, held: false });
    const now = performance.now();
    // The browser was busy for two seconds, and all its timers ring only now.
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now + 2000);
    pass(700);
    expect(result.current).toBe(3);
    clock.mockRestore();
  });

  it('are there at once when nobody wishes for a pause between them', () => {
    const { result, rerender } = solution(3, 0);
    rerender({ reveal: true, held: false });
    play(760);
    expect(result.current).toBe(3);
  });

  it('stand still while a menu is open', () => {
    const { result, rerender } = solution(4, 500);
    rerender({ reveal: true, held: false });
    pass(700);
    expect(result.current).toBe(1);
    pass(300);
    rerender({ reveal: true, held: true });
    pass(60_000);
    expect(result.current).toBe(1);
    rerender({ reveal: true, held: false });
    pass(199);
    expect(result.current).toBe(1);
    pass(1);
    expect(result.current).toBe(2);
  });
});
