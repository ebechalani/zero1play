// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useLater } from './later.ts';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const stage = () => renderHook(({ holds }) => useLater(holds), { initialProps: { holds: false } });

it('stands still while a menu is open, and then needs only the time that was left', () => {
  const { result, rerender } = stage();
  const ring = vi.fn();
  result.current.later(ring, 1000);
  vi.advanceTimersByTime(700);
  rerender({ holds: true });
  vi.advanceTimersByTime(60_000);
  expect(ring).not.toHaveBeenCalled();
  rerender({ holds: false });
  vi.advanceTimersByTime(299);
  expect(ring).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(ring).toHaveBeenCalledTimes(1);
});

it('keeps what was planned behind an open menu until the menu is closed', async () => {
  const { result, rerender } = stage();
  rerender({ holds: true });
  const over = vi.fn();
  void result.current.wait(500).then(over);
  await vi.advanceTimersByTimeAsync(5000);
  expect(over).not.toHaveBeenCalled();
  rerender({ holds: false });
  await vi.advanceTimersByTimeAsync(500);
  expect(over).toHaveBeenCalledTimes(1);
});

it('does nothing that was called off', () => {
  const { result } = stage();
  const [one, two, three] = [vi.fn(), vi.fn(), vi.fn()];
  const stop = result.current.later(one, 100);
  result.current.later(two, 100);
  stop();
  vi.advanceTimersByTime(100);
  result.current.later(three, 100);
  result.current.forgetAll();
  vi.advanceTimersByTime(1000);
  expect([one, two, three].map((what) => what.mock.calls.length)).toEqual([0, 1, 0]);
});

it('does nothing more when the stage has gone, whenever it was planned', () => {
  const { result, unmount } = stage();
  const ring = vi.fn();
  result.current.later(ring, 100);
  unmount();
  result.current.later(ring, 100);
  vi.advanceTimersByTime(1000);
  expect(ring).not.toHaveBeenCalled();
});

it('does only once what was planned in the moment in which the stage appears', () => {
  const ring = vi.fn();
  renderHook(() => {
    const { later } = useLater(false);
    // The parts inside a stage are there a little earlier than the stage itself.
    useLayoutEffect(() => later(ring, 100), [later]);
  });
  vi.advanceTimersByTime(1000);
  expect(ring).toHaveBeenCalledTimes(1);
});
