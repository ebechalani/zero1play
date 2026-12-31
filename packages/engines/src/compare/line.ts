// The piece of the number line that shows two numbers well.
import { hundredths, type Value } from './sides.ts';

export interface LinePart {
  /** All in hundredths. */
  from: number;
  to: number;
  step: number;
}

/** Marks that can be drawn beside each other. */
const MOST = 10;

export function lineAround(left: Value, right: Value): LinePart {
  const [low, high] = [hundredths(left), hundredths(right)].sort((a, b) => a - b);
  const finest = Math.min(left.per === 1 ? 100 : 100 / left.per, right.per === 1 ? 100 : 100 / right.per);
  for (let step = finest; ; step *= 10) {
    // Up to ten the whole line is there, from zero on.
    if (step === 100 && high <= MOST * 100) return { from: 0, to: MOST * 100, step };
    // One mark more on both sides, so that the numbers do not stand at the ends.
    const from = Math.max(0, Math.floor(low / step) * step - step);
    const to = Math.ceil(high / step) * step + step;
    if ((to - from) / step > MOST) continue;
    return { from, to, step };
  }
}
export const marksOf = ({ from, to, step }: LinePart) => Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);
