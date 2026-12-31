import { createRng, EMPTY_CATALOG, type Difficulty, type Rules as ActivityRules } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { bestMove } from '../kit/match/search.ts';
import { aimedAt } from './aim.ts';
import { dangerOf, pawnsStart, strengthOf } from './friends.ts';
import { chess, PUZZLE_COUNT, type ChessConfig, type ChessRound, type GameRound, type MeetRound, type PuzzleKind } from './logic.ts';
import { answerTo, isMate, keysIn, matesIn } from './mate.ts';
import { beginningOf, guardedIn, guardsLeft, isDone, makeField, movesFrom, stepTo, wayFrom, type Spot } from './meet.ts';
import { placeName, placeOf, readPosition, START } from './notation.ts';
import { PUZZLES } from './puzzles.ts';
import { CHESS, chessRules, drawReason, isTooFew, type ChessMove, type ChessRules, type ChessState } from './rules.ts';

const rules = chessRules(CHESS);
/** So many different lines of so many moves there are from here. Known for many positions, so every mistake in the rules shows. */
function perft(state: ChessState, depth: number): number {
  const moves = rules.moves(state);
  return depth === 1 ? moves.length : moves.reduce((sum, move) => sum + perft(rules.play(state, move), depth - 1), 0);
}
const nameOf = ({ from, to, becomes }: ChessMove) => `${placeName(from, 8, 8)}${placeName(to, 8, 8)}${becomes ? becomes[0] : ''}`;
const find = (state: ChessState, name: string) => rules.moves(state).find((move) => nameOf(move) === name);
const walk = (state: ChessState, ...names: string[]) => names.reduce((now, name) => rules.play(now, find(now, name)!), state);

