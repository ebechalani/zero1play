import { describe, expect, it } from 'vitest';
import { makeWay, type Box, type BubbleSurroundings } from './bubble.ts';

const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, right: left + width, bottom: top + height });
/** A phone, with the way home on the left as in English. */
const phone = (changes: Partial<BubbleSurroundings> = {}): BubbleSurroundings => ({ view: box(0, 0, 390, 600), sign: box(90, 320, 80, 36), home: box(16, 14, 56, 64), ...changes });
const tablet = (changes: Partial<BubbleSurroundings> = {}) => phone({ view: box(0, 0, 1024, 600), ...changes });
const after = (bubble: Box, room: BubbleSurroundings) => {
  const { shift, sink } = makeWay(bubble, room);
  return { left: bubble.left + shift, right: bubble.right + shift, top: bubble.top + sink };
};

describe('the speech bubble', () => {
  it('stays above the one who speaks when nothing is in the way', () => {
    expect(makeWay(box(400, 120, 300, 180), tablet())).toEqual({ shift: 0, sink: 0 });
  });

  it('stays inside the window on both sides', () => {
    expect(after(box(-50, 120, 300, 180), tablet()).left).toBe(12);
    expect(after(box(800, 120, 300, 180), tablet()).right).toBe(1012);
  });

  it('leans away from the name of the child', () => {
    const sign = box(400, 280, 80, 36);
    expect(after(box(420, 120, 300, 180), tablet({ sign })).left).toBe(488);
    expect(after(box(150, 120, 300, 180), tablet({ sign })).right).toBe(392);
  });

  it('stands beside the way home, on either side of the window', () => {
    const bubble = box(40, 30, 300, 200);
    expect(after(bubble, tablet())).toMatchObject({ left: 80, top: 30 });
    expect(after(box(700, 30, 300, 200), tablet({ home: box(952, 14, 56, 64) }))).toMatchObject({ right: 944, top: 30 });
  });

  it('goes below the way home when there is no space beside it', () => {
    expect(after(box(60, 30, 360, 250), phone())).toMatchObject({ right: 378, top: 86 });
  });

  it('never leaves its own tail behind', () => {
    // Half of the bubble is 100 wide, and its corner takes 60 of it.
    expect(makeWay(box(-150, 120, 200, 100), tablet()).shift).toBe(40);
  });

  it('never leaves the window at the top', () => {
    expect(after(box(300, -40, 300, 400), tablet()).top).toBe(8);
  });
});
