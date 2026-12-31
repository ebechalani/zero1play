// The house as numbers: every window is one bit, from the upper left, row by row. A press turns some bits
// around, twice the same press changes nothing, and the order does not matter. So the way to a house without
// lights is a sum with 0 and 1, and it can be calculated instead of tried out.

export const REACHES = ['cross', 'row'] as const;
/** What a press changes: the window and its four neighbours, or its whole row and column. */
export type Reach = (typeof REACHES)[number];
export interface House {
  /** Windows in a row, and rows. At most 5, so that all windows fit into one number. */
  size: number;
  reach: Reach;
}

export const cellsOf = (mask: number): number[] => Array.from({ length: 25 }, (_, cell) => cell).filter((cell) => (mask >> cell) & 1);
export const maskOf = (cells: readonly number[]) => cells.reduce((mask, cell) => mask | (1 << cell), 0);
export const allOf = (size: number) => 2 ** (size * size) - 1;
/** Counts in pairs, then in fours, then in bytes: a house with many ways asks 65 536 times. */
export function countOf(mask: number): number {
  const pairs = mask - ((mask >> 1) & 0x55555555);
  const fours = (pairs & 0x33333333) + ((pairs >> 2) & 0x33333333);
  return (((fours + (fours >> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}
const isOdd = (mask: number) => countOf(mask) % 2 === 1;

/** The windows that a press on `cell` changes. */
export function reachOf({ size, reach }: House, cell: number): number {
  const [row, col] = [Math.floor(cell / size), cell % size];
  let mask = 0;
  for (let other = 0; other < size * size; other++) {
    const [down, aside] = [Math.abs(Math.floor(other / size) - row), Math.abs((other % size) - col)];
    if (reach === 'cross' ? down + aside <= 1 : down === 0 || aside === 0) mask |= 1 << other;
  }
  return mask;
}

/** The lights after some presses. */
export const press = (house: House, lit: number, cells: readonly number[]) => cells.reduce((mask, cell) => mask ^ reachOf(house, cell), lit);

interface Solver {
  /** To change the windows of `needs` in an odd number, `cell` has to be pressed. */
  steps: { cell: number; needs: number }[];
  /** No house can be reached that changes an odd number of these. */
  never: number[];
  /** Presses that change nothing together. */
  idle: number[];
}

/** Elimination with 0 and 1. It is the same for all lights of a house, so it is done only once. */
function solverFor(house: House): Solver {
  const count = house.size ** 2;
  // Row `i` says which presses change window `i`. Reaching is mutual, so that is the reach of `i` itself.
  const rows = Array.from({ length: count }, (_, cell) => ({ presses: reachOf(house, cell), needs: 1 << cell }));
  const steps: Solver['steps'] = [];
  const free: number[] = [];
  for (let cell = 0; cell < count; cell++) {
    const bit = 1 << cell;
    const found = rows.findIndex(({ presses }, i) => i >= steps.length && presses & bit);
    if (found < 0) {
      free.push(cell);
      continue;
    }
    const top = steps.length;
    [rows[top], rows[found]] = [rows[found]!, rows[top]!];
    rows.forEach((row, i) => {
      if (i !== top && row.presses & bit) rows[i] = { presses: row.presses ^ rows[top]!.presses, needs: row.needs ^ rows[top]!.needs };
    });
    steps.push({ cell, needs: 0 });
  }
  steps.forEach((step, i) => (step.needs = rows[i]!.needs));
  return {
    steps,
    never: rows.slice(steps.length).map(({ needs }) => needs),
    idle: free.map((cell) => steps.reduce((mask, step, i) => (rows[i]!.presses & (1 << cell) ? mask | (1 << step.cell) : mask), 1 << cell)),
  };
}

const solvers = new Map<string, Solver>();

/** The fewest presses that turn `from` into `to`, or null when that cannot be done. */
export function shortest(house: House, from: number, to: number): number | null {
  const key = `${house.size}${house.reach}`;
  const solver = solvers.get(key) ?? solverFor(house);
  solvers.set(key, solver);
  const change = from ^ to;
  if (solver.never.some((mask) => isOdd(mask & change))) return null;
  let way = solver.steps.reduce((mask, { cell, needs }) => (isOdd(needs & change) ? mask | (1 << cell) : mask), 0);
  let [best, fewest] = [way, countOf(way)];
  // All other ways differ by presses that change nothing. Each step of the loop exchanges one of these groups.
  for (let i = 1; i < 2 ** solver.idle.length; i++) {
    way ^= solver.idle[31 - Math.clz32(i & -i)]!;
    const count = countOf(way);
    if (count < fewest) [best, fewest] = [way, count];
  }
  return best;
}

/** The way that was shown goes on after a press, instead of jumping to another one that is just as short. */
export function wayAfter(house: House, way: number, cell: number, lit: number, to: number): number {
  const next = way ^ (1 << cell);
  const best = shortest(house, lit, to) ?? 0;
  return countOf(next) <= countOf(best) ? next : best;
}

/** Pressing the same window again takes the press back, and then it does not count. */
export const withPress = (presses: readonly number[], cell: number) => (presses.at(-1) === cell ? presses.slice(0, -1) : [...presses, cell]);
