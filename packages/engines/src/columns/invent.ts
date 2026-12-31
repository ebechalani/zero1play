// Invents sums digit by digit, so that carrying happens exactly where it should.
import type { Rng } from '@zero1/core';
import { columnsOf, resultOf, type ColumnMode, type Sum } from './sum.ts';

export interface SumWish {
  mode: ColumnMode;
  /** Digits of the largest number. */
  size: number;
  /** In how many columns something is carried or a ten is needed. 0: nowhere. */
  passes: number;
  three: boolean;
  /** Zeros, a digit more or fewer in the result, large factors. */
  isHard: boolean;
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
const numberFrom = (digits: number[]) => digits.reduce((number, digit, place) => number + digit * 10 ** place, 0);

export function inventSum(rng: Rng, wish: SumWish): Sum {
  if (wish.mode === 'times') return times(rng, wish);
  return wish.three && wish.mode === 'plus' ? threeNumbers(rng, wish) : twoNumbers(rng, wish);
}

function twoNumbers(rng: Rng, { mode, size, passes, isHard }: SumWish): Sum {
  // Now and then the second number is shorter: ones belong below ones.
  const second = size > 2 - Number(isHard || passes > 0) && rng.next() < 0.25 ? size - 1 : size;
  const passing = new Set(rng.sample(range(0, Math.min(second, size - 1) - 1), passes));
  if (mode === 'plus' && isHard && passes > 0 && second === size && rng.next() < 0.4) passing.add(size - 1);
  const least = isHard ? 0 : 1;
  const above: number[] = [];
  const below: number[] = [];
  for (let place = 0, extra = 0; place < size; place++) {
    const isPassing = passing.has(place);
    const isFirst = place === size - 1;
    const pairs = range(isFirst ? 1 : least, 9).flatMap((a) =>
      (place >= second ? [0] : range(place === second - 1 ? 1 : least, 9))
        .filter((b) => {
          if (mode === 'plus') return a + b + extra >= 10 === isPassing;
          return a - b - extra < 0 === isPassing && (!isFirst || a - b - extra >= least);
        })
        .map((b) => [a, b]),
    );
    const [a, b] = rng.pick(pairs);
    above.push(a);
    below.push(b);
    extra = Number(isPassing);
  }
  return { mode, numbers: [numberFrom(above), numberFrom(below)] };
}

function threeNumbers(rng: Rng, { size, passes }: SumWish): Sum {
  for (let tries = 0; ; tries++) {
    const numbers = [size, size, Math.max(2, size - rng.int(0, 1))].map((length) => rng.int(10 ** (length - 1), 10 ** length - 1));
    const sum: Sum = { mode: 'plus', numbers };
    const passed = columnsOf(sum).filter((column) => column.passes > 0 && column.place < size - 1).length;
    if (passes === 0 ? columnsOf(sum).every((column) => column.passes === 0) : passed > 0) return sum;
    // Small digits are never carried, large ones always.
    if (tries > 200) return { mode: 'plus', numbers: [size, size, size].map((length) => Number((passes ? '4' : '2').repeat(length)) + rng.int(0, 1)) };
  }
}

function times(rng: Rng, { size, passes, isHard }: SumWish): Sum {
  if (passes === 0) {
    const factor = rng.int(2, 4);
    const most = Math.floor(9 / factor);
    return { mode: 'times', numbers: [numberFrom(range(1, size).map((place) => rng.int(isHard && place < size ? 0 : 1, most))), factor] };
  }
  for (let tries = 0; ; tries++) {
    const factor = isHard ? rng.int(3, 9) : rng.int(2, 5);
    const digits = range(1, size).map((place) => (place === 1 ? rng.int(Math.ceil(10 / factor), 9) : rng.int(isHard && place < size ? 0 : 1, 9)));
    const sum: Sum = { mode: 'times', numbers: [numberFrom(digits), factor] };
    const passed = columnsOf(sum).filter((column) => column.passes > 0 && column.place < size - 1).length;
    const isRoomy = isHard || resultOf(sum) < 10 ** size || passes > 1;
    if ((passed >= passes && isRoomy) || tries > 80) return sum;
  }
}

export interface SumPlan {
  mode: ColumnMode;
  digits: number;
  carry: boolean;
  three: boolean;
  isHard: boolean;
}

/** `count` different sums that get a little harder. */
export function inventSums(rng: Rng, { mode, digits, carry, three, isHard }: SumPlan, count: number): Sum[] {
  const sums: Sum[] = [];
  const known = new Set<string>();
  const smallest = digits === 4 || (isHard && digits === 3) ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const share = count === 1 ? 0.5 : i / (count - 1);
    const isThree = three && mode === 'plus' && i % 3 === 1;
    const size = Math.min(smallest + Math.round(share * (digits - smallest)), isThree ? 3 : digits);
    const passes = carry ? Math.max(1, Math.round((isHard ? Math.max(0.5, share) : share) * (size - 1))) : 0;
    for (let tries = 0; ; tries++) {
      const sum = inventSum(rng, { mode, size, passes, three: isThree, isHard });
      const key = sum.numbers.join();
      if ((known.has(key) || resultOf(sum) === 0) && tries < 60) continue;
      known.add(key);
      sums.push(sum);
      break;
    }
  }
  return sums;
}
