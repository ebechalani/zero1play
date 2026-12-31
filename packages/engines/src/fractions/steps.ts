// Putting tenths together and taking them away, one slice after the other. A test can walk through it.
import { splitTenths } from './amounts.ts';
import type { SumRound } from './rounds.ts';

/** Slices of the first and of the second number have different colours, also inside a whole bar. */
export type Tone = 'a' | 'b';
/** Whole bars, and the slices beside them: never more than ten. */
export interface Pile {
  wholes: Tone[][];
  loose: Tone[];
}
export interface Step {
  /** Plus: here everything comes together. Minus: this is what is left. */
  main: Pile;
  /** Plus: what still has to come. Minus: what was taken away. */
  other: Pile;
  /** What this step did. */
  did: 'start' | 'slice' | 'whole' | 'full' | 'cut';
}

const some = (count: number, tone: Tone): Tone[] => Array.from({ length: count }, () => tone);
export const pileOf = (tenths: number, tone: Tone = 'a'): Pile => {
  const { wholes, slices } = splitTenths(tenths);
  return { wholes: Array.from({ length: wholes }, () => some(10, tone)), loose: some(slices, tone) };
};
export const tenthsIn = ({ wholes, loose }: Pile) => wholes.length * 10 + loose.length;

/** Everything that happens until the second number has moved over: whole bars first, then slice by slice. */
export function stepsOf({ sign, a, b }: SumRound): Step[] {
  const steps: Step[] = [{ main: pileOf(a), other: sign === 'plus' ? pileOf(b, 'b') : { wholes: [], loose: [] }, did: 'start' }];
  const next = (main: Pile, other: Pile, did: Step['did']) => steps.push({ main, other, did });
  for (let left = b; left > 0; ) {
    const { main, other } = steps.at(-1)!;
    const isWhole = left >= 10;
    if (sign === 'plus') {
      const rest = isWhole ? { ...other, wholes: other.wholes.slice(1) } : { ...other, loose: other.loose.slice(1) };
      const loose = isWhole ? main.loose : [...main.loose, 'b' as const];
      const isFull = loose.length === 10;
      const wholes = isWhole ? [...main.wholes, some(10, 'b')] : isFull ? [...main.wholes, loose] : main.wholes;
      next({ wholes, loose: isFull ? [] : loose }, rest, isWhole ? 'whole' : isFull ? 'full' : 'slice');
    } else if (isWhole) {
      next({ ...main, wholes: main.wholes.slice(0, -1) }, { ...other, wholes: [...other.wholes, some(10, 'a')] }, 'whole');
    } else if (main.loose.length === 0) {
      next({ wholes: main.wholes.slice(0, -1), loose: main.wholes.at(-1)! }, other, 'cut');
      continue;
    } else {
      next({ ...main, loose: main.loose.slice(0, -1) }, { ...other, loose: [...other.loose, 'a'] }, 'slice');
    }
    left -= isWhole ? 10 : 1;
  }
  return steps;
}

/** The most bars and trays that lie there at the same time, so that nothing changes its size on the way. */
export const rowsOf = (piles: Pile[]) => Math.max(1, ...piles.map(({ wholes, loose }) => wholes.length + (loose.length > 0 ? 1 : 0)));
