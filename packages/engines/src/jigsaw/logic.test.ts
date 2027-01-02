import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { wayToEnd } from './advise.ts';
import { cellAspect, chooseGrid, countOf, GRIDS, gridFor, serve, setTable, SMALLEST } from './layout.ts';
import { jigsaw, type JigsawRound } from './logic.ts';
import { cutPicture, KNOB, neighbours, outline, sidesOf, straightSides } from './shapes.ts';
import { afterMove, isSolved, mix, movable, move, pushed, search, solvedBoard, wayHome } from './slide.ts';

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const LEVELS = [1, 2, 3] as const;
const time = '2026-01-01T00:00:00.000Z';
const pictures = new Map(
  ['farm', 'cow', 'apple', 'city'].map((id) => [
    id,
    zResource.parse({
      id, version: 1, kind: id === 'farm' || id === 'city' ? 'background' : 'object', category: 'x', name: { en: id }, createdAt: time, updatedAt: time,
      image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 10 },
    }),
  ]),
);
const context = (difficulty: Difficulty, seed: number, rounds: number | null = null): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => pictures.get(id),
  rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const roundsOf = (mode: string, difficulty: Difficulty, seed: number, rounds: number | null = null): JigsawRound[] =>
  jigsaw.plan(jigsaw.createConfig({ resources: [...pictures.values()], catalog: EMPTY_CATALOG, preset: { mode } }), context(difficulty, seed, rounds));

describe('rounds of the jigsaw', () => {
  it('have every piece once, mixed, and never fewer than in the round before', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        let before = 0;
        for (const round of roundsOf('pieces', level, seed)) {
          if (round.mode !== 'pieces') throw new Error('The wrong game');
          const count = countOf(round);
          expect([...round.order].sort((a, b) => a - b)).toEqual(Array.from({ length: count }, (_, i) => i));
          expect(count).toBeGreaterThanOrEqual(before);
          before = count;
        }
      }
    }
  });
  it('grow with the levels', () => {
    const sizes = LEVELS.map((level) => roundsOf('pieces', level, 1).map((round) => countOf(round)));
    expect(sizes).toEqual([[4, 4, 6, 6], [9, 12, 12], [15, 20]]);
  });
  it('show another picture every time, as long as there is one', () => {
    for (const seed of SEEDS) expect(new Set(roundsOf('pieces', 1, seed).map(({ pictureId }) => pictureId)).size).toBe(4);
  });
});

describe('the cut', () => {
  const numbers = (d: string) => d.match(/-?[\d.]+/g)!.map(Number);
  it('gives two neighbours the same line', () => {
    for (const seed of SEEDS) {
      const grid = GRIDS[seed % GRIDS.length];
      const cut = cutPicture(seed, grid);
      const [width, height] = [120, 100];
      const sides = (piece: number) => outline(cut, piece, width, height).slice(4, -1).split(/(?=[CL])/).map(numbers);
      for (let piece = 0; piece < countOf(grid); piece++) {
        const [, right, below] = sides(piece);
        if (piece % grid.cols < grid.cols - 1) {
          const left = sides(piece + 1)[3];
          // The same points from the other end, without the corners.
          for (let i = 0; i < left.length - 2; i += 2) {
            const j = right.length - 4 - i;
            expect(left[i]).toBeCloseTo(right[j] - width, 1);
            expect(left[i + 1]).toBeCloseTo(right[j + 1], 1);
          }
        }
        if (piece + grid.cols < countOf(grid)) {
          const top = sides(piece + grid.cols)[0];
          for (let i = 0; i < top.length - 2; i += 2) expect(top[i]).toBeCloseTo(below[below.length - 4 - i], 1);
        }
      }
    }
  });
  it('is straight around the picture, and no knob is longer than it says', () => {
    const cut = cutPicture(3, { cols: 4, rows: 3 });
    expect(outline(cut, 0, 100, 100).match(/L/g)).toHaveLength(2);
    expect(outline(cut, 5, 100, 100)).not.toContain('L');
    for (let piece = 0; piece < 12; piece++) {
      const all = numbers(outline(cut, piece, 100, 100));
      expect(Math.min(...all)).toBeGreaterThanOrEqual(-100 * KNOB);
      expect(Math.max(...all)).toBeLessThanOrEqual(100 + 100 * KNOB);
    }
  });
  it('makes no two pieces of the same shape, so that only one of them is right', () => {
    for (const grid of GRIDS) {
      for (const seed of SEEDS) {
        const cut = cutPicture(seed, grid);
        expect(new Set(Array.from({ length: countOf(grid) }, (_, piece) => sidesOf(cut, piece))).size, `${grid.cols} x ${grid.rows}, ${seed}`).toBe(countOf(grid));
      }
    }
  });
  it('knows corners and neighbours', () => {
    const grid = { cols: 4, rows: 3 };
    expect([0, 1, 5].map((piece) => straightSides(piece, grid))).toEqual([2, 1, 0]);
    expect(neighbours(5, grid).sort((a, b) => a - b)).toEqual([1, 4, 6, 9]);
  });
});

