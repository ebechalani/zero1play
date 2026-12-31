// What a written sum consists of: its columns, and everything that is written into it, in the order of the work.

export const COLUMN_MODES = ['plus', 'minus', 'times'] as const;
export type ColumnMode = (typeof COLUMN_MODES)[number];
export const WAYS = ['regroup', 'add'] as const;
/** How a ten is found for a digit that is too small: break one of the next column, or give ten above and one ten below. */
export type Way = (typeof WAYS)[number];

/** `numbers`: two or three to add, the larger one first to subtract, or a number and its factor of one digit. */
export interface Sum {
  mode: ColumnMode;
  numbers: number[];
}

/** Places are counted from the ones: 0, 1, 2 … */
export const digitAt = (number: number, place: number) => Math.floor(number / 10 ** place) % 10;
export const lengthOf = (number: number) => String(number).length;

export function resultOf({ mode, numbers }: Sum): number {
  if (mode === 'plus') return numbers.reduce((sum, number) => sum + number, 0);
  return mode === 'minus' ? numbers[0] - numbers[1] : numbers[0] * numbers[1];
}

export interface Column {
  place: number;
  /** One for each number, null where a number has ended. The factor of a product is not in here. */
  digits: (number | null)[];
  /** Comes from the column before: what was carried, or 1 when a ten was used there already. */
  extra: number;
  /** All together, or what is left. */
  total: number;
  /** How many tens go on to the next column, or 1 when this column needs a ten from there. */
  passes: number;
}

export function columnsOf({ mode, numbers }: Sum): Column[] {
  const rows = mode === 'times' ? [numbers[0]] : numbers;
  const count = Math.max(...rows.map(lengthOf));
  const columns: Column[] = [];
  for (let place = 0, extra = 0; place < count; place++) {
    const digits = rows.map((number) => (place < lengthOf(number) ? digitAt(number, place) : null));
    let total: number;
    let passes: number;
    if (mode === 'minus') {
      const left = digits[0]! - extra - (digits[1] ?? 0);
      passes = left < 0 ? 1 : 0;
      total = left + passes * 10;
    } else {
      total = extra + (mode === 'times' ? digits[0]! * numbers[1] : digits.reduce<number>((sum, digit) => sum + (digit ?? 0), 0));
      passes = Math.floor(total / 10);
    }
    columns.push({ place, digits, extra, total, passes });
    extra = passes;
  }
  return columns;
}

/**
 * `result`: a digit below the line. `carry`: what goes on to the next column, above it. `over`: the new digit above
 * one that has given a ten away. `ten`: the 1 in front of a digit above. `below`: the ten that is taken away as well.
 */
export type CellKind = 'result' | 'carry' | 'over' | 'ten' | 'below';
export interface Cell {
  id: string;
  kind: CellKind;
  place: number;
  /** The column that is being worked on when this is written. */
  column: number;
  /** Null: nothing belongs here. Only children who work alone see such places. */
  value: number | null;
  /** The sum is finished when these are full. */
  needed: boolean;
}

const cell = (kind: CellKind, place: number, column: number, value: number | null, needed = true): Cell => ({ id: `${kind}-${place}`, kind, place, column, value, needed });

/** What is written for one column, in this order. */
function workOn({ place, passes, total }: Column, columns: Column[], { mode }: Sum, way: Way, done: Set<string>): Cell[] {
  const cells: Cell[] = [];
  const isLast = place === columns.length - 1;
  if (mode !== 'minus') {
    cells.push(cell('result', place, place, total % 10));
    if (passes > 0) cells.push(cell(isLast ? 'result' : 'carry', place + 1, place, passes));
    return cells;
  }
  if (passes && way === 'add') cells.push(cell('ten', place, place, 1), cell('below', place + 1, place, 1));
  if (passes && way === 'regroup' && !done.has(`over-${place + 1}`)) {
    // Where there is no ten to break, the next larger piece is broken first.
    let from = place + 1;
    while (columns[from].digits[0] === 0) from++;
    for (let giver = from; giver > place; giver--) cells.push(cell('over', giver, place, giver === from ? columns[giver].digits[0]! - 1 : 9));
  }
  return [...cells, cell('result', place, place, total)];
}

