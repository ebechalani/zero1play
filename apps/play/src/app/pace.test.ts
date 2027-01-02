// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { findPace, watchCircle } from './pace.ts';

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

describe('the circle that opens the next screen', () => {
  let root: HTMLElement;
  let waiting: (() => void)[] = [];
  beforeEach(() => {
    waiting = [];
    vi.stubGlobal('requestAnimationFrame', (draw: () => void) => waiting.push(draw));
    watchCircle((root = document.createElement('div')));
  });
  afterEach(() => void Reflect.deleteProperty(document, 'startViewTransition'));
  const send = (type: string, pseudoElement: string) => root.dispatchEvent(Object.assign(new Event(type), { pseudoElement }));
  /** An animation that the device draws in so many pictures. */
  const draw = (pictures: number, part = '::view-transition-new(root)') => {
    send('animationstart', part);
    for (let i = 0; i < pictures; i++) for (const next of waiting.splice(0)) next();
    send('animationend', part);
  };

  it('stays where it is drawn well, also after one that jumped', () => {
    for (const pictures of [30, 2, 24, 1, 12]) draw(pictures);
    expect(root.dataset.circle).toBeUndefined();
  });
  it('is left out where it jumps twice', () => {
    draw(3);
    expect(root.dataset.circle).toBeUndefined();
    draw(1, '::view-transition-old(root)');
    expect(root.dataset.circle).toBe('none');
  });
  it('is not there for whoever wants it calm', () => {
    document.startViewTransition = vi.fn<typeof document.startViewTransition>();
    watchCircle(root);
    expect(document.startViewTransition).toBeTypeOf('function');
    root.dataset.motion = 'reduced';
    expect(document.startViewTransition).toBeUndefined();
  });
  it('is not judged by other movements', () => {
    for (let i = 0; i < 3; i++) draw(1, '');
    expect(root.dataset.circle).toBeUndefined();
  });

  describe('that the browser gives up', () => {
    const giveUp = (name: string) => {
      document.startViewTransition = () => ({ ready: Promise.reject(new DOMException('given up', name)) }) as never;
      watchCircle(root);
      return () => document.startViewTransition(() => {}).ready;
    };

    it('because the next screen took too long is left out after the second time, and nobody hears of it', async () => {
      const change = giveUp('TimeoutError');
      await change();
      expect(root.dataset.circle).toBeUndefined();
      await change();
      expect(root.dataset.circle).toBe('none');
      // The router finds nothing that it could start, neither forwards nor on the way back.
      expect(document.startViewTransition).toBeUndefined();
    });
    it('for another reason is told to whoever asked for it', async () => {
      const change = giveUp('AbortError');
      for (let i = 0; i < 3; i++) await expect(change()).rejects.toThrow('given up');
      expect(root.dataset.circle).toBeUndefined();
    });
  });
});
