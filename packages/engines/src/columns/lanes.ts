// What the blocks beside a sum show: a lane for every place, with towers of cubes, rods and plates. Ten of a
// lane are one of the next. Pure data, so that a test can count them.
import { columnsOf, lengthOf, resultOf, stepsOf, type Sum, type Way } from './sum.ts';

/** `one` to `three`: the numbers of the sum. `extra`: what came from another lane. */
export type Tone = 'one' | 'two' | 'three' | 'extra';
export interface Block {
  id: string;
  tone: Tone;
  /** `leaving`: will be taken away. The others are gone: ten of them as one to the next lane, one to be broken, or taken away. */
  state: 'here' | 'leaving' | 'bundled' | 'broken' | 'taken';
  /** Where it came from, when it was not there from the beginning. */
  comes?: 'left' | 'right';
}
/** Towers of ten. Two groups stand apart, such as what there is and what is taken away. */
export interface Lane {
  place: number;
  groups: Block[][];
}

export const isThere = ({ state }: Block) => state === 'here' || state === 'leaving';

/** `done`: ids of the cells that are written. `active`: the column that is being worked on. */
export function lanesOf(sum: Sum, way: Way, done: ReadonlySet<string>, active: number | null): Lane[] {
  const columns = columnsOf(sum);
  const isMinus = sum.mode === 'minus';
  const count = Math.max(columns.length, lengthOf(resultOf(sum)));
  const steps = stepsOf(sum, way);
  // The first column of a difference may have nothing left, and then nothing is written there.
  const isDone = (place: number) => done.has(`result-${place}`) || (isMinus && !steps.some(({ id }) => id === `result-${place}`) && steps.every(({ id, needed }) => !needed || done.has(id)));

  return Array.from({ length: count }, (_, place): Lane => {
    const column = columns[place];
    const blocks = (tone: Tone, amount: number, name: string, comes?: Block['comes']): Block[] =>
      Array.from({ length: amount }, (_, i) => ({ id: `${place}-${name}-${i}`, tone, state: 'here', comes }));

    if (isMinus) {
      const [digit, minus] = [column.digits[0]!, column.digits[1] ?? 0];
      if (way === 'regroup') {
        const hasTen = column.passes > 0 && done.has(`over-${place + 1}`);
        const list = [...blocks('one', digit, 'one'), ...(hasTen ? blocks('extra', 10, 'ten', 'left') : [])];
        if (done.has(`over-${place}`)) list.splice(digit === 0 ? list.length - 1 : digit - 1, 1, { ...(digit === 0 ? list.at(-1)! : list[digit - 1]), state: 'broken' });
        const there = list.filter(isThere);
        const isReady = there.length >= minus && (!column.passes || hasTen) && (active === place || isDone(place));
        if (isReady) for (const block of there.slice(there.length - minus)) block.state = isDone(place) ? 'taken' : 'leaving';
        return { place, groups: [list] };
      }
      const above = [...blocks('one', digit, 'one'), ...(done.has(`ten-${place}`) ? blocks('extra', 10, 'ten', 'left') : [])];
      const below = [...blocks('two', minus, 'two'), ...(done.has(`below-${place}`) ? blocks('extra', 1, 'below', 'right') : [])];
      if (above.length >= below.length && (active === place || isDone(place))) {
        const isReady = !column.passes || done.has(`ten-${place}`);
        if (isReady) for (const block of [...above.slice(above.length - below.length), ...below]) block.state = isDone(place) ? 'taken' : 'leaving';
      }
      return { place, groups: [above, below] };
    }

    const tones: Tone[] = ['one', 'two', 'three'];
    const own =
      !column ? []
      : sum.mode === 'plus' ? column.digits.flatMap((digit, i) => blocks(tones[i], digit ?? 0, tones[i]))
      : Array.from({ length: sum.numbers[1] }, (_, i) => blocks(tones[i % 2], column.digits[0]!, `group-${i}`)).flat();
    const isMoved = (from: number) => {
      const passes = columns[from]?.passes ?? 0;
      return passes > 0 && (done.has(`carry-${from + 1}`) || (from === columns.length - 1 && done.has(`result-${from + 1}`)) || (active !== from && done.has(`result-${from}`)));
    };
    const list = [...own, ...(isMoved(place - 1) ? blocks('extra', columns[place - 1].passes, 'extra', 'right') : [])];
    if (isMoved(place)) for (const block of list.slice(0, column.passes * 10)) block.state = 'bundled';
    return { place, groups: [list] };
  });
}

/** How many towers a lane needs at the most, for each of its groups. */
export function towersOf(sum: Sum, way: Way): number[][] {
  const steps = stepsOf(sum, way);
  const most: number[][] = [];
  for (let i = 0; i <= steps.length; i++) {
    const done = new Set(steps.slice(0, i).map(({ id }) => id));
    for (const { place, groups } of lanesOf(sum, way, done, steps[i]?.column ?? null)) {
      groups.forEach((group, k) => {
        most[place] ??= [];
        most[place][k] = Math.max(most[place][k] ?? 1, Math.ceil(group.filter(isThere).length / 10));
      });
    }
  }
  return most;
}