/** Everything that is written, column by column from the ones. */
export function stepsOf(sum: Sum, way: Way): Cell[] {
  const columns = columnsOf(sum);
  const length = lengthOf(resultOf(sum));
  const done = new Set<string>();
  return columns.flatMap((column) => {
    const cells = workOn(column, columns, sum, way, done);
    for (const { id } of cells) done.add(id);
    // Nobody writes a zero in front of a number.
    return cells.filter(({ kind, place }) => kind !== 'result' || place < length);
  });
}

/** For children who work alone: the digits below the line, and places for notes above every column, needed or not. */
export function freeCells(sum: Sum, way: Way): Cell[] {
  const steps = stepsOf(sum, way);
  const count = columnsOf(sum).length;
  const note = (kind: CellKind, place: number): Cell =>
    ({ ...(steps.find((step) => step.kind === kind && step.place === place) ?? cell(kind, place, kind === 'ten' ? place : place - 1, kind === 'carry' ? 0 : null)), needed: false });
  const upper = Array.from({ length: count - 1 }, (_, i) => i + 1);
  const notes =
    sum.mode !== 'minus' ? upper.map((place) => note('carry', place))
    : way === 'regroup' ? upper.map((place) => note('over', place))
    : upper.flatMap((place) => [note('ten', place - 1), note('below', place)]);
  return [...steps.filter(({ kind }) => kind === 'result'), ...notes];
}

/** What there is to calculate for a cell: 1 + 7 + 5, together 12. */
export interface Thought {
  sign: ColumnMode;
  parts: number[];
  total: number;
}
export function thoughtOf(sum: Sum, way: Way, { kind, place, column: worksOn }: Cell): Thought {
  const columns = columnsOf(sum);
  const at = columns[place];
  if (kind === 'over') {
    const digit = at.digits[0]!;
    return { sign: 'minus', parts: [digit === 0 ? 10 : digit, 1], total: digit === 0 ? 9 : digit - 1 };
  }
  if (kind === 'ten') return { sign: 'plus', parts: [at.digits[0]!, 10], total: at.digits[0]! + 10 };
  if (kind === 'below') return { sign: 'plus', parts: [at.digits[1] ?? 0, 1], total: (at.digits[1] ?? 0) + 1 };
  const { digits, extra, total, passes } = columns[worksOn];
  if (sum.mode === 'plus') return { sign: 'plus', parts: [...(extra ? [extra] : []), ...digits.filter((digit) => digit !== null)], total };
  if (sum.mode === 'times') return { sign: 'times', parts: [sum.numbers[1], digits[0]!, ...(extra ? [extra] : [])], total };
  const above = digits[0]! + passes * 10;
  return { sign: 'minus', parts: way === 'regroup' ? [above - extra, digits[1] ?? 0] : [above, (digits[1] ?? 0) + extra], total };
}

/** The sign in front of each part. 3 × 2 + 1: what was carried is added, also when the others are multiplied. */
export const signsOf = ({ sign, parts }: Pick<Thought, 'sign' | 'parts'>): (ColumnMode | null)[] =>
  parts.map((_, i) => (i === 0 ? null : sign === 'times' && i > 1 ? 'plus' : sign));

/** Reads what a teacher wrote: "345 + 278", "52-17", "24 × 3". Null when it cannot be written in columns. */
export function readSum(line: string): Sum | null {
  const plain = line.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/\s/g, '').replace(/[−–]/g, '-').replace(/[*xX·]/g, '×').replace(/=$/, '');
  if (!/^\d{1,4}([+]\d{1,4}){1,2}$|^\d{1,4}[-×]\d{1,4}$/.test(plain)) return null;
  const numbers = plain.split(/[+×-]/).map(Number);
  if (numbers.some((number) => number === 0)) return null;
  if (plain.includes('+')) return { mode: 'plus', numbers };
  if (plain.includes('-')) return numbers[0] >= numbers[1] ? { mode: 'minus', numbers } : null;
  const [factor, number] = numbers.sort((a, b) => a - b);
  return factor >= 2 && factor <= 9 ? { mode: 'times', numbers: [number, factor] } : null;
}
