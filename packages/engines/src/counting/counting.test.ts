// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react';
import { ANSWER_TIME } from '@zero1/engine-sdk';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { tellingPace, useSteps } from './counting.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** In small pieces, so that every step is drawn before the next one. */
const pass = (ms: number) => {
  for (let i = 0; i < ms; i += 10) act(() => void vi.advanceTimersByTime(10));
};

it.each([1, 0.5])('thirty things are counted before the player goes on, also on a slow computer, at speed %f', (speed) => {
  const now = performance.now.bind(performance);
  let drawing = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now() + drawing);
  const begin = performance.now();
  // Every step is drawn for so long that nothing else can happen.
  const onStep = () => void (drawing += 50);
  const { result } = renderHook(() => useSteps({ of: true, count: 30, ...tellingPace(30, speed), onStep }));
  while (result.current < 30 && performance.now() - begin < 2 * ANSWER_TIME) act(() => void vi.advanceTimersByTime(5));
  expect(result.current).toBe(30);
  expect(performance.now() - begin).toBeLessThan(ANSWER_TIME - 500);
});

it('stands still behind a menu, and goes on where it was', () => {
  const { result, rerender } = renderHook((isWaiting: boolean) => useSteps({ of: true, count: 5, every: 100, isWaiting }), { initialProps: false });
  pass(250);
  expect(result.current).toBe(2);
  rerender(true);
  pass(5000);
  expect(result.current).toBe(2);
  rerender(false);
  pass(40);
  expect(result.current).toBe(2);
  pass(20);
  expect(result.current).toBe(3);
});
