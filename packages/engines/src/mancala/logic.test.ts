import { createRng, EMPTY_CATALOG, type Difficulty, type Rng, type Rules as ActivityRules } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { arrangeTable } from '../kit/match/layout.ts';
import { bestMove, growing } from '../kit/match/search.ts';
import type { Side } from '../kit/match/rules.ts';
import { advise, answerOf, dream, STRENGTHS } from './friends.ts';
import { chooseLayout, inPit, inTray, SEED } from './geometry.ts';
import { mancala } from './logic.ts';
import { enough, pathFrom, seedRules, sideOf, sow, startOf, sum, type Board, type Game } from './rules.ts';
import { framesOf, pilesOf } from './sowing.ts';

const SIX: Game = { cols: 6, chain: true };
const SMALL: Game = { cols: 3, chain: false };
const GAMES: [Game, number][] = [[SMALL, 3], [{ cols: 4, chain: false }, 3], [SIX, 3], [SIX, 4], [{ cols: 3, chain: true }, 2], [{ cols: 5, chain: true }, 4]];
const all = ({ pits, stores }: Board) => sum(pits) + sum(stores);
/** `below` is the row of side 0 from left to right; `above` the row of side 1 as it is seen from there, also from left to right. */
const board = (above: number[], below: number[], turn: Side = 0, stores: [number, number] = [0, 0]): Board => ({ pits: [...below, ...[...above].reverse()], stores, turn, quiet: 0 });
const above = ({ pits }: Board) => pits.slice(pits.length / 2).reverse();
const below = ({ pits }: Board) => pits.slice(0, pits.length / 2);

describe('sowing', () => {
  it('goes counter-clockwise, one seed for each pit', () => {
    const { path, after } = sow(startOf(SIX, 4, 0), 3, SIX);
    expect(path).toEqual([4, 5, 6, 7]);
    expect(after.pits).toEqual([4, 4, 4, 0, 5, 5, 5, 5, 4, 4, 4, 4]);
    expect(after.turn).toBe(1);
    // From the last pit of the other side it goes on in the first one of this side.
    expect(sow(startOf(SIX, 4, 1), 10, SIX).path).toEqual([11, 0, 1, 2]);
  });
  it('leaves out the pit it came from when there are twelve seeds or more', () => {
    const pits = Array<number>(12).fill(1);
    pits[2] = 11;
    expect(pathFrom(pits, 2)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1]);
    pits[2] = 12;
    expect(pathFrom(pits, 2).at(-1)).toBe(3);
    pits[2] = 25;
    const path = pathFrom(pits, 2);
    expect(path).not.toContain(2);
    expect(path.at(-1)).toBe(5);
    expect(sow(board([1, 1, 1, 1, 1, 1], [0, 0, 12, 0, 0, 0]), 2, SIX).after.pits[2]).toBe(0);
  });
});

