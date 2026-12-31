// From the signs of a board to places, walls and holes, and the way through them. Measured in places:
// 0.5, 0.5 is the middle of the first one. Nothing here knows how a board lies on the screen.

export interface Point {
  x: number;
  y: number;
}
/** A straight wall, as thick as `WALL`. */
export interface Wall {
  from: Point;
  to: Point;
}
export interface Slope extends Point {
  /** Where the ball rolls faster, as a step of one place. */
  down: Point;
}
/** Water, one place wide. The bridge stops at every place of it. */
export interface Water extends Point {
  length: number;
  along: 'x' | 'y';
}
export interface Board {
  cols: number;
  rows: number;
  start: Point;
  goal: Point;
  walls: Wall[];
  gate: Wall | null;
  opener: Point | null;
  holes: Point[];
  flags: Point[];
  /** Room for numbers, in reading order. */
  spots: Point[];
  slopes: Slope[];
  waters: Water[];
}

export const BALL = 0.25;
/** Half as thick as a wall. */
export const WALL = 0.1;
/** The ball falls when its middle is over this. */
export const HOLE = 0.3;

const DOWN: Record<string, Point> = { '<': { x: -1, y: 0 }, '>': { x: 1, y: 0 }, '^': { x: 0, y: -1 }, v: { x: 0, y: 1 } };

export function readBoard(lines: readonly string[]): Board {
  const cols = (lines[0]!.length + 1) / 2;
  const rows = (lines.length + 1) / 2;
  const sign = (col: number, line: number) => lines[line]?.[col] ?? ' ';
  const signs = lines.flatMap((text, line) => [...text].map((char, col) => ({ char, col, line, at: { x: (col + 1) / 2, y: (line + 1) / 2 } })));
  const all = (char: string) => signs.filter((entry) => entry.char === char).map(({ at }) => at);
  const upright = (col: number, line: number): Wall => ({ from: { x: (col + 1) / 2, y: line / 2 }, to: { x: (col + 1) / 2, y: line / 2 + 1 } });
  const level = (col: number, line: number): Wall => ({ from: { x: col / 2, y: (line + 1) / 2 }, to: { x: col / 2 + 1, y: (line + 1) / 2 } });

  const walls: Wall[] = [];
  for (const { char, col, line } of signs) {
    // Neighbours in a row are one long wall. It begins where nothing stands before it.
    if (char === '|' && sign(col, line - 2) !== '|') {
      let end = line;
      while (sign(col, end + 2) === '|') end += 2;
      walls.push({ from: upright(col, line).from, to: upright(col, end).to });
    }
    if (char === '-' && col % 2 === 0 && sign(col - 2, line) !== '-') {
      let end = col;
      while (sign(end + 2, line) === '-') end += 2;
      walls.push({ from: level(col, line).from, to: level(end, line).to });
    }
  }
  const gate = signs.find(({ char }) => char === 'G');
  const waters = signs
    .filter(({ char, col, line }) => char === '~' && sign(col - 2, line) !== '~' && sign(col, line - 2) !== '~')
    .map(({ col, line, at }): Water => {
      const along = sign(col + 2, line) === '~' ? 'x' : 'y';
      let length = 1;
      while (sign(col + (along === 'x' ? 2 * length : 0), line + (along === 'y' ? 2 * length : 0)) === '~') length++;
      return { ...at, length, along };
    });
  return {
    cols, rows, walls, waters,
    start: all('S')[0]!,
    goal: all('F')[0]!,
    gate: gate ? (gate.col % 2 === 1 ? upright(gate.col, gate.line) : level(gate.col, gate.line)) : null,
    opener: all('s')[0] ?? null,
    holes: all('o'),
    flags: all('f'),
    spots: all('*'),
    slopes: signs.filter(({ char }) => char in DOWN).map(({ char, at }) => ({ ...at, down: DOWN[char]! })),
  };
}

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** Slopes that follow each other are one long ramp: its uppermost place, and how many places it has. */
export function rampsOf({ slopes }: Pick<Board, 'slopes'>): { top: Slope; length: number }[] {
  const next = ({ x, y, down }: Slope, steps: number) => slopes.find((other) => other.x === x + steps * down.x && other.y === y + steps * down.y && other.down.x === down.x && other.down.y === down.y);
  return slopes
    .filter((slope) => !next(slope, -1))
    .map((top) => {
      let length = 1;
      while (next(top, length)) length++;
      return { top, length };
    });
}

