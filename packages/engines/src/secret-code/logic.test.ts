import { createRng, EMPTY_CATALOG, type Difficulty, type Rules } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { answerTo, cleverGuesses, cut, labelsFor, middleOf, type Span } from './halves.ts';
import { allCodes, cleverTries, countOf, fits, isOpen, judge, possible, signsOut, tipFor, type Attempt, type Lock, type Tip } from './lock.ts';
import { secretCode, type LockRound, type NumberRound, type SecretCodeConfig } from './logic.ts';

const LEVELS: Difficulty[] = [1, 2, 3];
const make = (preset: Record<string, unknown>) => secretCode.createConfig({ catalog: EMPTY_CATALOG, resources: [], preset });
const plan = (config: SecretCodeConfig, difficulty: Difficulty, seed: number, rounds: number | null = null) =>
  secretCode.plan(config, { lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined, rules: { rounds, shuffle: true } as Rules });

/** The definition, tried out: pair as many pegs with places of the code as possible, those at their own place first. */
function countsByPairing(row: number[], code: number[]) {
  const here = row.filter((sign, i) => code[i] === sign).length;
  const pair = (pegs: number[], places: number[]): number => {
    if (pegs.length === 0) return 0;
    const [peg, ...others] = pegs as [number, ...number[]];
    let best = pair(others, places);
    places.forEach((place, i) => {
      if (place === peg) best = Math.max(best, 1 + pair(others, places.toSpliced(i, 1)));
    });
    return best;
  };
  return { here, near: pair(row, code) - here };
}

describe('the lock', () => {
  it('answers as the definition says, also with signs that come twice', () => {
    const lock: Lock = { places: 4, signs: 4, repeats: true, tells: 'each' };
    const codes = allCodes(lock);
    expect(codes).toHaveLength(256);
    for (const code of codes) {
      for (const row of codes) {
        const marks = judge(row, code);
        const { here, near } = countsByPairing(row, code);
        if (countOf(marks, 'here') !== here || countOf(marks, 'near') !== near) expect({ row, code, marks }).toEqual({ here, near });
        if (isOpen(marks) !== (row.join() === code.join())) expect({ row, code }).toBe('open only for the code');
      }
    }
  });

  it('knows a few answers by heart', () => {
    expect(judge([0, 0, 1, 2], [0, 3, 0, 1])).toEqual(['here', 'near', 'near', 'out']);
    expect(judge([1, 1, 0, 0], [0, 1, 1, 1])).toEqual(['near', 'here', 'near', 'out']);
    expect(judge([2, 2, 2, 2], [2, 0, 1, 2])).toEqual(['here', 'out', 'out', 'here']);
    expect(judge([1, 2, 0], [0, 1, 2])).toEqual(['near', 'near', 'near']);
  });

  it('is opened by everybody who only tries what is possible', () => {
    for (const [tells, places, signs, repeats] of [['full', 3, 4, false], ['each', 4, 6, false], ['count', 4, 7, false], ['count', 4, 6, true], ['count', 5, 8, true], ['each', 2, 3, true]] as const) {
      const lock: Lock = { tells, places, signs, repeats };
      for (let seed = 1; seed <= 4; seed++) {
        const code = createRng(seed * 31).pick(allCodes(lock));
        const tries = cleverTries(lock, code, seed);
        expect(tries).toBeGreaterThanOrEqual(1);
        expect(tries, `${tells} ${places} of ${signs}`).toBeLessThanOrEqual(9);
      }
    }
  });
});

describe('the tips of the lock', () => {
  it('are always true, and lead to the code', () => {
    for (const lock of [{ tells: 'full', places: 3, signs: 4, repeats: false }, { tells: 'each', places: 4, signs: 6, repeats: false }, { tells: 'count', places: 4, signs: 6, repeats: true }] as Lock[]) {
      for (let seed = 1; seed <= 40; seed++) {
        const rng = createRng(seed);
        const code = rng.pick(allCodes(lock));
        const tries: Attempt[] = [];
        for (let round = 0; round < 12; round++) {
          const told: Tip[] = [];
          for (let ask = 0; ask < 3; ask++) {
            const tip = tipFor(lock, tries, told, rng);
            told.push(tip);
            if (tip.kind === 'out') expect(code).not.toContain(tip.sign);
            if (tip.kind === 'sure') expect(code[tip.place]).toBe(tip.sign);
            if (tip.kind === 'row') expect(tries.every((attempt) => fits(tip.row, attempt, lock.tells))).toBe(true);
          }
          // Whoever asks again gets a row to try.
          const last = told.at(-1)!;
          if (last.kind !== 'row') throw new Error('no row');
          const marks = judge(last.row, code);
          tries.push({ row: last.row, marks });
          expect(possible(lock, tries).map(String)).toContain(String(code));
          for (const sign of signsOut(tries)) expect(code).not.toContain(sign);
          if (isOpen(marks)) break;
        }
        expect(isOpen(tries.at(-1)!.marks)).toBe(true);
      }
    }
  });
});