describe('the harvest', () => {
  it('takes a last pit with two or three on the other side', () => {
    for (const [there, harvest] of [[1, 2], [2, 3], [0, 0], [3, 0], [4, 0]] as const) {
      const { after, taken } = sow(board([4, 4, 4, 4, there, 4], [0, 0, 0, 0, 3, 1]), 4, SIX);
      // 5, then two pits over there, the second one from the right is the last.
      expect(after.stores).toEqual([harvest, 0]);
      expect(taken).toEqual(harvest ? [7] : []);
    }
  });
  it('goes on to the pits before it, as long as they hold two or three', () => {
    const start = board([5, 5, 1, 2, 5, 1], [0, 0, 0, 0, 0, 4]);
    const { taken, after } = sow(start, 5, SIX);
    // Over there from the right: 2, 6, 3, 2. The six stops it.
    expect(taken).toEqual([9, 8]);
    expect(after.stores).toEqual([5, 0]);
    expect(above(after)).toEqual([5, 5, 0, 0, 6, 2]);
    expect(sow(start, 5, { ...SIX, chain: false }).after.stores).toEqual([2, 0]);
  });
  it('never takes from the own side', () => {
    expect(sow(board([4, 4, 4, 4, 4, 4], [1, 1, 1, 0, 0, 0]), 0, SIX).after.stores).toEqual([0, 0]);
    // It comes over from the other side: the chain ends at the border.
    const { taken, after } = sow(board([4, 4, 4, 4, 4, 1], [0, 0, 0, 0, 2, 1]), 4, SIX);
    expect(taken).toEqual([6]);
    expect(below(after)).toEqual([0, 0, 0, 0, 0, 2]);
  });
  it('takes nothing when it would take everything (grand slam)', () => {
    const { isSpared, taken, after } = sow(board([0, 0, 0, 0, 1, 2], [1, 0, 0, 0, 0, 2]), 5, SIX);
    expect(isSpared).toBe(true);
    expect(taken).toEqual([]);
    expect(above(after)).toEqual([0, 0, 0, 0, 2, 3]);
    // One more seed over there, and it is a harvest.
    expect(sow(board([1, 0, 0, 0, 1, 2], [1, 0, 0, 0, 0, 2]), 5, SIX).after.stores).toEqual([5, 0]);
  });
});

describe('both sides can always play', () => {
  it('because whoever can must bring seeds to an empty side', () => {
    const start = board([0, 0, 0, 0, 0, 0], [1, 0, 0, 3, 1, 1]);
    expect(seedRules(SIX).moves(start).sort()).toEqual([3, 5]);
    expect(() => sow(start, 0, SIX)).toThrow();
    expect(() => sow(start, 1, SIX)).toThrow();
    expect(() => sow(start, 8, SIX)).toThrow();
    // The same from the other side of the board.
    expect(seedRules(SIX).moves({ pits: [0, 0, 0, 0, 0, 0, 1, 0, 0, 3, 1, 1], stores: [0, 0], turn: 1, quiet: 0 }).sort()).toEqual([11, 9]);
  });
  it('and when nobody can, the seeds go to their side', () => {
    // Zero sows its last seed over to One, who has only one seed, too far away to bring it back.
    const { isGathered, after } = sow(board([0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 1], 0, [10, 10]), 5, SIX);
    expect(isGathered).toBe(true);
    expect(after.stores).toEqual([10, 12]);
    expect(sum(after.pits)).toBe(0);
    expect(seedRules(SIX).outcome(after)).toBe(1);
  });
});

/** Plays to the end and looks at every position on the way. */
function playOut(game: Game, seeds: number, first: Side, choose: (state: Board, side: Side) => number, look: (before: Board, pit: number) => void = () => {}) {
  const rules = seedRules(game);
  let state = startOf(game, seeds, first);
  let count = 0;
  while (rules.outcome(state) === null) {
    const pit = choose(state, state.turn);
    look(state, pit);
    state = rules.play(state, pit);
    if (++count > 400) throw new Error('It never ends');
  }
  return { state, count, outcome: rules.outcome(state) };
}

