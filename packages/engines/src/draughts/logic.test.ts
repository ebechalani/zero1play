import { createRng, EMPTY_CATALOG, type Difficulty, type Rules as ActivityRules } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { bestMove } from '../kit/match/search.ts';
import type { Side } from '../kit/match/rules.ts';
import { colOf, countOf, darkCount, nameOf, rowOf, startCells, turned, type Size } from './board.ts';
import { strengthOf } from './friends.ts';
import { draughts, PUZZLE_COUNT, type DraughtsConfig, type GameRound, type PuzzleKind, type PuzzleRound } from './logic.ts';
import { PUZZLES } from './puzzles.ts';
import { beginningWith, draughtsRules, QUIET_LIMIT, type DraughtsMove, type DraughtsRules, type DraughtsState, type Variant } from './rules.ts';
import { clearingMoves, openingMoves } from './solve.ts';
import { finished, fitting, nextFrom, wayOver, wayTo } from './way.ts';

const SIMPLE: Variant = { size: 8, form: 'simple', mustTake: true };
const FLYING: Variant = { size: 8, form: 'flying', mustTake: true };
const simple = draughtsRules(SIMPLE);
const flying = draughtsRules(FLYING);

const at = (size: Size, name: string) => Array.from({ length: darkCount(size) }, (_, i) => i).find((i) => nameOf(size, i) === name)!;
/** A position such as `o:c3 i:d4,f6`. */
function put(size: Size, pieces: string, turn: Side = 0): DraughtsState {
  const cells = Array<string>(darkCount(size)).fill('.');
  for (const group of pieces.split(' ')) for (const name of group.slice(2).split(',')) cells[at(size, name)] = group[0]!;
  return beginningWith(cells.join(''), turn);
}
const say = (size: Size, { from, path, took }: DraughtsMove) => [from, ...path].map((one) => nameOf(size, one)).join(took.length > 0 ? 'x' : '-');
const movesIn = (rules: DraughtsRules, state: DraughtsState, size: Size = 8) => rules.moves(state).map((move) => say(size, move)).sort();
const playIt = (rules: DraughtsRules, state: DraughtsState, name: string, size: Size = 8) => rules.play(state, rules.moves(state).find((move) => say(size, move) === name)!);

/** Two ways that take the same pieces and end on the same square count once, as in the tables of other programs. */
function perft(rules: DraughtsRules, state: DraughtsState, depth: number): number {
  const moves = new Map(rules.moves(state).map((move) => [`${move.from} ${move.path.at(-1)} ${[...move.took].sort()}`, move]));
  return depth === 1 ? moves.size : [...moves.values()].reduce((sum, move) => sum + perft(rules, rules.play(state, move), depth - 1), 0);
}

