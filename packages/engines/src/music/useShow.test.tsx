// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useWords } from './useShow.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** A voice that needs so many milliseconds for every sentence, and stops when it gets a new one. */
function table(ms: number) {
  const log: string[] = [];
  let stop = () => {};
  const say = (text: string) => {
    stop();
    log.push(text || 'silence');
    return new Promise<'device'>((over) => {
      const timer = setTimeout(over, text ? ms : 0, 'device');
      stop = () => (clearTimeout(timer), over('device'));
    });
  };
  const api = { say };
  return { log, words: renderHook(() => useWords(api as never)).result.current };
}

it('waits for the last words, also when they begin late', async () => {
  const { log, words } = table(4000);
  words.say('C');
  void words.silence();
  await vi.advanceTimersByTimeAsync(3500);
  words.say('C or D?');
  await vi.advanceTimersByTimeAsync(3900);
  expect(log).toEqual(['C', 'C or D?']);
  await vi.advanceTimersByTimeAsync(200);
  expect(log).toEqual(['C', 'C or D?', 'silence']);
});

it('lets no voice keep the music waiting for ever', async () => {
  const { log, words } = table(60_000);
  words.say('C');
  void words.silence();
  await vi.advanceTimersByTimeAsync(5100);
  expect(log).toEqual(['C', 'silence']);
});