describe('hundreds of matches played at random', () => {
  it('lose no seed, keep every rule and come to an end', () => {
    for (const [game, seeds] of GAMES) {
      const { cols } = game;
      const total = 2 * cols * seeds;
      const rules = seedRules(game);
      for (let seed = 1; seed <= 150; seed++) {
        const rng = createRng(seed);
        const { state, outcome } = playOut(game, seeds, (seed % 2) as Side, (now) => rng.pick(rules.moves(now)), (before, pit) => {
          const copy = structuredClone(before);
          const { after, taken, path, isGathered } = sow(before, pit, game);
          expect(before).toEqual(copy);
          expect(all(after)).toBe(total);
          expect(after.turn).not.toBe(before.turn);
          expect(sideOf(pit, cols)).toBe(before.turn);
          expect(path).toHaveLength(before.pits[pit]!);
          expect(taken.every((place) => sideOf(place, cols) !== before.turn)).toBe(true);
          expect(taken.length <= 1 || game.chain).toBe(true);
          // Whoever moves next has something to sow, or everything is counted.
          if (!isGathered) expect(rules.moves(after).length > 0 || rules.outcome(after) !== null).toBe(true);
          else expect(sum(after.pits)).toBe(0);
          expect(rules.judge(after, 0) + rules.judge(after, 1)).toBeCloseTo(0);
        });
        const [ring, bar] = state.stores;
        expect(outcome).toBe(ring > bar ? 0 : bar > ring ? 1 : 'draw');
        if (outcome !== 'draw') expect(state.stores[outcome as Side]).toBeGreaterThanOrEqual(enough(state));
        expect(rules.moves(state)).toEqual([]);
      }
    }
  });
  it('look as they are: every picture of a move holds every seed once', () => {
    for (const [game, seeds] of GAMES) {
      const rng = createRng(9);
      let piles = pilesOf(startOf(game, seeds, 0));
      const { state } = playOut(game, seeds, 0, (now) => rng.pick(seedRules(game).moves(now)), (before, pit) => {
        const frames = framesOf(piles, before, pit, game, false);
        for (const frame of frames) expect([...frame.piles.flat(), ...frame.hand].sort((a, b) => a - b)).toEqual(Array.from({ length: all(before) }, (_, i) => i));
        piles = frames.at(-1)!.piles;
        const { pits, stores } = sow(before, pit, game).after;
        expect(piles.map((pile) => pile.length)).toEqual([...pits, ...stores]);
      });
      expect(sum(state.stores)).toBe(piles.slice(-2).flat().length);
    }
  });
});

describe('the friends', () => {
  const player = (friend: 'careless' | 'attentive' | 'strong', game: Game, rng: Rng) => (state: Board) => (friend === 'careless' ? dream(state, rng, game) : bestMove(seedRules(game), state, STRENGTHS[friend], rng).move);
  it('get better from level to level', () => {
    for (const [weak, better] of [['careless', 'attentive'], ['attentive', 'strong']] as const) {
      let points = 0;
      for (let i = 0; i < 12; i++) {
        const rng = createRng(i + 1);
        const side = (i % 2) as Side;
        const [one, two] = [player(better, SIX, rng), player(weak, SIX, rng)];
        const { outcome } = playOut(SIX, 3, (i % 4 < 2 ? 0 : 1) as Side, (state, turn) => (turn === side ? one(state) : two(state)));
        points += outcome === side ? 1 : outcome === 'draw' ? 0.5 : 0;
      }
      expect(points).toBeGreaterThan(8);
    }
  });
  it('let a child win on the first level who looks for a harvest', () => {
    let won = 0;
    for (let i = 0; i < 60; i++) {
      const rng = createRng(i + 1);
      const game = { cols: i % 2 ? 3 : 4, chain: false };
      const { outcome } = playOut(game, 3, 0, (state, side) => {
        const moves = seedRules(game).moves(state);
        if (side === 1) return dream(state, rng, game);
        return sow(state, moves[0]!, game).taken.length > 0 ? moves[0]! : rng.pick(moves);
      });
      if (outcome === 0) won++;
    }
    expect(won).toBeGreaterThan(40);
  });
  it('become kinder after every lost match, until everybody wins', () => {
    const wins = (friend: 'careless' | 'attentive' | 'strong', game: Game, losses: number) => {
      let won = 0;
      for (let i = 0; i < 24; i++) {
        const rng = createRng(i + 1);
        // This child sows anywhere, and sees half of the harvests.
        const { outcome } = playOut(game, 3, 0, (state, side) => {
          const moves = seedRules(game).moves(state);
          if (side === 1) return answerOf(friend, STRENGTHS[friend], state, rng, game, losses);
          return rng.next() < 0.5 && sow(state, moves[0]!, game).taken.length > 0 ? moves[0]! : rng.pick(moves);
        });
        if (outcome === 0) won++;
      }
      return won;
    };
    expect(wins('careless', { cols: 4, chain: false }, 0)).toBeGreaterThan(14);
    expect(wins('careless', { cols: 4, chain: false }, 1)).toBeGreaterThan(20);
    for (const friend of ['attentive', 'strong'] as const) {
      expect(wins(friend, SIX, 1)).toBeGreaterThan(wins(friend, SIX, 0));
      expect(wins(friend, SIX, 3)).toBeGreaterThan(20);
    }
  });
  it('know a harvest when they give a tip', () => {
    // Two pits with two seeds each, and that is more than half of all.
    expect(advise(board([2, 0, 0, 0, 1, 1], [0, 1, 0, 0, 3, 1], 0, [17, 10]), SIX)).toBe(4);
    expect(growing(STRENGTHS.strong, 1, 2).overlooks).toBeLessThan(STRENGTHS.strong.overlooks);
  });
});

