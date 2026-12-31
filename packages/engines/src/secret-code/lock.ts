// The rules of the lock, and everything that can be concluded from what it has said. Without React, so that tests can try them.
import { createRng, type Rng } from '@zero1/core';

/** Right here, right but somewhere else, or not in the code. */
export type Mark = 'here' | 'near' | 'out';
/** Signs are numbers from 0. */
export type Code = readonly number[];
/** `full`: every peg shows how it is, and signs that are out fall asleep. `each`: every peg shows how it is. `count`: only how many. */
export type Tells = 'full' | 'each' | 'count';

export interface Lock {
  places: number;
  signs: number;
  /** A sign can be in the code twice. */
  repeats: boolean;
  tells: Tells;
}
export interface Attempt {
  row: Code;
  marks: Mark[];
}

/**
 * What the lock says about a row. A sign that is in the code once is only counted once: places that are right
 * come first, and then the reader's order decides.
 */
export function judge(row: Code, code: Code): Mark[] {
  const left = code.filter((sign, i) => row[i] !== sign);
  return row.map((sign, i) => {
    if (code[i] === sign) return 'here';
    const at = left.indexOf(sign);
    if (at < 0) return 'out';
    left.splice(at, 1);
    return 'near';
  });
}

export const countOf = (marks: readonly Mark[], mark: Mark) => marks.filter((one) => one === mark).length;
export const isOpen = (marks: readonly Mark[]) => marks.every((mark) => mark === 'here');

/** Every code that could be behind this lock. */
export function allCodes({ places, signs, repeats }: Lock): number[][] {
  let codes: number[][] = [[]];
  for (let place = 0; place < places; place++) {
    codes = codes.flatMap((code) => Array.from({ length: signs }, (_, sign) => sign).filter((sign) => repeats || !code.includes(sign)).map((sign) => [...code, sign]));
  }
  return codes;
}

/** Would the lock have said the same if this were the code? */
export function fits(code: Code, { row, marks }: Attempt, tells: Tells): boolean {
  const said = judge(row, code);
  if (tells !== 'count') return said.every((mark, i) => mark === marks[i]);
  return countOf(said, 'here') === countOf(marks, 'here') && countOf(said, 'near') === countOf(marks, 'near');
}

/** The codes that are still possible after these tries. */
export const possible = (lock: Lock, tries: readonly Attempt[]) => allCodes(lock).filter((code) => tries.every((attempt) => fits(code, attempt, lock.tells)));

/** So many times somebody clever is watched, to know how many tries a code needs. */
const RUNS = 5;

/** The tries of somebody who remembers everything and only tries what is still possible. */
export function cleverTries(lock: Lock, code: Code, seed: number): number {
  const rng = createRng(seed);
  const all = allCodes(lock);
  let tries = 0;
  for (let run = 0; run < RUNS; run++) {
    let left = all;
    for (;;) {
      const row = rng.pick(left);
      const marks = judge(row, code);
      tries++;
      if (isOpen(marks)) break;
      left = left.filter((other) => fits(other, { row, marks }, lock.tells));
    }
  }
  return Math.ceil(tries / RUNS);
}

export type Tip =
  /** No possible code has this sign. */
  | { kind: 'out'; sign: number }
  /** All possible codes have this sign here. */
  | { kind: 'sure'; sign: number; place: number }
  /** A row that fits everything that is known. */
  | { kind: 'row'; row: Code };

/**
 * A good idea that follows from what the lock has said, and from nothing else. `told` are the tips since the last try:
 * first something that is certain, then a whole row.
 */
export function tipFor(lock: Lock, tries: readonly Attempt[], told: readonly Tip[], rng: Rng): Tip {
  const codes = possible(lock, tries);
  if (tries.length > 0 && told.length === 0) {
    // What everybody can see on the pegs is no news.
    const asleep = lock.tells === 'full' ? signsOut(tries) : [];
    const signs = Array.from({ length: lock.signs }, (_, sign) => sign).filter((sign) => !asleep.includes(sign));
    const out = signs.filter((sign) => !codes.some((code) => code.includes(sign)));
    const sure = Array.from({ length: lock.places }, (_, place) => place).filter((place) => {
      const sign = codes[0]![place];
      return codes.every((code) => code[place] === sign) && (lock.tells === 'count' || !tries.some(({ marks }) => marks[place] === 'here'));
    });
    if (sure.length > 0 && codes.length > 1) return { kind: 'sure', place: sure[0]!, sign: codes[0]![sure[0]!]! };
    if (out.length > 0) return { kind: 'out', sign: rng.pick(out) };
  }
  return { kind: 'row', row: rng.pick(codes) };
}

/** Signs that a lock has called out, seen on single pegs. With a sign twice in a row, one of them may be out and the other right. */
export const signsOut = (tries: readonly Attempt[]) =>
  [...new Set(tries.flatMap(({ row, marks }) => row.filter((sign, i) => marks[i] === 'out' && !row.some((other, j) => other === sign && marks[j] !== 'out'))))];

/** Tries that still count as good, and as very good. */
export const goalsFor = (clever: number) => ({ good: clever + 4, great: clever + 1 });
