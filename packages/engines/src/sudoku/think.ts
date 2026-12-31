// The rules, and how somebody finds the next square by thinking. Signs are the numbers 1 to `size`, and 0 is
// a gap. A set of signs is a number with one bit for each of them.

export type Operation = 'plus' | 'minus' | 'times';

/** Squares that make a number together. Two squares with a minus: the bigger one less the smaller one. */
export interface Cage {
  cells: number[];
  operation: Operation;
  total: number;
}

export interface Puzzle {
  size: number;
  /** Row by row. */
  given: number[];
  solution: number[];
  /** With cages there are no blocks. */
  cages: Cage[];
}

export type UnitKind = 'row' | 'column' | 'block';
export interface Unit {
  kind: UnitKind;
  cells: number[];
}

/** Width and height of a block. */
export const BLOCKS: Record<number, [width: number, height: number]> = { 4: [2, 2], 6: [3, 2], 9: [3, 3] };

const count = (length: number) => Array.from({ length }, (_, i) => i);

interface Board {
  units: Unit[];
  /** The units of every square. */
  of: Unit[][];
  /** The squares that must differ from it. */
  peers: number[][];
}
const boards = new Map<string, Board>();

/** Every row, column and block of a board. */
export function boardOf({ size, cages }: Pick<Puzzle, 'size' | 'cages'>): Board {
  const blocks = cages.length === 0 ? BLOCKS[size] : undefined;
  const key = `${size}${blocks ? 'b' : ''}`;
  let board = boards.get(key);
  if (!board) {
    const units: Unit[] = [
      ...count(size).map((y): Unit => ({ kind: 'row', cells: count(size).map((x) => y * size + x) })),
      ...count(size).map((x): Unit => ({ kind: 'column', cells: count(size).map((y) => y * size + x) })),
    ];
    if (blocks) {
      const [w, h] = blocks;
      for (let y = 0; y < size; y += h) for (let x = 0; x < size; x += w) units.push({ kind: 'block', cells: count(size).map((i) => (y + Math.floor(i / w)) * size + x + (i % w)) });
    }
    const of = count(size * size).map((cell) => units.filter(({ cells }) => cells.includes(cell)));
    const peers = of.map((mine, cell) => [...new Set(mine.flatMap(({ cells }) => cells))].filter((other) => other !== cell));
    board = { units, of, peers };
    boards.set(key, board);
  }
  return board;
}

const bitOf = (sign: number) => 1 << (sign - 1);
const isOne = (set: number) => set !== 0 && (set & (set - 1)) === 0;
const signOf = (set: number) => 32 - Math.clz32(set);

/** What the numbers of a cage make. */
export function calculate(operation: Operation, numbers: number[]): number {
  if (operation === 'plus') return numbers.reduce((a, b) => a + b, 0);
  if (operation === 'times') return numbers.reduce((a, b) => a * b, 1);
  return Math.abs(numbers[0] - numbers[1]);
}

/** Leaves only signs with which the cage can still come out right. */
function narrow({ cells, operation, total }: Cage, board: number[], sets: number[], size: number) {
  const seen = cells.map(() => 0);
  const chosen: number[] = [];
  const mustDiffer = (a: number, b: number) => a % size === b % size || Math.floor(a / size) === Math.floor(b / size);
  const go = (at: number) => {
    if (at === cells.length) {
      if (calculate(operation, chosen) === total) chosen.forEach((sign, i) => (seen[i] |= bitOf(sign)));
      return;
    }
    const cell = cells[at];
    const set = board[cell] ? bitOf(board[cell]) : sets[cell];
    for (let sign = 1; sign <= size; sign++) {
      if (!(set & bitOf(sign)) || chosen.some((other, i) => other === sign && mustDiffer(cells[i], cell))) continue;
      chosen[at] = sign;
      go(at + 1);
      chosen.length = at;
    }
  };
  go(0);
  cells.forEach((cell, i) => {
    if (!board[cell]) sets[cell] &= seen[i];
  });
}

/** For every gap the signs that are still possible at first sight. */
export function possibleSigns(puzzle: Puzzle, cells: number[]): number[] {
  const { size, cages } = puzzle;
  const { peers } = boardOf(puzzle);
  const all = (1 << size) - 1;
  const sets = cells.map((sign, cell) => (sign ? 0 : peers[cell].reduce((set, peer) => (cells[peer] ? set & ~bitOf(cells[peer]) : set), all)));
  for (const cage of cages) narrow(cage, cells, sets, size);
  return sets;
}