describe('the board', () => {
  const STAGES = [[340, 380], [560, 250], [350, 560], [820, 300], [980, 560], [1500, 900]] as const;
  it('has pits that are big enough on every stage, and all seeds lie inside', () => {
    for (const [width, height] of STAGES) {
      for (const cols of [3, 4, 6]) {
        for (const numbers of [true, false]) {
          const layout = chooseLayout({ cols, numbers, isLeft: numbers }, { width, height });
          const unit = arrangeTable({ width, height }, layout.width / layout.height).board.width / layout.width;
          expect(unit).toBeGreaterThanOrEqual(cols === 6 ? 48 : 52);
          for (let place = 0; place < 2 * cols; place++) {
            for (const count of [1, 2, 3, 5, 7, 13, 25]) {
              for (let i = 0; i < count; i++) {
                const { x, y } = inPit(layout, place, i, count, i);
                expect(Math.hypot((x - layout.pits[place]!.x) / 0.445, (y - layout.pits[place]!.y) / layout.ry)).toBeLessThan(0.85);
              }
            }
          }
          for (const tray of layout.trays) {
            for (let i = 0; i < 48; i++) {
              const { x, y } = inTray(tray, i, 4 * cols + 1, i);
              expect(x - SEED / 2).toBeGreaterThan(tray.x - 0.08);
              expect(x + SEED / 2).toBeLessThan(tray.x + tray.width + 0.08);
              expect(y - SEED / 2).toBeGreaterThan(tray.y - 0.08);
              expect(y + SEED / 2).toBeLessThan(tray.y + tray.height + 0.08);
            }
          }
        }
      }
    }
  });
});

describe('the rounds', () => {
  const plan = (preset: object, difficulty: Difficulty, rules: Partial<ActivityRules> = {}) =>
    mancala.plan(mancala.schema.parse(preset), { lang: 'en', numerals: 'western', difficulty, rng: createRng(5), catalog: EMPTY_CATALOG, resource: () => undefined, rules: { rounds: null, ...rules } as ActivityRules });
  it('begin small, and then the board grows', () => {
    expect(plan({}, 1).map(({ cols, seeds, chain }) => [cols, seeds, chain])).toEqual([[3, 3, false], [4, 3, false]]);
    expect(plan({}, 2, { rounds: 2 }).map(({ cols, seeds, chain, begins }) => [cols, seeds, chain, begins])).toEqual([[6, 3, true, 'child'], [6, 3, true, 'friend']]);
    expect(plan({}, 3).every(({ cols, seeds, friend, numbers, look }) => cols === 6 && seeds === 4 && friend === 'strong' && !numbers && look === 'nothing')).toBe(true);
    expect(plan({}, 1, { rounds: 5 })).toHaveLength(5);
    // On the whole board a match is long enough.
    expect([plan({}, 2).length, plan({}, 3).length]).toEqual([1, 1]);
  });
});
