import type { Grid, Size } from '@zero1/engine-sdk';
import { describe, expect, it } from 'vitest';
import { arrange, closenessOf, lensOver, longestOf, needsTwoLines, sideBySide, snake, spotsIn, widthOf } from './board.ts';

const ROOMS = [[320, 326], [350, 551], [610, 290], [747, 467], [1004, 639], [1524, 946]].map(([width, height]) => ({ width, height }));
const COUNTS = [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24];

describe('memory: the board', () => {
  it('fits every number of cards into every room', () => {
    for (const room of ROOMS)
      for (const count of COUNTS)
        for (const wordWidth of [0, 164]) {
          const { cols, rows, width, height, gap } = arrange({ count, room, scale: 1, wordWidth });
          expect(cols * rows).toBeGreaterThanOrEqual(count);
          expect(cols * (width + gap) - gap).toBeLessThanOrEqual(room.width);
          expect(rows * (height + gap) - gap).toBeLessThanOrEqual(room.height);
          expect(Math.min(width, height), `${count} cards in ${room.width} x ${room.height}`).toBeGreaterThanOrEqual(44);
        }
  });

  it('walks over every card once, without jumps', () => {
    for (const [cols, count] of [[4, 12], [6, 16], [5, 12], [3, 4]]) {
      const way = Array.from({ length: count }, (_, step) => snake(step, cols, count));
      expect([...way].sort((a, b) => a - b)).toEqual(way.map((_, i) => i));
    }
  });

  it('centres the last row, and mirrors the board for Arabic', () => {
    const grid = { cols: 4, rows: 2, width: 90, height: 90, gap: 10 };
    const [first] = spotsIn(grid, 6, false);
    expect(first).toMatchObject({ x: -150, y: -50 });
    expect(spotsIn(grid, 6, true)[0].x).toBe(150);
    expect(spotsIn(grid, 6, false).slice(4).map(({ x }) => x)).toEqual([-50, 50]);
  });

  it('does not count vowel marks', () => {
    expect(longestOf(['بَقَرَةٌ'])).toBe(4);
    expect(longestOf(['arc en ciel', 'lion'])).toBe(4);
    expect(widthOf(longestOf([]))).toBe(0);
  });

  it('has a lens that is as wide as it needs to be', () => {
    const card = { width: 370, height: 270 };
    expect(lensOver(card, 3)).toBe(lensOver(card, 0));
    expect(lensOver(card, 12)).toBe(370);
  });

  it('gives two lines only to several words', () => {
    expect(needsTwoLines('gingerbread man', 160)).toBe(true);
    expect(needsTwoLines('gingerbread man', 240)).toBe(false);
    expect(needsTwoLines('thermometer', 60)).toBe(false);
  });
});

describe('memory: cards that come closer', () => {
  /** Pixels between two cards of the same size, and between a card and the end of the room. Less than 0 means that something is covered. */
  function smallestGap(grid: Grid, room: Size, count: number, closeness: number) {
    const size = { width: grid.width * closeness, height: grid.height * closeness };
    const spots = spotsIn(grid, count, false);
    const pairs = spots.flatMap((a, i) => spots.slice(i + 1).map((b) => sideBySide([a, b], size, room, grid.gap)));
    const gaps = pairs.map(([a, b]) => Math.max(Math.abs(a.x - b.x) - size.width, Math.abs(a.y - b.y) - size.height));
    const edges = pairs.flat().map(({ x, y }) => Math.min(room.width / 2 - Math.abs(x) - size.width / 2, room.height / 2 - Math.abs(y) - size.height / 2));
    return Math.min(...gaps, ...edges);
  }

  it('can always be seen completely, and never cover each other', () => {
    for (const room of ROOMS)
      for (const count of COUNTS)
        for (const words of [{ width: 0, height: 0 }, { width: 164, height: 26 }, { width: 220, height: 0 }]) {
          const what = `${count} cards in ${room.width} x ${room.height}`;
          const grid = arrange({ count, room, scale: 1, wordWidth: words.width });
          expect(smallestGap(grid, room, count, closenessOf(grid, room, words)), what).toBeGreaterThan(-0.01);
          expect(smallestGap(grid, room, count, closenessOf(grid, room, words, 1.16)), `${what}, solved`).toBeGreaterThan(-0.01);
        }
  });
});