describe('the rules', () => {
  it('allow as many positions after each move as everybody counts', () => {
    const start = beginningWith(startCells(8), 0);
    expect([1, 2, 3, 4, 5, 6, 7].map((depth) => perft(simple, start, depth))).toEqual([7, 49, 302, 1469, 7361, 36768, 179740]);
    expect([1, 2, 3, 4, 5, 6, 7].map((depth) => perft(flying, start, depth))).toEqual([7, 49, 302, 1469, 7473, 37628, 187302]);
    // It does not matter who begins.
    expect(perft(simple, beginningWith(startCells(8), 1), 6)).toBe(36768);
  });
  it('know the board', () => {
    expect([nameOf(8, 0), nameOf(8, 28), nameOf(8, 31), nameOf(6, 0), nameOf(6, 15)]).toEqual(['b8', 'a1', 'g1', 'b6', 'a1']);
    for (const size of [6, 8] as const) {
      const cells = startCells(size);
      expect(cells).toHaveLength(darkCount(size));
      expect([countOf(cells, 0), countOf(cells, 1)]).toEqual(size === 6 ? [6, 6] : [12, 12]);
      expect(turned(cells)).toBe(cells);
      for (let i = 0; i < darkCount(size); i++) expect((colOf(size, i) + size - 1 - rowOf(size, i)) % 2).toBe(0);
    }
  });
  it('men walk and take ahead only, kings one square in every direction', () => {
    expect(movesIn(simple, put(8, 'o:d4 i:a7'))).toEqual(['d4-c5', 'd4-e5']);
    expect(movesIn(simple, put(8, 'o:d4 i:c3,e3'))).toEqual(['d4-c5', 'd4-e5']);
    expect(movesIn(simple, put(8, 'O:d4 i:a7'))).toEqual(['d4-c3', 'd4-c5', 'd4-e3', 'd4-e5']);
    expect(movesIn(simple, put(8, 'O:d4 i:c3'))).toEqual(['d4xb2']);
    expect(movesIn(simple, put(8, 'o:a1 i:d4 I:e5', 1))).toEqual(['d4-c3', 'd4-e3', 'e5-d6', 'e5-f4', 'e5-f6']);
  });
  it('taking is a must, and goes on to its end', () => {
    // One could stop after one piece, but may not.
    expect(movesIn(simple, put(8, 'o:c3,a1 i:d4,f6'))).toEqual(['c3xe5xg7']);
    // Any way may be chosen, also the one that takes less.
    expect(movesIn(simple, put(8, 'o:c3 i:b4,d4,f6'))).toEqual(['c3xa5', 'c3xe5xg7']);
    expect(movesIn(draughtsRules({ ...SIMPLE, mustTake: false }), put(8, 'o:c3 i:d4,f6'))).toEqual(['c3-b4', 'c3xe5xg7']);
    const { cells, gone } = playIt(simple, put(8, 'o:c3 i:d4,f6'), 'c3xe5xg7');
    expect([countOf(cells, 1), gone, cells[at(8, 'g7')]]).toEqual([0, 'ii', 'o']);
  });
  it('a king may go in a circle and come back to where it began, but takes nobody twice', () => {
    const circle = put(8, 'O:c3 i:d4,d6,b6,b4');
    expect(movesIn(simple, circle)).toEqual(['c3xa5xc7xe5xc3', 'c3xe5xc7xa5xc3']);
    const after = playIt(simple, circle, 'c3xa5xc7xe5xc3');
    expect([countOf(after.cells, 1), after.cells[at(8, 'c3')], after.isCrowned]).toEqual([0, 'O', false]);
    // The man in the middle was jumped over once already.
    expect(simple.moves(put(8, 'O:c3 i:d4 o:a1')).map(({ took }) => took.length)).toEqual([1]);
  });
  it('a crown ends the move in the simple game', () => {
    // The new king could go on over e7, but has to wait.
    const state = put(8, 'o:b6 i:c7,e7');
    expect(movesIn(simple, state)).toEqual(['b6xd8']);
    const after = playIt(simple, state, 'b6xd8');
    expect([after.cells[at(8, 'd8')], after.isCrowned, after.turn]).toEqual(['O', true, 1]);
  });
  it('in the international game a man takes backwards, and passes the last row without a crown', () => {
    expect(movesIn(flying, put(8, 'o:d4 i:c3'))).toEqual(['d4xb2']);
    const state = put(8, 'o:b6 i:c7,e7');
    expect(movesIn(flying, state)).toEqual(['b6xd8xf6']);
    const after = playIt(flying, state, 'b6xd8xf6');
    expect([after.cells[at(8, 'f6')], after.isCrowned]).toEqual(['o', false]);
  });
  it('in the international game kings fly, and land wherever there is room', () => {
    expect(movesIn(flying, put(8, 'O:a1 i:h4'))).toEqual(['a1-b2', 'a1-c3', 'a1-d4', 'a1-e5', 'a1-f6', 'a1-g7', 'a1-h8']);
    expect(movesIn(flying, put(8, 'O:a1 i:d4'))).toEqual(['a1xe5', 'a1xf6', 'a1xg7', 'a1xh8']);
    // Two in a row behind each other cannot be taken.
    expect(movesIn(flying, put(8, 'O:a1 i:d4,e5')).some((name) => name.includes('x'))).toBe(false);
  });
  it('in the international game the most has to be taken, by whomever', () => {
    expect(movesIn(flying, put(8, 'o:c3 i:b4,d4,f6'))).toEqual(['c3xe5xg7']);
    expect(movesIn(flying, put(8, 'o:c3,f2 i:d4,f6,g3'))).toEqual(['c3xe5xg7']);
    // Two ways that take the same number are both fine.
    expect(movesIn(flying, put(8, 'o:c3 i:b4,d4'))).toEqual(['c3xa5', 'c3xe5']);
  });
  it('in the international game taken pieces stay in the way until the move is over', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rng = createRng(seed);
      const cells: string[] = Array.from({ length: 32 }, () => (rng.next() < 0.25 ? 'i' : '.'));
      cells[rng.int(0, 31)] = 'O';
      for (const { from, path, took } of flying.moves(beginningWith(cells.join(''), 0))) {
        expect(new Set(took).size).toBe(took.length);
        [from, ...path].slice(0, -1).forEach((one, i) => {
          if (took.length === 0) return;
          const [a, b] = [one, path[i]!];
          const [dx, dy] = [colOf(8, b) - colOf(8, a), rowOf(8, b) - rowOf(8, a)];
          expect(Math.abs(dx)).toBe(Math.abs(dy));
          // Between two landings stands exactly one piece: the one that is taken there, also after others were taken.
          const between = cells.flatMap((letter, i) => {
            const [x, y] = [(colOf(8, i) - colOf(8, a)) / Math.sign(dx), (rowOf(8, i) - rowOf(8, a)) / Math.sign(dy)];
            return letter === 'i' && x === y && x > 0 && x < Math.abs(dx) ? [i] : [];
          });
          expect(between).toEqual([took[i]]);
        });
      }
    }
  });
  it('whoever cannot move has lost, with or without pieces', () => {
    expect(simple.outcome(put(8, 'o:c3', 1))).toBe(0);
    // The man in the corner is stuck behind two others.
    const stuck = put(8, 'i:h4 o:g3,f2', 1);
    expect(simple.moves(stuck)).toEqual([]);
    expect(simple.outcome(stuck)).toBe(0);
    expect(simple.outcome(put(8, 'i:h4 o:g3', 1))).toBeNull();
  });
  it('forty quiet moves of kings are a draw, and a man or a taking starts the count again', () => {
    let state = put(8, 'O:a1 I:h8 o:a3 i:h6');
    const walk = ['a1-b2', 'h8-g7', 'b2-a1', 'g7-h8'];
    for (let i = 0; i < QUIET_LIMIT - 1; i++) state = playIt(simple, state, walk[i % 4]!);
    expect([state.quiet, simple.outcome(state)]).toEqual([QUIET_LIMIT - 1, null]);
    expect(simple.outcome(playIt(simple, state, 'g7-h8'))).toBe('draw');
    expect(playIt(simple, state, 'h6-g5').quiet).toBe(0);
  });
  it('see the same position again whatever happened before', () => {
    const state = put(8, 'O:a1 I:h8');
    expect(simple.key(state)).toBe(simple.key({ ...state, quiet: 7, gone: 'i', isCrowned: true }));
    expect(simple.key(state)).not.toBe(simple.key({ ...state, turn: 1 }));
  });
  it.each([
    ['simple', 8, true], ['simple', 6, true], ['simple', 6, false], ['flying', 8, true], ['flying', 6, true], ['flying', 8, false],
  ] as const)('hold in matches played at random: %s, %i, %s', (form, size, mustTake) => {
    const rules = draughtsRules({ form, size, mustTake });
    let ends = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const rng = createRng(seed);
      let state = beginningWith(startCells(size), seed % 2 === 0 ? 0 : 1);
      for (let ply = 0; ply < 400 && rules.outcome(state) === null; ply++) {
        const before = JSON.stringify(state);
        const moves = rules.moves(state);
        const move = rng.pick(moves);
        const next = rules.play(state, move);
        expect(JSON.stringify(state)).toBe(before);
        expect(countOf(next.cells, state.turn)).toBe(countOf(state.cells, state.turn));
        expect(countOf(next.cells, next.turn)).toBe(countOf(state.cells, next.turn) - move.took.length);
        if (mustTake && moves.some(({ took }) => took.length > 0)) expect(move.took.length).toBeGreaterThan(0);
        expect(rules.judge(next, 0) + rules.judge(next, 1)).toBeCloseTo(0);
        // Seen from the other side everything is the same.
        const mirror = beginningWith(turned(state.cells), state.turn === 0 ? 1 : 0);
        expect(rules.moves(mirror)).toHaveLength(moves.length);
        expect(rules.judge(mirror, 1)).toBeCloseTo(rules.judge(state, 0));
        // Men on their last row are kings.
        const last = size / 2;
        expect(next.cells.slice(0, last)).not.toContain('o');
        expect(next.cells.slice(-last)).not.toContain('i');
        state = next;
      }
      if (rules.outcome(state) !== null) ends++;
    }
    expect(ends).toBeGreaterThan(50);
  });
});

