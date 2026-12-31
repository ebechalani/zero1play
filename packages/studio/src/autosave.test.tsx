// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAutosave } from './autosave.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
/** A save that ends when the test says so. */
function slowSave() {
  const calls: { value: string; finish(): void; fail(): void }[] = [];
  const save = vi.fn((value: string) => new Promise<void>((resolve, reject) => calls.push({ value, finish: resolve, fail: () => reject(new Error('full')) })));
  return { calls, save };
}

describe('autosave', () => {
  it('waits for a pause and saves the last value once', async () => {
    const save = vi.fn(async (_value: string) => {});
    const { result, rerender } = renderHook(({ value }) => useAutosave(value, save, 500), { initialProps: { value: 'a' } });
    await pass(1000);
    expect(save).not.toHaveBeenCalled();
    for (const value of ['ab', 'abc', 'abcd']) {
      rerender({ value });
      await pass(200);
    }
    expect(save).not.toHaveBeenCalled();
    expect(result.current.state).toBe('waiting');
    await pass(500);
    expect(save.mock.calls).toEqual([['abcd']]);
    expect(result.current.state).toBe('saved');
  });

  it('never runs two saves at once, and does not forget what changed meanwhile', async () => {
    const { calls, save } = slowSave();
    const { result, rerender } = renderHook(({ value }) => useAutosave(value, save, 100), { initialProps: { value: '1' } });
    rerender({ value: '2' });
    await pass(100);
    rerender({ value: '3' });
    await pass(500);
    expect(calls).toHaveLength(1);
    expect(result.current.state).toBe('saving');
    calls[0].finish();
    await pass(0);
    expect(calls.map((call) => call.value)).toEqual(['2', '3']);
    calls[1].finish();
    await pass(0);
    expect(result.current.state).toBe('saved');
  });

  it('says when it failed, and tries again with the next change', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { calls, save } = slowSave();
    const { result, rerender } = renderHook(({ value }) => useAutosave(value, save, 100), { initialProps: { value: '1' } });
    rerender({ value: '2' });
    await pass(100);
    calls[0].fail();
    await pass(0);
    expect(result.current.state).toBe('failed');
    rerender({ value: '3' });
    await pass(100);
    calls[1].finish();
    await pass(0);
    expect(result.current.state).toBe('saved');
  });

  it('saves when the screen closes', async () => {
    const save = vi.fn(async (_value: string) => {});
    const { rerender, unmount } = renderHook(({ value }) => useAutosave(value, save, 5000), { initialProps: { value: 'a' } });
    rerender({ value: 'b' });
    unmount();
    await pass(0);
    expect(save.mock.calls).toEqual([['b']]);
  });

  it('takes what arrives after the screen has closed', async () => {
    const save = vi.fn(async (_value: string) => {});
    const { result, unmount } = renderHook(({ value }) => useAutosave(value, save, 5000), { initialProps: { value: 'a' } });
    // As long as it is open, a change goes the usual way.
    expect(result.current.late((value) => `${value}!`)).toBe(false);
    unmount();
    expect(result.current.late((value) => `${value}?`)).toBe(true);
    await pass(0);
    expect(save.mock.calls).toEqual([['a?']]);
  });

  it('can be asked to save now', async () => {
    const save = vi.fn(async (_value: string) => {});
    const { result, rerender } = renderHook(({ value }) => useAutosave(value, save, 5000), { initialProps: { value: 'a' } });
    rerender({ value: 'b' });
    await act(async () => expect(await result.current.flush()).toBe(true));
    expect(save.mock.calls).toEqual([['b']]);
    await pass(10_000);
    expect(save).toHaveBeenCalledTimes(1);
  });
});