describe('the table', () => {
  const ROOMS = [[340, 380], [560, 250], [360, 520], [390, 640], [700, 330], [760, 560], [820, 1000], [1000, 520], [1100, 640], [1500, 900]].map(([width, height]) => ({ width, height }));
  it('has room for every piece on every screen, and nothing lies on anything else', () => {
    for (const room of ROOMS) {
      for (const isScene of [true, false]) {
        for (const wish of GRIDS) {
          for (const hasLid of [true, false]) {
            const { grid, served } = chooseGrid(room, wish, isScene, hasLid);
            const table = setTable(room, { grid, aspect: cellAspect(grid, isScene), spots: served + Number(hasLid) })!;
            const { cell, picture, rim, spots } = table;
            const where = JSON.stringify({ room, wish, grid, served, cell });
            expect(Math.min(cell.width, cell.height), where).toBeGreaterThanOrEqual(SMALLEST);
            expect(spots, where).toHaveLength(served + Number(hasLid));
            const frame = { x: picture.x - rim, y: picture.y - rim, width: cell.width * grid.cols + rim * 2, height: cell.height * grid.rows + rim * 2 };
            const boxes = [frame, ...spots.map((spot) => ({ ...spot, ...cell }))];
            boxes.forEach((a, i) => {
              expect(a.x >= -1 && a.y >= -1 && a.x + a.width <= room.width + 1 && a.y + a.height <= room.height + 1, `${where} ${i}`).toBe(true);
              for (const b of boxes.slice(i + 1)) {
                const isApart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
                expect(isApart, `${where} ${i}`).toBe(true);
              }
            });
          }
        }
      }
    }
  });
  it('gives a big screen all pieces that were wished for, at once', () => {
    for (const room of ROOMS.slice(5)) for (const wish of GRIDS.slice(0, 7)) {
      const { grid, served } = chooseGrid(room, wish, true, true);
      expect([countOf(grid), served], JSON.stringify(room)).toEqual([countOf(wish), countOf(wish)]);
    }
  });
  it('serves the waiting pieces one by one', () => {
    expect(serve([3, 1, 0, 2], 2, [])).toEqual({ table: [3, 1], waiting: [0, 2] });
    expect(serve([3, 1, 0, 2], 2, [1])).toEqual({ table: [3, 0], waiting: [2] });
    expect(serve([3, 1, 0, 2], 2, [1, 0, 3])).toEqual({ table: [null, 2], waiting: [] });
  });
  it('shows the solution with pieces that lie on the table, from what the child has done', () => {
    const grid = { cols: 5, rows: 4 };
    for (let seed = 1; seed <= 30; seed++) {
      const order = createRng(seed).shuffle(Array.from({ length: 20 }, (_, piece) => piece));
      const placed = order.slice(0, seed % 7);
      const way = wayToEnd(order, 7, placed, grid);
      expect([...placed, ...way].toSorted((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, piece) => piece));
      way.forEach((piece, i) => expect(serve(order, 7, [...placed, ...way.slice(0, i)]).table).toContain(piece));
    }
  });
  it('helps with one piece as often as somebody asks, and slides lost tiles home', () => {
    expect((['pieces', 'slide'] as const).map((mode) => jigsaw.help!(jigsaw.schema.parse({ mode })))).toEqual(['tips', 'answer']);
  });
  it('finds a grid for every number', () => {
    expect([1, 4, 5, 6, 11, 20, 99].map((n) => countOf(gridFor(n)))).toEqual([4, 4, 4, 6, 9, 20, 24]);
  });
});