describe('the way of a piece', () => {
  const [a5, c7, e5, c3] = ['a5', 'c7', 'e5', 'c3'].map((name) => at(8, name)) as [number, number, number, number];
  const circle = simple.moves(put(8, 'O:c3 i:d4,d6,b6,b4'));
  it('is shown square by square', () => {
    expect(nextFrom(circle, c3, [])).toEqual(new Set([a5, e5]));
    expect(nextFrom(circle, c3, [a5])).toEqual(new Set([c7]));
    expect(finished(circle, c3, [a5, c7])).toBeUndefined();
    expect(finished(circle, c3, [a5, c7, e5, c3])?.took).toHaveLength(4);
  });
  it('can be cut short by a tap on its end when there is only one', () => {
    const line = simple.moves(put(8, 'o:c3 i:d4,f6'));
    expect(wayTo(line, c3, [], at(8, 'g7'))).toEqual([e5, at(8, 'g7')]);
    // There are two ways around to c7, and a tap does not say which.
    expect(wayTo(circle, c3, [], c7)).toBeNull();
    expect(wayTo(circle, c3, [], c7, [a5])).toEqual([a5, c7]);
  });
  it('takes the piece itself back home, unless it really went around', () => {
    expect(wayTo(circle, c3, [], c3)).toBeNull();
    expect(wayTo(circle, c3, [], c3, [a5, c7, e5])).toEqual([a5, c7, e5, c3]);
    expect(wayTo(circle, c3, [a5, c7, e5], c3)).toEqual([a5, c7, e5, c3]);
  });
  it('goes over a piece that is tapped', () => {
    expect(wayOver(circle, c3, [], at(8, 'd4'))).toEqual([e5]);
    expect(wayOver(circle, c3, [e5], at(8, 'd6'))).toEqual([e5, c7]);
    // A flying king can land on several squares.
    expect(wayOver(flying.moves(put(8, 'O:a1 i:d4')), at(8, 'a1'), [], at(8, 'd4'))).toBeNull();
  });
  it('leads to every move with taps alone, and with one quick pull', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = createRng(seed);
      const cells = Array.from({ length: 32 }, () => (rng.next() < 0.3 ? 'i' : rng.next() < 0.12 ? 'O' : '.')).join('');
      for (const rules of [simple, flying]) {
        const moves = rules.moves(beginningWith(cells, 0));
        for (const { from, path } of moves) {
          let steps: number[] = [];
          for (const to of path) {
            const way = wayTo(moves, from, steps, to);
            expect(way).toEqual([...steps, to]);
            steps = way!;
          }
          expect(finished(moves, from, steps)?.path).toEqual(path);
          expect(wayTo(moves, from, [], path.at(-1)!, path.slice(0, -1))?.at(-1)).toBe(path.at(-1));
        }
        // A finished way never goes on: nobody has to say that this was all.
        for (const { from, path } of moves) expect(fitting(moves, from, path).every((move) => move.path.length === path.length)).toBe(true);
      }
    }
  });
});

