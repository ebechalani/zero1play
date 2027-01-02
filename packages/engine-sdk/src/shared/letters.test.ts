// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react';
import { createElement, useLayoutEffect } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { onLetters, useLetters } from './letters.ts';

/** A font that arrives when the test wants it to. This is the only way in which Safari tells it. */
function font(status = 'unloaded') {
  let [resolve, reject] = [() => {}, () => {}];
  const loaded = new Promise<void>((...both) => ([resolve, reject] = both));
  const asked = vi.fn(() => loaded);
  const face = { status, asked, arrive: () => ((face.status = 'loaded'), resolve()), fail: () => ((face.status = 'error'), reject()) };
  return Object.defineProperty(face, 'loaded', { get: asked });
}

const setFonts = (...fonts: unknown[]) => Object.defineProperty(document, 'fonts', { configurable: true, value: new Set(fonts) });
const nextPicture = () => act(() => vi.advanceTimersByTimeAsync(20));

/** What the hook says each time a game is drawn. */
function game(afterDrawing = () => {}) {
  const drawn: number[] = [];
  renderHook(() => {
    drawn.push(useLetters());
    useLayoutEffect(afterDrawing, []);
  });
  return drawn;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Reflect.deleteProperty(document, 'fonts');
});

it('draws once more when letters have arrived, however many fonts came together', async () => {
  const [latin, arabic, digits, broken] = [font(), font(), font(), font()];
  setFonts(latin, arabic, digits, broken);
  const drawn = game();
  expect(drawn).toEqual([0]);

  latin.arrive();
  arabic.arrive();
  broken.fail();
  await nextPicture();
  expect(drawn).toEqual([0, 2]);

  digits.arrive();
  await nextPicture();
  expect(drawn).toEqual([0, 2, 3]);
});

it('misses no font that arrives while a game is drawn for the first time', () => {
  const quick = font();
  setFonts(quick);
  expect(game(quick.arrive)).toEqual([0, 1]);
});

it('draws nothing again for letters that were there before, and finds fonts that came into the page later', async () => {
  const [known, fresh] = [font('loaded'), font()];
  setFonts(known);
  known.arrive();
  const first = game();
  await nextPicture();
  expect(first).toEqual([1]);

  setFonts(known, fresh);
  const second = game();
  fresh.arrive();
  await nextPicture();
  expect(first).toEqual([1, 2]);
  expect(second).toEqual([1, 2]);
});

it('tells everybody once for fonts that came together, and nobody who has stopped listening', async () => {
  const [latin, arabic, digits] = [font(), font(), font()];
  setFonts(latin, arabic, digits);
  const [one, two] = [vi.fn(), vi.fn()];
  const stop = [onLetters(one), onLetters(two)];
  latin.arrive();
  arabic.arrive();
  await nextPicture();
  expect([one, two].map((tell) => tell.mock.calls.length)).toEqual([1, 1]);

  stop[0]!();
  digits.arrive();
  await nextPicture();
  expect([one, two].map((tell) => tell.mock.calls.length)).toEqual([1, 2]);
  stop[1]!();
});

it('asks every font once, however often somebody listens', () => {
  const latin = font();
  setFonts(latin);
  for (let i = 0; i < 5; i++) onLetters(() => {})();
  expect(latin.asked).toHaveBeenCalledTimes(1);
});

it('works in a browser that cannot tell, and without a browser', () => {
  expect(game()).toEqual([0]);
  expect(renderToString(createElement(() => String(useLetters())))).toBe('0');
});
