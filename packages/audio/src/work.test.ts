import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { finish, inBackground } from './work.ts';

function* job(steps: number, costMs = 0): Generator<void, string> {
  for (let i = 0; i < steps; i++) {
    vi.advanceTimersByTime(costMs);
    yield;
  }
  return 'done';
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('work in small portions', () => {
  it('finishes at once when asked to', () => {
    expect(finish(job(5))).toBe('done');
  });
  it('lets the screen breathe between the portions', () => {
    const done = vi.fn();
    inBackground(job(10, 2), done);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    // The first portion is over after three milliseconds.
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(done).toHaveBeenCalledExactlyOnceWith('done');
  });
  it('hurries when somebody is waiting, and reports only once', () => {
    const done = vi.fn();
    const task = inBackground(job(10, 2), done);
    vi.advanceTimersByTime(1);
    task.hurry();
    expect(done).toHaveBeenCalledOnce();
    task.hurry();
    vi.advanceTimersByTime(500);
    expect(done).toHaveBeenCalledOnce();
  });
  it('stops when nobody wants the result any more', () => {
    const done = vi.fn();
    const task = inBackground(job(10, 2), done);
    vi.advanceTimersByTime(1);
    task.cancel();
    vi.advanceTimersByTime(500);
    expect(done).not.toHaveBeenCalled();
  });
});