describe('the friend', () => {
  const round = (friend: GameRound['friend']) => ({ friend });
  it('takes what it can get, and sees two moves further at its best', () => {
    // Walking to b4 gives a man away for two.
    const state = put(8, 'o:c3,a1,g1 i:a5,e7,g7,h8');
    const { move } = bestMove(simple, state, strengthOf(round('strong'), 0, 1), createRng(1));
    expect(say(8, move)).not.toBe('c3-b4');
  });
  it('wins more often the better it is', () => {
    const duel = (one: GameRound['friend'], two: GameRound['friend'], matches: number) => {
      const rules = draughtsRules({ size: 6, form: 'simple', mustTake: true });
      let points = 0;
      for (let seed = 1; seed <= matches; seed++) {
        const side: Side = seed % 2 === 0 ? 0 : 1;
        const rng = createRng(seed);
        let state = beginningWith(startCells(6), 0);
        for (let ply = 0; ply < 120 && rules.outcome(state) === null; ply++) {
          const strength = { ...strengthOf(round(state.turn === side ? one : two), 0, 1) };
          state = rules.play(state, bestMove(rules, state, { ...strength, positions: Math.min(1200, strength.positions) }, rng).move);
        }
        const outcome = rules.outcome(state);
        points += outcome === side ? 1 : outcome === 0 || outcome === 1 ? 0 : 0.5;
      }
      return points / matches;
    };
    expect(duel('attentive', 'careless', 16)).toBeGreaterThan(0.6);
    expect(duel('strong', 'attentive', 16)).toBeGreaterThan(0.55);
  }, 60_000);
});