describe('the number', () => {
  it('is found by halving, never later than expected', () => {
    for (const max of [5, 10, 20, 25, 50, 100, 250, 500, 1000]) {
      let slowest = 0;
      for (let secret = 1; secret <= max; secret++) {
        let span: Span = { low: 1, high: max };
        let tries = 0;
        for (;;) {
          const guess = middleOf(span);
          const answer = answerTo(guess, secret);
          tries++;
          const next = cut(span, guess, answer);
          expect(next.low <= secret && secret <= next.high).toBe(true);
          if (answer === 'found') break;
          expect(next.high - next.low).toBeLessThan(span.high - span.low);
          span = next;
        }
        slowest = Math.max(slowest, tries);
      }
      expect(slowest, `1 to ${max}`).toBe(cleverGuesses(max));
    }
  });

  it('never makes the line longer, whatever is asked', () => {
    expect(cut({ low: 20, high: 30 }, 5, 'higher')).toEqual({ low: 20, high: 30 });
    expect(cut({ low: 20, high: 30 }, 44, 'lower')).toEqual({ low: 20, high: 30 });
  });

  it('writes numbers on the line in order, each once, and not too many', () => {
    const rng = createRng(3);
    for (let i = 0; i < 500; i++) {
      const low = rng.int(1, 1000);
      const high = rng.int(low, 1000);
      const room = rng.int(2, 10);
      const labels = labelsFor({ low, high }, room);
      expect(labels[0]).toBe(low);
      expect(labels.at(-1)).toBe(high);
      expect(labels).toEqual([...new Set(labels)].sort((a, b) => a - b));
      expect(labels.length).toBeLessThanOrEqual(room + 2);
    }
  });
});

describe('the rounds', () => {
  it('have a code that can be put into the lock', () => {
    for (const repeats of [false, true]) {
      for (const difficulty of LEVELS) {
        for (let places = 2; places <= 5; places++) {
          for (let signs = 3; signs <= 8; signs++) {
            const config = make({ mode: 'colours', levels: { [difficulty]: { places, signs, repeats, rounds: 4 } } });
            for (const round of plan(config, difficulty, places * 10 + signs) as LockRound[]) {
              expect(round.code).toHaveLength(places);
              for (const sign of round.code) expect(sign).toBeLessThan(round.signs);
              if (repeats) continue;
              expect(new Set(round.code).size).toBe(places);
              expect(round.signs).toBeGreaterThan(places);
              expect(round.signs).toBeLessThanOrEqual(8);
            }
          }
        }
      }
    }
  });

  it('get a little harder, and the levels differ', () => {
    const lock = make({ mode: 'colours' });
    const shape = (difficulty: Difficulty) => (plan(lock, difficulty, 5) as LockRound[]).map(({ places, signs, tells }) => `${places}/${signs} ${tells}`);
    expect(LEVELS.map(shape)).toEqual([['3/4 full', '3/4 full', '3/5 full'], ['4/5 each', '4/5 each', '4/6 each'], ['4/6 count', '4/6 count', '4/7 count']]);
    const number = make({ mode: 'number' });
    expect(LEVELS.map((level) => (plan(number, level, 5) as NumberRound[]).map(({ max }) => max))).toEqual([[5, 10, 10], [25, 50, 50], [500, 1000, 1000]]);
  });

  it('think of every number, and never of the same one twice in a row', () => {
    const config = make({ mode: 'number' });
    const seen = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      const rounds = plan(config, 1, seed, 6) as NumberRound[];
      rounds.forEach(({ secret, max }, i) => {
        expect(secret).toBeGreaterThanOrEqual(1);
        expect(secret).toBeLessThanOrEqual(max);
        if (i > 0) expect(secret).not.toBe(rounds[i - 1]!.secret);
        seen.add(secret);
      });
    }
    expect(seen.size).toBe(10);
  });
});