/** The middle of the place that a point lies in. */
export const placeOf = (board: Pick<Board, 'cols' | 'rows'>, { x, y }: Point): Point => ({
  x: Math.min(board.cols - 1, Math.max(0, Math.floor(x))) + 0.5,
  y: Math.min(board.rows - 1, Math.max(0, Math.floor(y))) + 0.5,
});

/** How far a point is from a straight line between two others, and where on it that is. */
export function nearest({ from, to }: Wall, { x, y }: Point): Point {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const share = Math.min(1, Math.max(0, ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy || 1)));
  return { x: from.x + share * dx, y: from.y + share * dy };
}

/** The places that the water of a board covers. The bridge stops at each of them. */
export const placesOf = ({ x, y, length, along }: Water): Point[] => Array.from({ length }, (_, i) => (along === 'x' ? { x: x + i, y } : { x, y: y + i }));

/* ---------- The way ---------- */

export interface WayOptions {
  isGateOpen: boolean;
  /** Places to keep away from, such as numbers that are not next. */
  avoid?: readonly Point[];
  /** In calm mode the bridges lie still, and only these places of the water can be crossed. */
  bridges?: readonly Point[];
}

const STEPS: readonly Point[] = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const isAmong = (list: readonly Point[], point: Point) => list.some((entry) => same(entry, point));

/** From the middle of one place to that of its neighbour: walls and holes stop the ball. */
function isOpen(board: Board, from: Point, to: Point, isGateOpen: boolean): boolean {
  if (to.x < 0 || to.y < 0 || to.x > board.cols || to.y > board.rows) return false;
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const walls = board.gate && !isGateOpen ? [...board.walls, board.gate] : board.walls;
  if (walls.some((wall) => distance(nearest(wall, middle), middle) < 0.01)) return false;
  return board.holes.every((hole) => distance(nearest({ from, to }, hole), hole) > HOLE + 0.1);
}

/** What the next step costs: a way past fewer holes and not up a slope is worth a little detour. */
function costOf(board: Board, from: Point, to: Point): number {
  const slope = board.slopes.find((entry) => same(entry, to));
  const isUphill = slope !== undefined && slope.down.x * (to.x - from.x) + slope.down.y * (to.y - from.y) < 0;
  const isWet = board.waters.some((water) => isAmong(placesOf(water), to));
  return 1 + (isUphill ? 1.5 : 0) + (isWet ? 2 : 0) + 0.25 * board.holes.filter((hole) => distance(hole, to) < 1.1).length;
}

/** The best way from one place to another, both included, or null. */
export function wayTo(board: Board, start: Point, end: Point, { isGateOpen, avoid = [], bridges }: WayOptions): Point[] | null {
  const from = placeOf(board, start);
  const wet = board.waters.flatMap(placesOf);
  const isWet = (point: Point) => isAmong(wet, point);
  const key = ({ x, y }: Point) => `${x},${y}`;
  const open = [{ at: from, cost: 0, way: [from] }];
  const done = new Set<string>();
  while (open.length > 0) {
    open.sort((a, b) => a.cost - b.cost);
    const { at, cost, way } = open.shift()!;
    if (same(at, end)) return way;
    if (done.has(key(at))) continue;
    done.add(key(at));
    for (const step of STEPS) {
      const next = { x: at.x + step.x, y: at.y + step.y };
      if (done.has(key(next)) || !isOpen(board, at, next, isGateOpen)) continue;
      if (!same(next, end) && isAmong(avoid, next)) continue;
      // The bridge is crossed, not ridden: nobody has to wait on it.
      if (isWet(next) && (isWet(at) || (bridges && !isAmong(bridges, next)))) continue;
      open.push({ at: next, cost: cost + costOf(board, at, next), way: [...way, next] });
    }
  }
  return null;
}
