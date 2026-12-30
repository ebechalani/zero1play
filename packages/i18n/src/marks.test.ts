// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/** A browser that writes a letter from line 20 on, and one with a mark from line `withMark` on. */
function browserThatWrites(withMark: number) {
  let top = 0;
  const pen = {
    clearRect: () => {},
    fillText: (text: string) => (top = text.length > 1 ? withMark : 20),
    getImageData: (_x: number, _y: number, width: number, height: number) => ({ data: Uint8ClampedArray.from({ length: width * height * 4 }, (_, at) => (at >= top * width * 4 ? 255 : 0)) }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never);
}
/** The answer is kept, so every browser gets a fresh copy of the question. */
const ask = async () => (await import('./marks.ts')).canDrawVowelMarks();

beforeEach(() => vi.resetModules());
afterEach(() => vi.restoreAllMocks());

it('trusts a browser that leaves a letter where it is when it gets a mark', async () => {
  browserThatWrites(20);
  expect(await ask()).toBe(true);
});
it('notices a browser that moves the letter instead of the mark', async () => {
  browserThatWrites(31);
  expect(await ask()).toBe(false);
});
it('says yes where nothing can be drawn', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  expect(await ask()).toBe(true);
});