export interface Step {
  cell: number;
  sign: number;
  /** `one`: only one sign fits into this square. `place`: the sign has only one place in the unit. */
  why: 'one' | 'place';
  /** What to look at: rows, columns, blocks, and a cage when its number says something. */
  units: Unit[];
  cage: Cage | null;
}

/** The rows, columns and blocks that rule out all other signs, as few as possible. Null: together they do not. */
function reasons(puzzle: Puzzle, cells: number[], cell: number): Unit[] | null {
  const mine = boardOf(puzzle).of[cell];
  const signsIn = (units: Unit[]) => new Set(units.flatMap((unit) => unit.cells.map((one) => cells[one]).filter(Boolean))).size;
  const alone = mine.map((unit) => [unit]);
  const pairs = mine.flatMap((unit, i) => mine.slice(i + 1).map((other) => [unit, other]));
  return [...alone, ...pairs, mine].find((units) => signsIn(units) === puzzle.size - 1) ?? null;
}

/** The square that is easiest to find now. Null when it takes more than a look, or nothing is missing. */
export function nextStep(puzzle: Puzzle, cells: number[], hidden = true): Step | null {
  const sets = possibleSigns(puzzle, cells);
  const { units, of } = boardOf(puzzle);
  const cageOf = (cell: number) => puzzle.cages.find((cage) => cage.cells.includes(cell)) ?? null;
  // The fewer gaps there are around a square, the easier it is to see.
  let best: Step | null = null;
  let least = Infinity;
  sets.forEach((set, cell) => {
    if (cells[cell] || !isOne(set)) return;
    const cage = cageOf(cell);
    const isLastInCage = cage !== null && cage.cells.every((one) => one === cell || cells[one]);
    const plain = reasons(puzzle, cells, cell);
    // The last square of a cage is a calculation. Otherwise its number only helps when the rows are not enough.
    const reason = plain ?? (isLastInCage ? [] : of[cell]);
    const effort = (plain ? plain.length * 100 : isLastInCage ? 120 : 400) + reason.reduce((sum, unit) => sum + unit.cells.filter((one) => !cells[one]).length, 0);
    if (effort < least) [best, least] = [{ cell, sign: signOf(set), why: 'one', units: reason, cage: plain ? null : cage }, effort];
  });
  if (best || !hidden) return best;
  for (const unit of units) {
    for (let sign = 1; sign <= puzzle.size; sign++) {
      if (unit.cells.some((cell) => cells[cell] === sign)) continue;
      const places = unit.cells.filter((cell) => sets[cell] & bitOf(sign));
      if (places.length === 1) return { cell: places[0], sign, why: 'place', units: [unit], cage: cageOf(places[0]) };
    }
  }
  return null;
}

/** Whether simple thinking is enough, from one square to the next. Then there is only one solution, too. */
export function isThinkable(puzzle: Puzzle, hidden: boolean): boolean {
  const cells = [...puzzle.given];
  const { units } = boardOf(puzzle);
  for (;;) {
    const sets = possibleSigns(puzzle, cells);
    const cell = sets.findIndex((set, i) => !cells[i] && isOne(set));
    if (cell >= 0) {
      cells[cell] = signOf(sets[cell]);
      continue;
    }
    if (!cells.includes(0)) return true;
    if (!hidden || !units.some((unit) => placeOne(unit, cells, sets, puzzle.size))) return false;
  }
}

function placeOne(unit: Unit, cells: number[], sets: number[], size: number): boolean {
  for (let sign = 1; sign <= size; sign++) {
    if (unit.cells.some((cell) => cells[cell] === sign)) continue;
    const places = unit.cells.filter((cell) => sets[cell] & bitOf(sign));
    if (places.length !== 1) continue;
    cells[places[0]] = sign;
    return true;
  }
  return false;
}

/** What is against a sign in a square: the same sign that it can see, or a cage that does not come out right. */
export function clashes(puzzle: Puzzle, cells: number[], cell: number, sign: number): { twins: number[]; cage: Cage | null } {
  const twins = boardOf(puzzle).peers[cell].filter((peer) => cells[peer] === sign);
  const cage = puzzle.cages.find((one) => one.cells.includes(cell));
  const numbers = cage?.cells.map((one) => (one === cell ? sign : cells[one])) ?? [];
  const isBroken = cage !== undefined && !numbers.includes(0) && calculate(cage.operation, numbers) !== cage.total;
  return { twins, cage: isBroken ? cage : null };
}
