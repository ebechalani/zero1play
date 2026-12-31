// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useEnding } from './ending.ts';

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