describe('the puzzles', () => {
  const kinds = Object.keys(PUZZLES) as PuzzleKind[];
  const each = (kind: PuzzleKind, check: (rules: DraughtsRules, state: DraughtsState, cells: string) => void) =>
    PUZZLES[kind].forEach((cells) => check(cells.length === 18 ? draughtsRules({ ...SIMPLE, size: 6 }) : simple, beginningWith(cells, 0), cells));
  it('are enough, all different, and as many as the rounds think', () => {
    expect(kinds.map((kind) => PUZZLES[kind].length)).toEqual(kinds.map((kind) => PUZZLE_COUNT[kind]));
    const all = kinds.flatMap((kind) => PUZZLES[kind]);
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBeGreaterThanOrEqual(24);
    for (const cells of all) expect(cells).toMatch(/^([.oOiI]{18}|[.oOiI]{32})$/);
  });
  it('hold only pieces where they could stand', () => {
    each('easy', (_, __, cells) => expect(countOf(cells, 1)).toBe(3));
    for (const kind of kinds) {
      each(kind, (_, __, cells) => {
        const row = cells.length === 18 ? 3 : 4;
        expect(cells.slice(0, row)).not.toContain('o');
        expect(cells.slice(-row)).not.toContain('i');
      });
    }
  });
  it.each(['easy', 'many'] as const)('have exactly one way to take everything: %s', (kind) => {
    each(kind, (rules, state, cells) => {
      const moves = clearingMoves(rules, state);
      expect(moves, cells).toHaveLength(1);
      expect(moves[0]!.took.length).toBeGreaterThanOrEqual(kind === 'easy' ? 3 : 4);
      // Between many pieces there is also something else to try.
      if (kind === 'many') expect(rules.moves(state).length).toBeGreaterThanOrEqual(4);
      expect(clearingMoves(rules, beginningWith(turned(cells), 1))).toHaveLength(1);
    });
  });
  it('have exactly one piece to give away, and then exactly one way, whatever is taken', () => {
    each('first', (rules, state, cells) => {
      expect(rules.moves(state).every(({ took }) => took.length === 0), cells).toBe(true);
      const first = openingMoves(rules, state);
      expect(first, cells).toHaveLength(1);
      const given = rules.play(state, first[0]!);
      for (const answer of rules.moves(given)) {
        expect(answer.took.length).toBeGreaterThan(0);
        const last = clearingMoves(rules, rules.play(given, answer));
        expect(last, cells).toHaveLength(1);
        expect(last[0]!.took.length).toBeGreaterThanOrEqual(3);
      }
    });
  });
});

describe('fair rounds', () => {
  const plan = (config: object, difficulty: Difficulty, seed = 1, rounds: number | null = null) =>
    draughts.plan(draughts.schema.parse(config) as DraughtsConfig, { rng: createRng(seed), lang: 'en', numerals: 'western', difficulty, resource: () => undefined, catalog: EMPTY_CATALOG, rules: { rounds, shuffle: true } as ActivityRules });
  it('begin on a small board without a must, and grow', () => {
    expect(plan({}, 1)).toMatchObject([{ mode: 'game', size: 6, mustTake: false, friend: 'careless', begins: 'child' }, { begins: 'child' }]);
    expect(plan({}, 2)).toMatchObject([{ size: 8, mustTake: true, friend: 'attentive', form: 'simple' }]);
    expect(plan({ rules: 'flying' }, 3)).toMatchObject([{ size: 8, mustTake: true, friend: 'strong', form: 'flying' }]);
  });
  it('bring every puzzle only once, the easier ones first', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const level of [1, 2, 3] as const) {
        const numbers = plan({ mode: 'puzzle' }, level, seed).map((round) => (round as PuzzleRound).puzzle);
        expect(numbers).toEqual([...new Set(numbers)].sort((a, b) => a - b));
        expect(numbers.length).toBe(level === 3 ? 5 : 6);
      }
    }
    expect(plan({ mode: 'puzzle' }, 1, 1, 20)).toHaveLength(20);
  });
});
