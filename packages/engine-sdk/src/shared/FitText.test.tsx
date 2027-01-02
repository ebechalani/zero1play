// @vitest-environment happy-dom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FitText } from './FitText.tsx';
import { useLetters } from './letters.ts';

/** The width of the word in the height of its letters. The real ones are wider than those that stood in for them. */
let wide = 2;
let arrive = () => {};

/** A game that chooses the size of its letters, in a box of 100 x 40 pixels. */
function Game({ size }: { size(letters: number): number }) {
  return (
    <div data-game style={{ fontSize: size(useLetters()) }}>
      <FitText style={{ padding: 0 }}>umbrella</FitText>
    </div>
  );
}
const shrunk = (container: HTMLElement) => parseFloat(container.querySelector<HTMLElement>('.z1-fit-text > span')!.style.fontSize);

beforeEach(() => {
  vi.useFakeTimers();
  wide = 2;
  const font = { status: 'unloaded', loaded: new Promise<void>((done) => (arrive = done)) };
  void font.loaded.then(() => ([wide, font.status] = [3.7, 'loaded']));
  Object.defineProperty(document, 'fonts', { configurable: true, value: new Set([font]) });
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  for (const [name, value] of [['clientWidth', 100], ['clientHeight', 40], ['offsetHeight', 20]] as const) vi.spyOn(HTMLElement.prototype, name, 'get').mockReturnValue(value);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return wide * parseFloat(this.style.fontSize) * parseFloat(this.closest<HTMLElement>('[data-game]')!.style.fontSize);
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Reflect.deleteProperty(document, 'fonts');
});

it('makes a word smaller when its real letters arrive and need more room', async () => {
  const { container } = render(<Game size={() => 40} />);
  expect(shrunk(container)).toBe(1);
  arrive();
  await act(() => vi.advanceTimersByTimeAsync(40));
  // 3.7 x 40 pixels are 148, and 100 are there.
  expect(shrunk(container)).toBeGreaterThan(0.66);
  expect(shrunk(container)).toBeLessThan(0.68);
});

it('leaves it alone when the game itself writes smaller with the real letters', async () => {
  const { container } = render(<Game size={(letters) => (letters > 0 ? 26 : 40)} />);
  arrive();
  await act(() => vi.advanceTimersByTimeAsync(40));
  // 3.7 x 26 pixels are 96.
  expect(shrunk(container)).toBe(1);
});
