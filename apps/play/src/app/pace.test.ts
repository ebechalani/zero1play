// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { findPace } from './pace.ts';

/** A screen that shows a picture every `gap` milliseconds. `gapAt` can change that for single ones. */
function screen(gapAt: (picture: number) => number) {
  let now = 1000;
  let picture = 0;
  vi.stubGlobal('requestAnimationFrame', (draw: (now: number) => void) => queueMicrotask(() => draw((now += gapAt(picture++)))));
}
const paceWith = async (gapAt: (picture: number) => number) => {
  screen(gapAt);
  const root = document.createElement('div');
  await findPace(root);
  return root.dataset.pace;
};
afterEach(() => vi.unstubAllGlobals());

describe('the pace of a computer', () => {
  it('is left alone where everything runs smoothly, also after a long pause', async () => {
    expect(await paceWith(() => 16.7)).toBeUndefined();
    expect(await paceWith((picture) => (picture === 20 ? 60_000 : picture % 9 === 0 ? 50 : 16.7))).toBeUndefined();
  });
  it('is not judged by a busy moment', async () => {
    expect(await paceWith((picture) => (picture < 61 ? 70 : 16.7))).toBeUndefined();
  });
  it('is slow when it stays slow', async () => {
    expect(await paceWith(() => 45)).toBe('slow');
  });
});