describe('the sliding puzzle', () => {
  const play = (board: readonly number[], cols: number, way: readonly number[]) =>
    way.reduce<readonly number[]>((now, tile) => {
      expect(movable(now, cols)).toContain(tile);
      return move(now, cols, tile);
    }, board);
  it('can always be solved, by the way it brings along and by the one that is found', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        for (const round of roundsOf('slide', level, seed)) {
          if (round.mode !== 'slide') throw new Error('The wrong game');
          expect(isSolved(round.board)).toBe(false);
          expect(isSolved(play(round.board, round.cols, round.solution))).toBe(true);
          const found = search(round.board, round.cols);
          if (found) {
            expect(isSolved(play(round.board, round.cols, found))).toBe(true);
            expect(found.length).toBeLessThanOrEqual(round.solution.length);
          }
        }
      }
    }
  });
  it('leads home by hints from anywhere, and never in circles', () => {
    for (const [cols, rows] of [[3, 2], [3, 3], [4, 4]]) {
      for (const seed of SEEDS.slice(0, 6)) {
        const rng = createRng(seed);
        let { board, solution }: { board: readonly number[]; solution: readonly number[] } = mix(rng, cols, rows, 20);
        // Somebody plays without any plan.
        for (let i = 0; i < 40; i++) {
          const tile = rng.pick(movable(board, cols));
          board = move(board, cols, tile);
          solution = afterMove(solution, tile);
        }
        let steps = 0;
        while (!isSolved(board)) {
          const way = wayHome(board, cols, solution);
          expect(way.length).toBeLessThanOrEqual(solution.length);
          board = move(board, cols, way[0]);
          solution = afterMove(way, way[0]);
          expect(++steps).toBeLessThan(100);
        }
      }
    }
  }, 40_000);
  it('finds the shortest way', () => {
    expect(search([1, 2, 3, 4, 0, 5, 7, 8, 6], 3)).toEqual([5, 6]);
    expect(search(solvedBoard(3, 3), 3)).toEqual([]);
  });
  it('finds a short way also for somebody who is completely lost', () => {
    const rng = createRng(5);
    for (let lost = 0; lost < 5; lost++) {
      let { board, solution }: { board: readonly number[]; solution: readonly number[] } = mix(rng, 4, 4, 26);
      for (let i = 0; i < 400; i++) {
        const tile = rng.pick(movable(board, 4));
        board = move(board, 4, tile);
        solution = afterMove(solution, tile);
      }
      const way = wayHome(board, 4, solution);
      expect(isSolved(play(board, 4, way))).toBe(true);
      expect(way.length).toBeLessThan(solution.length);
      expect(way.length).toBeLessThan(200);
    }
  });
  it('pushes whole rows and columns, and nothing else', () => {
    const board = [1, 2, 3, 4, 5, 6, 7, 8, 0];
    expect(pushed(board, 3, 7)).toEqual([8, 7]);
    expect(pushed(board, 3, 3)).toEqual([6, 3]);
    expect(pushed(board, 3, 5)).toEqual([]);
    expect(pushed(board, 3, 0)).toEqual([]);
  });
});