describe('the rules', () => {
  it.each([
    ['the start', START, [20, 400, 8902, 197281]],
    ['everything at once', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
    ['taking in passing that uncovers a king', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
    ['promotions and castling', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
    ['a pawn that promotes with a capture', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
    ['the middle of a game', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890]],
  ])('allow exactly the right moves: %s', (_, position, counts) => {
    expect(counts.map((__, i) => perft(readPosition(position), i + 1))).toEqual(counts);
  });
  it('move the rook along when a king castles, and never through a guarded place', () => {
    const state = readPosition('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    expect(walk(state, 'e1g1').cells.slice(56)).toBe('R....RK.');
    expect(walk(state, 'e1c1').cells.slice(56)).toBe('..KR...R');
    expect(walk(state, 'e1c1').castle).toBe('kq');
    expect(walk(state, 'h1h8').castle).toBe('Qq');
    const guarded = readPosition('4k3/8/8/8/8/5r2/8/R3K2R w KQ - 0 1');
    expect([find(guarded, 'e1g1'), find(guarded, 'e1c1')].map(Boolean)).toEqual([false, true]);
    expect(find(readPosition('4k3/8/8/8/8/4r3/8/R3K2R w KQ - 0 1'), 'e1c1')).toBeUndefined();
    // Only the rook passes b1.
    expect(find(readPosition('1r2k3/8/8/8/8/8/8/R3K3 w Q - 0 1'), 'e1c1')).toBeDefined();
  });
  it('take a pawn in passing, only at once', () => {
    const state = walk(readPosition(START), 'e2e4', 'a7a6', 'e4e5', 'd7d5');
    const taken = walk(state, 'e5d6');
    expect(taken.cells[placeOf('d5')]).toBe('.');
    expect(taken.taken).toBe('p');
    expect(find(walk(state, 'a2a3', 'a6a5'), 'e5d6')).toBeUndefined();
  });
  it('offer four pieces to a pawn on the last row', () => {
    const state = readPosition('8/P6k/8/8/8/8/8/K7 w - - 0 1');
    expect(rules.moves(state).filter(({ from }) => from === placeOf('a7')).map(nameOf)).toEqual(['a7a8q', 'a7a8r', 'a7a8b', 'a7a8k']);
    expect(walk(state, 'a7a8k').cells[0]).toBe('N');
  });
  it('know mate, stalemate, the fiftieth move and too few pieces', () => {
    const fool = walk(readPosition(START), 'f2f3', 'e7e5', 'g2g4', 'd8h4');
    expect([rules.outcome(fool), rules.inCheck(fool)]).toEqual([1, placeOf('e1')]);
    const stuck = readPosition('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect([rules.outcome(stuck), drawReason(rules, stuck)]).toEqual(['draw', 'stuck']);
    expect(rules.outcome(readPosition('7k/8/8/8/8/8/R7/K7 w - - 99 80'))).toBeNull();
    const long = readPosition('7k/8/8/8/8/8/R7/K7 w - - 100 80');
    expect([rules.outcome(long), drawReason(rules, long)]).toEqual(['draw', 'long']);
    // Mate with the very last move is still mate.
    expect(rules.outcome(readPosition('R5k1/5ppp/8/8/8/8/8/K7 b - - 100 80'))).toBe(0);
    const few = ['4k3/8/8/8/8/8/8/4K3', '4k3/8/8/8/8/8/8/4KN2', '4k3/8/8/8/8/8/8/4KB2', '2b1k3/8/8/8/8/8/8/4KB2'];
    const enough = ['4kb2/8/8/8/8/8/8/4KB2', '4k3/8/8/8/8/8/8/3NKN2', '4k3/8/8/8/8/8/P7/4K3', '4kn2/8/8/8/8/8/8/4KB2', '4k3/8/8/8/8/8/8/4K2R'];
    expect(few.map((cells) => isTooFew(readPosition(cells).cells))).toEqual([true, true, true, true]);
    expect(enough.map((cells) => isTooFew(readPosition(cells).cells))).toEqual([false, false, false, false, false]);
  });
  it('tell positions apart that only look the same', () => {
    const [castling, moved] = [readPosition('4k3/8/8/8/8/8/8/4K2R w K - 0 1'), readPosition('4k3/8/8/8/8/8/8/4K2R w - - 4 9')];
    expect(rules.key!(castling)).not.toBe(rules.key!(moved));
    expect(rules.key!(moved)).toBe(rules.key!({ ...moved, quiet: 9, taken: 'pp' }));
    // A pawn beside the one that jumped counts only when it may really take it.
    const free = walk(readPosition('4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1'), 'd7d5');
    const pinned = walk(readPosition('4r1k1/3p4/8/4P3/8/8/8/4K3 b - - 0 1'), 'd7d5');
    expect(rules.key!(free)).not.toBe(rules.key!({ ...free, jumped: -1 }));
    expect(rules.key!(pinned)).toBe(rules.key!({ ...pinned, jumped: -1 }));
  });
  it('hold in matches played at random', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = createRng(seed);
      let state = readPosition(START);
      for (let ply = 0; ply < 400 && rules.outcome(state) === null; ply++) {
        const before = JSON.stringify(state);
        const next = rules.play(state, rng.pick(rules.moves(state)));
        expect(JSON.stringify(state)).toBe(before);
        const pieces = (cells: string) => cells.replaceAll('.', '').length;
        expect(pieces(next.cells) + next.taken.length).toBe(32);
        expect([...next.cells].filter((letter) => letter.toUpperCase() === 'K')).toHaveLength(2);
        expect(rules.inCheck({ ...next, turn: state.turn })).toBe(-1);
        expect(rules.judge(next, 0) + rules.judge(next, 1)).toBeCloseTo(0);
        state = next;
      }
    }
  });
});

describe('the battle of the pawns', () => {
  const play = (game: ChessRules, start: ChessState, choose: (state: ChessState) => ChessMove) => {
    let state = start;
    let ply = 0;
    for (; game.outcome(state) === null && ply < 200; ply++) state = game.play(state, choose(state));
    return { state, ply };
  };
  it('is won by the first pawn on the other side', () => {
    for (const { size, kings } of [{ size: 5, kings: false }, { size: 6, kings: true }, { size: 8, kings: true }, { size: 8, kings: false }]) {
      const game = chessRules({ cols: size, rows: size, goal: 'cross', jumps: size === 8 });
      const start = pawnsStart({ size, kings });
      expect(start.cells).toHaveLength(size * size);
      let wins = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const rng = createRng(seed);
        const { state } = play(game, start, (now) => rng.pick(game.moves(now)));
        const outcome = game.outcome(state);
        const [top, bottom] = [state.cells.slice(0, size).includes('P'), state.cells.slice(-size).includes('p')];
        if (top || bottom) expect(outcome).toBe(top ? 0 : 1);
        if (outcome === 0 || outcome === 1) wins++;
      }
      expect(wins).toBeGreaterThan(20);
    }
  });
});

describe('the friend', () => {
  const round = (friend: GameRound['friend']): GameRound => ({ mode: 'game', seed: 1, begins: 'child', friend, warns: false });
  it('sees a mate in one move at its best, on both sides', () => {
    for (const [position, key] of PUZZLES.easy.slice(0, 6)) {
      const { move } = bestMove(rules, readPosition(position), strengthOf(round('strong'), 0, 1), createRng(3));
      expect(nameOf(move)).toBe(key);
    }
  });
  it('says so before a queen is given away, and only then', () => {
    // The queen would stand beside a bishop.
    const state = readPosition('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1');
    expect(dangerOf(rules, state, find(state, 'd1g4')!)).toBeNull();
    const open = readPosition('rnbqkbnr/ppp2ppp/3p4/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1');
    expect(dangerOf(rules, open, find(open, 'd1g4')!)).toMatchObject({ by: 'bishop', victim: 'queen', at: placeOf('g4'), from: placeOf('c8') });
    // One queen for the other is fair, and what cannot be saved needs no warning.
    const fair = readPosition('3qk3/8/8/8/8/8/3P4/3QK3 w - - 0 1');
    expect(rules.moves(fair).every((move) => move.from !== placeOf('e1') || dangerOf(rules, fair, move) === null)).toBe(true);
    // Leaving it where it is in danger counts as well.
    const left = readPosition('4k3/8/8/3b4/8/8/6Q1/4K3 w - - 0 1');
    expect(dangerOf(rules, left, find(left, 'e1e2')!)?.victim).toBe('queen');
    expect(dangerOf(rules, left, find(left, 'g2d5')!)).toBeNull();
  });
});

describe('the puzzles', () => {
  const kinds = Object.keys(PUZZLES) as PuzzleKind[];
  it('are enough, all different, and as many as the rounds think', () => {
    expect(kinds.map((kind) => PUZZLES[kind].length)).toEqual(kinds.map((kind) => PUZZLE_COUNT[kind]));
    const all = kinds.flatMap((kind) => PUZZLES[kind].map(([position]) => position));
    expect(all.length).toBeGreaterThanOrEqual(45);
    expect(new Set(all).size).toBe(all.length);
  });
  it.each(['easy', 'hard'] as const)('have exactly one mate in one move: %s', (kind) => {
    for (const [position, key] of PUZZLES[kind]) {
      const state = readPosition(position);
      expect(rules.inCheck(state), position).toBe(-1);
      expect(rules.inCheck({ ...state, turn: 1 }), position).toBe(-1);
      expect(matesIn(rules, state).map(nameOf), position).toEqual([key]);
    }
  });
  it('have exactly one way to mate in two moves, whatever the king does', () => {
    for (const [position, key] of PUZZLES.two) {
      const state = readPosition(position);
      expect(rules.inCheck({ ...state, turn: 1 }), position).toBe(-1);
      expect(matesIn(rules, state), position).toEqual([]);
      expect(keysIn(rules, state).map(nameOf), position).toEqual([key]);
      const after = walk(state, key);
      const answered = rules.play(after, answerTo(rules, after, 1)!);
      expect(matesIn(rules, answered).length, position).toBeGreaterThan(0);
      expect(isMate(rules, rules.play(answered, matesIn(rules, answered)[0]!))).toBe(true);
    }
  });
  it('show the way out after a first move that does not work', () => {
    for (const [position, key] of PUZZLES.two) {
      const state = readPosition(position);
      for (const move of rules.moves(state)) {
        if (nameOf(move) === key) continue;
        const after = rules.play(state, move);
        if (rules.moves(after).length === 0) continue;
        expect(matesIn(rules, rules.play(after, answerTo(rules, after, 1)!)), `${position} ${nameOf(move)}`).toEqual([]);
      }
    }
  });
});

const plan = (config: Partial<ChessConfig>, difficulty: Difficulty, limits: Partial<ActivityRules> = {}, seed = 5): ChessRound[] =>
  chess.plan(chess.schema.parse(config), { lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined, rules: { rounds: null, ...limits } as ActivityRules });

describe('collecting stars', () => {
  const check = (round: MeetRound) => {
    const { field, best } = makeField(round);
    const places = [field.start, ...field.stars, ...field.rocks, ...field.guards.map(({ at }) => at)];
    expect(new Set(places).size).toBe(places.length);
    expect(field.stars.length).toBeGreaterThan(0);
    // The way that is shown is allowed, and it takes everything along.
    const way = wayFrom(field, beginningOf(field))!;
    expect(way).toHaveLength(best);
    let spot: Spot = beginningOf(field);
    for (const to of way) {
      expect(movesFrom(field, spot)).toContain(to);
      expect(guardedIn(field, spot.left)[to]).toBe(false);
      spot = stepTo(field, spot, to);
    }
    expect(isDone(field, spot)).toBe(true);
    return { field, best };
  };
  it('always has a way, on every level', () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 1; seed <= 25; seed++) {
        const rounds = plan({ mode: 'meet' }, level, {}, seed) as MeetRound[];
        for (const round of rounds) {
          const { best } = check(round);
          expect(best).toBeLessThanOrEqual(14);
          expect(best).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });
  it('has a way with the smallest and the largest settings', () => {
    for (const piece of ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'] as const) {
      for (const size of [5, 8]) {
        for (const [stars, rocks, guards] of [[6, 8, 3], [2, 0, 0], [6, 0, 3]] as const) for (let seed = 1; seed <= 3; seed++) check({ mode: 'meet', piece, size, stars, rocks, guards, seed });
      }
    }
  });
  it('lets a guard be taken that nobody protects, and then it guards nothing', () => {
    const field = { size: 5, piece: 'rook' as const, start: 0, stars: [24], rocks: [], guards: [{ at: 4, kind: 'bishop' as const }] };
    const next = stepTo(field, beginningOf(field), 4);
    expect(movesFrom(field, beginningOf(field))).toContain(4);
    expect(guardsLeft(field, next)).toEqual([]);
    expect(guardedIn(field, next.left).some(Boolean)).toBe(false);
  });
  it('tells when a pawn has gone past a star', () => {
    const field = { size: 5, piece: 'pawn' as const, start: 22, stars: [16], rocks: [], guards: [] };
    expect(wayFrom(field, beginningOf(field))).toEqual([16]);
    expect(wayFrom(field, stepTo(field, beginningOf(field), 17))).toBeNull();
  });
});

describe('the rounds', () => {
  it('get a little harder', () => {
    const meet = plan({ mode: 'meet' }, 3) as MeetRound[];
    expect(meet.map(({ stars }) => stars)).toEqual(meet.map(({ stars }) => stars).sort());
    expect(meet.at(-1)).toMatchObject({ stars: 5, guards: 2, rocks: 4, size: 8 });
    expect(new Set(meet.map(({ piece }) => piece)).size).toBe(6);
    const mate = plan({ mode: 'mate' }, 1).map((round) => (round.mode === 'mate' ? round.puzzle : -1));
    expect(mate).toEqual([...new Set(mate)].sort((a, b) => a - b));
  });
  it('begin fairly', () => {
    const begins = (level: Difficulty) => plan({ mode: 'pawns' }, level).map((round) => 'begins' in round && round.begins);
    expect([begins(1), begins(2)]).toEqual([['child', 'child', 'child'], ['child', 'friend']]);
    expect(plan({ mode: 'mate' }, 3, { rounds: 30 })).toHaveLength(30);
  });
});

describe('a finger on a small board', () => {
  const places = Array.from({ length: 64 }, (_, at) => ({ x: at % 8, y: Math.floor(at / 8) }));
  it('means the good square that it has only just missed', () => {
    // 32 pixels each: half a finger reaches a quarter of a square beyond the edge.
    expect(aimedAt({ x: 3.2, y: 4.5 }, [34, 0], places, 32)).toBe(34);
    expect(aimedAt({ x: 3.4, y: 4.5 }, [34, 0], places, 32)).toBeNull();
    // Of two it takes the nearer one.
    expect(aimedAt({ x: 3.1, y: 4.9 }, [34, 43], places, 32)).toBe(43);
    expect(aimedAt({ x: 3.05, y: 4.5 }, [34], places, 44)).toBeNull();
  });
});
