import { createRng, EMPTY_CATALOG, type Difficulty, type Rules as ActivityRules } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { bestMove } from '../kit/match/search.ts';
import { lastMarble } from './logic.ts';
import { isLost, marbleRules, sumOf, type Game, type Table } from './nim.ts';
import { strengthOf } from './strength.ts';
import { goneAfter, layBoard, wayOut } from './tracks.ts';

const LEVELS: Difficulty[] = [1, 2, 3];
const GAMES: Game[] = [2, 3, 4, 5, 8].flatMap((most) => (['loses', 'wins'] as const).map((last) => ({ most, last })));

/** Looks at every way to play on. */
function losesByTrying(rows: number[], game: Game, known: Map<string, boolean>): boolean {
  const key = [...rows].sort((a, b) => a - b).join();
  const before = known.get(key);
  if (before !== undefined) return before;
  const rules = marbleRules(game);
  const state: Table = { rows, turn: 0 };
  const lost = rules.outcome(state) !== null ? rules.outcome(state) === 1 : rules.moves(state).every((move) => !losesByTrying(rules.play(state, move).rows, game, known));
  known.set(key, lost);
  return lost;
}

describe('the rules', () => {
  it('know who will win, in one row and in three', () => {
    for (const game of GAMES) {
      const known = new Map<string, boolean>();
      for (let count = 0; count <= 24; count++) expect(isLost([count], game), `${count} marbles, ${game.most}, ${game.last}`).toBe(losesByTrying([count], game, known));
      for (let a = 0; a <= 5; a++) for (let b = a; b <= 6; b++) for (let c = b; c <= 7; c++) expect(isLost([a, b, c], game), `${a} ${b} ${c}, ${game.most}, ${game.last}`).toBe(losesByTrying([a, b, c], game, known));
    }
    // What the tip says to a child: with three at once, leave 1, 5, 9 or 13.
    expect([...Array(16).keys()].filter((count) => count > 0 && isLost([count], { most: 3, last: 'loses' }))).toEqual([1, 5, 9, 13]);
  });

  it('end every match, with a winner', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = createRng(seed);
      const game = rng.pick(GAMES);
      const rules = marbleRules(game);
      let state: Table = { rows: [rng.int(1, 9), rng.int(1, 9), rng.int(1, 9)], turn: (seed % 2) as 0 | 1 };
      while (rules.outcome(state) === null) {
        const move = rng.pick(rules.moves(state));
        expect(move.take).toBeLessThanOrEqual(game.most);
        const next = rules.play(state, move);
        expect(sumOf(next.rows)).toBe(sumOf(state.rows) - move.take);
        expect(next.turn).not.toBe(state.turn);
        if (sumOf(next.rows) === 0) expect(rules.outcome(next)).toBe(game.last === 'wins' ? state.turn : next.turn);
        state = next;
      }
    }
  });
});

describe('the friend', () => {
  it('that knows the trick never lets a won match go', () => {
    const long = [2, 3, 4, 5].flatMap((most) => Array.from({ length: 24 }, (_, i) => ({ rows: [i + 1], most })));
    // In three rows, somebody may take a whole one.
    const short = [[1, 2, 2], [2, 3, 3], [3, 4, 4], [3, 5, 7], [2, 6, 7], [7, 7, 7], [5, 7, 8], [7, 8, 8], [8, 8, 8]].map((rows) => ({ rows, most: 8 }));
    for (const { rows, most } of [...long, ...short]) {
      for (const last of ['loses', 'wins'] as const) {
        const rules = marbleRules({ most, last });
        const state: Table = { rows, turn: 0 };
        if (isLost(rows, { most, last })) continue;
        const { move } = bestMove(rules, state, strengthOf('strong'), createRng(7));
        expect(isLost(rules.play(state, move).rows, { most, last }), `${rows}, ${most}, ${last}`).toBe(true);
      }
    }
  });
});

describe('the rounds', () => {
  it('can be laid with every setting', () => {
    for (let level = 3; level <= 24; level++) {
      for (const last of ['loses', 'wins']) {
        for (const [mode, own] of [['row', { marbles: Math.max(6, level), most: 2 + (level % 4) }], ['heaps', { longest: Math.min(level, 8) }]] as const) {
          const config = lastMarble.createConfig({ catalog: EMPTY_CATALOG, resources: [], preset: { mode, last } });
          const levels = { ...config.levels, 2: { ...config.levels[2], ...own, rounds: 9 } };
          const rounds = lastMarble.plan({ ...config, levels }, { lang: 'en', numerals: 'western', difficulty: 2, rng: createRng(level), catalog: EMPTY_CATALOG, resource: () => undefined, rules: { rounds: null } as ActivityRules });
          expect(rounds).toHaveLength(9);
          for (const { rows } of rounds) expect(new Set(rows).size, `${mode} ${rows}`).toBeGreaterThanOrEqual(mode === 'row' ? 1 : level < 5 ? 2 : 3);
        }
      }
    }
  });

  it('can always be won, whoever begins', () => {
    for (const mode of ['row', 'heaps']) {
      for (const last of ['loses', 'wins'] as const) {
        const config = lastMarble.createConfig({ catalog: EMPTY_CATALOG, resources: [], preset: { mode, last } });
        for (const difficulty of LEVELS) {
          for (let seed = 1; seed <= 40; seed++) {
            const rounds = lastMarble.plan(config, { lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined, rules: { rounds: null } as ActivityRules });
            for (const { rows, begins, most } of rounds) {
              expect(isLost(rows, { most, last })).toBe(begins === 'friend');
              expect(rows).toHaveLength(mode === 'row' ? 1 : 3);
              if (mode === 'row') expect(rows[0]).toBeGreaterThan(most + 1);
              else expect(Math.max(...rows)).toBeLessThanOrEqual(most);
            }
          }
        }
      }
    }
  });
});

describe('the board', () => {
  it('has a place for every marble, and none lies on another', () => {
    for (const rows of [...Array.from({ length: 24 }, (_, i) => [i + 1]), [1, 2, 3], [7, 5, 3], [8, 8, 8]]) {
      const { width, height, tracks } = layBoard(rows);
      const spots = tracks.flatMap((track) => track.spots);
      rows.forEach((count, row) => expect(tracks[row]!.spots.length).toBeGreaterThanOrEqual(count));
      for (const { x, y } of spots) {
        expect(Math.min(x, y, width - x, height - y)).toBeGreaterThanOrEqual(0.5);
        expect(spots.filter((other) => Math.hypot(other.x - x, other.y - y) < 0.99)).toHaveLength(1);
      }
      // A marble never jumps on its way out.
      for (const track of tracks) wayOut(track, 0).slice(1).forEach(({ x, y }, i, way) => expect(Math.abs(x - track.spots[i]!.x) + Math.abs(y - track.spots[i]!.y)).toBeLessThan(i === way.length - 1 ? 1.75 : 1.25));
      expect(goneAfter(tracks[0]!, 0, 3)).toBeLessThan(1300);
    }
  });
  it('is big enough for fingers on the smallest phone, also with eight in a row', () => {
    for (let longest = 3; longest <= 8; longest++) expect(340 / layBoard([longest, 2, 1]).width).toBeGreaterThanOrEqual(40);
  });
});
