import { createRng } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { lineRules, startOf } from '../../line-up/board.ts';
import { arrangeTable } from './layout.ts';
import { backward, beginning, forward, now, reportsOf, resultFor, seedFor, verdict, type Track } from './match.ts';
import { gridPlaces, nextPlace } from './places.ts';
import { planMatches } from './rounds.ts';
import { other, type Rules, type Side } from './rules.ts';

const shape = { cols: 3, rows: 3, need: 3, falls: false };
const rules = lineRules(shape);
const played = (moves: number[], begins: Side = 0) => moves.reduce((track, move) => forward(rules, track, move), beginning(startOf(shape, begins)));

describe('the course of a match', () => {
  it('takes back the last move of the child with the answer of the friend', () => {
    expect(backward(rules, played([4, 0, 8, 1]), 0)!.moves).toEqual([4, 0]);
    // While the friend is still thinking, only the move of the child.
    expect(backward(rules, played([4, 0, 8]), 0)!.moves).toEqual([4, 0]);
    expect(backward(rules, played([]), 0)).toBeNull();
    // The friend has begun: its first move stays.
    expect(backward(rules, played([4], 1), 0)).toBeNull();
    expect(backward(rules, played([4, 0, 8], 1), 0)!.moves).toEqual([4]);
  });
  it('takes back one move after the other when two children play', () => {
    const track = backward(rules, played([4, 0, 8]), null)!;
    expect(track.moves).toEqual([4, 0]);
    expect(now(track).turn).toBe(0);
  });
  it('knows how it ends', () => {
    expect(verdict(rules, played([0, 3, 1, 4]))).toBeNull();
    expect(verdict(rules, played([0, 3, 1, 4, 2]))).toBe(0);
    expect(verdict(rules, played([0, 1, 2, 4, 3, 5, 7, 6, 8]))).toBe('draw');
    expect([resultFor(0, 0), resultFor(0, 1), resultFor('draw', 1), resultFor(null, 0)]).toEqual(['won', 'lost', 'draw', null]);
  });
  it('calls it a draw when a position comes for the third time, or when nobody can move', () => {
    const swing: Rules<{ at: number; turn: Side }, number> = {
      turn: ({ turn }) => turn, moves: ({ at }) => (at === 9 ? [] : [1 - at]), outcome: () => null, judge: () => 0,
      play: ({ turn }, at) => ({ at, turn: other(turn) }), key: ({ at, turn }) => `${at}${turn}`,
    };
    let track: Track<{ at: number; turn: Side }, number> = beginning({ at: 0, turn: 0 as Side });
    const ends = Array.from({ length: 4 }, () => verdict(swing, (track = forward(swing, track, 1 - now(track).at))));
    expect(ends).toEqual([null, null, null, 'draw']);
    expect(verdict(swing, beginning({ at: 9, turn: 0 }))).toBe('draw');
  });
  it('reports three questions', () => {
    const right = (...args: Parameters<typeof reportsOf>) => reportsOf(...args).map(({ correct }) => correct);
    expect(reportsOf('won', 'friend').map(({ question }) => question)).toEqual(['played', 'not-lost', 'won']);
    expect(right('won', 'friend')).toEqual([true, true, true]);
    expect(right('draw', 'friend')).toEqual([true, true, false]);
    expect(right('draw', 'friend', true)).toEqual([true, true, true]);
    expect(right('lost', 'friend', true)).toEqual([true, false, false]);
    expect(right('lost', 'beside')).toEqual([true, true, true]);
  });
  it('gives every move of every match a chance of its own', () => {
    const seen = new Set([1, 2, 3].flatMap((seed) => [0, 1, 2].flatMap((run) => Array.from({ length: 40 }, (_, ply) => seedFor(seed, run, ply)))));
    expect(seen.size).toBe(360);
  });
  it('lets the child begin on the first level, and both in turns later', () => {
    const begins = (level: 1 | 2 | 3) => planMatches(createRng(1), 4, level).map((round) => round.begins);
    expect(begins(1)).toEqual(['child', 'child', 'child', 'child']);
    expect(begins(2)).toEqual(['child', 'friend', 'child', 'friend']);
  });
});

describe('walking over a board', () => {
  const grid = gridPlaces(3, 3);
  it('goes to the neighbour, and stays at the edge', () => {
    expect(['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'Enter'].map((key) => nextPlace(grid, 4, key))).toEqual([1, 5, 7, 3, 4]);
    expect(nextPlace(grid, 2, 'ArrowRight')).toBe(2);
    expect(nextPlace(grid, 0, 'ArrowUp')).toBe(0);
  });
  it('reaches every place of a board that is no grid', () => {
    // Three squares inside each other, as in nine men’s morris.
    const mill = [0, 1, 2].flatMap((i) => [[i, i], [3, i], [6 - i, i], [i, 3], [6 - i, 3], [i, 6 - i], [3, 6 - i], [6 - i, 6 - i]].map(([x, y]) => ({ x: x!, y: y! })));
    const reached = new Set([0]);
    for (const from of reached) for (const key of ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']) reached.add(nextPlace(mill, from, key));
    expect(reached.size).toBe(24);
  });
});

describe('the table', () => {
  it('has room for a big board and for both players on every stage', () => {
    for (const [width, height] of [[340, 380], [344, 420], [560, 250], [620, 300], [770, 640], [1000, 620], [1500, 900], [700, 1100]]) {
      for (const aspect of [0.9, 1, 1.4, 2.4]) {
        const { mode, board, seat, gap } = arrangeTable({ width: width!, height: height! }, aspect);
        const [w, h] = mode === 'sides' ? [board.width + 2 * (seat + gap), board.height] : [board.width, board.height + 2 * (seat + gap)];
        expect(w, `${width}x${height}`).toBeLessThanOrEqual(width! + 0.01);
        expect(h, `${width}x${height}`).toBeLessThanOrEqual(height! + 0.01);
        expect(board.width / board.height).toBeCloseTo(aspect);
        // Nearly as big as it could be if it were alone.
        if (aspect === 1) expect(board.width).toBeGreaterThan(Math.min(width!, height!) * 0.72);
      }
    }
  });
});
