// The rules of the robot's world: moving, solving and inventing maps. Pure functions.
import type { Rng } from '@zero1/core';

export const DIRECTIONS = ['up', 'right', 'down', 'left'] as const;
export type Direction = (typeof DIRECTIONS)[number];
export interface Cell {
  x: number;
  y: number;
}

export interface RobotMap {
  cols: number;
  rows: number;
  start: Cell & { dir: Direction };
  goal: Cell;
  walls: Cell[];
  /** Things to pick up on the way. All of them are needed. */
  items: Cell[];
}

/** With arrows the robot simply goes that way. With turns it has a front, like a real robot. */
export const ARROW_COMMANDS = ['go-up', 'go-down', 'go-left', 'go-right'] as const;
export const TURN_COMMANDS = ['forward', 'turn-left', 'turn-right'] as const;
export type Command = (typeof ARROW_COMMANDS)[number] | (typeof TURN_COMMANDS)[number];
export type Control = 'arrows' | 'turns';
export type Block = { type: Command } | { type: 'repeat'; times: number; body: Block[] };

export interface Step {
  /** Which block runs: its position in the program, and inside a repeat its position there. */
  path: number[];
  command: Command;
  x: number;
  y: number;
  dir: Direction;
  /** The robot stays where it is when it bumps into something. */
  bump: boolean;
  /** Index of the thing picked up by this step. */
  item: number | null;
}
export interface Run {
  steps: Step[];
  success: boolean;
  /** Reached the goal but forgot things on the way. */
  incomplete: boolean;
}

const DELTA: Record<Direction, Cell> = { up: { x: 0, y: -1 }, right: { x: 1, y: 0 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 } };
const ARROW_DIRECTION: Record<(typeof ARROW_COMMANDS)[number], Direction> = { 'go-up': 'up', 'go-down': 'down', 'go-left': 'left', 'go-right': 'right' };
const MAX_STEPS = 300;

export const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
export const isInside = (map: Pick<RobotMap, 'cols' | 'rows'>, { x, y }: Cell) => x >= 0 && y >= 0 && x < map.cols && y < map.rows;
/** The tile in front of somebody who stands here and looks that way. It may lie outside the map. */
export const ahead = ({ x, y }: Cell, dir: Direction): Cell => ({ x: x + DELTA[dir].x, y: y + DELTA[dir].y });
export const isFree = (map: RobotMap, cell: Cell) => isInside(map, cell) && !map.walls.some((wall) => same(wall, cell));
export const turn = (dir: Direction, by: 1 | -1) => DIRECTIONS[(DIRECTIONS.indexOf(dir) + by + 4) % 4];

export interface State extends Cell {
  dir: Direction;
}
export function apply(map: RobotMap, state: State, command: Command): State & { bump: boolean } {
  if (command === 'turn-left') return { ...state, dir: turn(state.dir, -1), bump: false };
  if (command === 'turn-right') return { ...state, dir: turn(state.dir, 1), bump: false };
  const dir = command === 'forward' ? state.dir : ARROW_DIRECTION[command];
  const next = { x: state.x + DELTA[dir].x, y: state.y + DELTA[dir].y };
  return isFree(map, next) ? { ...next, dir, bump: false } : { ...state, dir, bump: true };
}

/** Commands in the order they run, with the blocks they belong to. */
export function flatten(program: Block[], prefix: number[] = []): { command: Command; path: number[] }[] {
  const out: { command: Command; path: number[] }[] = [];
  program.forEach((block, index) => {
    const path = [...prefix, index];
    if (block.type !== 'repeat') out.push({ command: block.type, path });
    else for (let time = 0; time < block.times && out.length < MAX_STEPS; time++) out.push(...flatten(block.body, path));
  });
  return out.slice(0, MAX_STEPS);
}

/** Runs a program until it reaches the goal or ends. Bumping stops it, so children see where it went wrong. */
export function runProgram(map: RobotMap, program: Block[]): Run {
  const steps: Step[] = [];
  // Whatever lies where the robot starts is already in its hands, as in `solve`.
  const left = new Set([...map.items.keys()].filter((index) => !same(map.items[index], map.start)));
  let state: State = { ...map.start };
  for (const { command, path } of flatten(program)) {
    const { bump, ...next } = apply(map, state, command);
    state = next;
    const found = map.items.findIndex((item, index) => left.has(index) && same(item, state));
    if (found >= 0) left.delete(found);
    steps.push({ path, command, ...state, bump, item: found >= 0 ? found : null });
    if (bump) return { steps, success: false, incomplete: false };
    if (same(state, map.goal) && left.size === 0) return { steps, success: true, incomplete: false };
  }
  return { steps, success: false, incomplete: same(state, map.goal) && left.size > 0 };
}

/** The robot somewhere on its way, with every last step that brings it there as quickly as possible. */
interface Moment extends State {
  /** What it has picked up, one bit for each item. */
  taken: number;
  steps: number;
  from: { before: Moment; command: Command }[];
}

/** Finds all the shortest ways at once. Returns the moments in which they arrive. */
function search(map: RobotMap, control: Control): Moment[] {
  const commands: readonly Command[] = control === 'arrows' ? ARROW_COMMANDS : TURN_COMMANDS;
  const all = 2 ** map.items.length - 1;
  const pickUp = (cell: Cell, taken: number) => map.items.reduce((sum, item, index) => (same(item, cell) ? sum | (1 << index) : sum), taken);
  // With arrows the direction the robot looks in makes no difference.
  const key = ({ x, y, dir, taken }: Moment) => `${x},${y},${control === 'arrows' ? '' : dir},${taken}`;
  const first: Moment = { ...map.start, taken: pickUp(map.start, 0), steps: 0, from: [] };
  const seen = new Map([[key(first), first]]);
  const queue = [first];
  const arrived: Moment[] = [];
  // The queue grows while it is read.
  for (const moment of queue) {
    if (arrived.length > 0 && moment.steps > arrived[0].steps) break;
    if (same(moment, map.goal) && moment.taken === all) arrived.push(moment);
    if (arrived.length > 0) continue;
    for (const command of commands) {
      const { bump, ...state } = apply(map, moment, command);
      if (bump) continue;
      const next: Moment = { ...state, taken: pickUp(state, moment.taken), steps: moment.steps + 1, from: [{ before: moment, command }] };
      const known = seen.get(key(next));
      if (known?.steps === next.steps) known.from.push(...next.from);
      if (known) continue;
      seen.set(key(next), next);
      queue.push(next);
    }
  }
  return arrived;
}

function* waysTo({ from }: Moment): Generator<Command[]> {
  if (from.length === 0) yield [];
  for (const { before, command } of from) for (const way of waysTo(before)) yield [...way, command];
}

/** The shortest way that solves the map, or null when there is none. */
export function solve(map: RobotMap, control: Control): Command[] | null {
  const [arrival] = search(map, control);
  return arrival ? waysTo(arrival).next().value! : null;
}

/** Of all the shortest ways the first one that is good, or any of them when none is. */
export function solveNicely(map: RobotMap, control: Control, isGood: (way: Command[]) => boolean): Command[] | null {
  let compared = 0;
  for (const arrival of search(map, control)) {
    for (const way of waysTo(arrival)) {
      if (isGood(way)) return way;
      if (++compared === MANY) break;
    }
  }
  return solve(map, control);
}

/** So many ways of the same length are compared. An empty map of the largest size has a few more. */
const MANY = 600;

/** The same as a program with repeats. Of all the shortest ways this is the one with the fewest blocks, for example stairs instead of a corner. */
export function solveWithRepeats(map: RobotMap, control: Control): Block[] | null {
  let best: Block[] | null = null;
  let compared = 0;
  for (const arrival of search(map, control)) {
    for (const way of waysTo(arrival)) {
      const program = writeWay(way);
      if (!best || countBlocks(program) < countBlocks(best)) best = program;
      if (++compared === MANY) return best;
    }
  }
  return best;
}

/** Writes a list of commands with as few blocks as possible by finding repetitions. */
export function withRepeats(commands: Command[]): Block[] {
  const best: Block[][] = [[]];
  for (let end = 1; end <= commands.length; end++) {
    let shortest: Block[] = [...best[end - 1], { type: commands[end - 1] }];
    for (let size = 1; size <= end / 2; size++) {
      const body = commands.slice(end - size, end);
      let times = 1;
      while (end - size * (times + 1) >= 0 && commands.slice(end - size * (times + 1), end - size * times).every((command, i) => command === body[i])) {
        times += 1;
        const candidate: Block[] = [...best[end - size * times], { type: 'repeat', times, body: body.map((type) => ({ type })) }];
        if (countBlocks(candidate) < countBlocks(shortest)) shortest = candidate;
      }
    }
    best[end] = shortest;
  }
  return best[commands.length];
}

/**
 * A whole way as a program. One turn more at its end does no harm, because the robot has arrived before it,
 * and it may close a ring: around some rocks it goes three times "forward, forward, turn".
 */
function writeWay(way: Command[]): Block[] {
  const programs = [way, ...(way.includes('forward') ? (['turn-left', 'turn-right'] as const).map((turn): Command[] => [...way, turn]) : [])].map(withRepeats);
  return programs.reduce((best, program) => (countBlocks(program) < countBlocks(best) ? program : best));
}

export const countBlocks = (program: Block[]): number => program.reduce((sum, block) => sum + 1 + (block.type === 'repeat' ? countBlocks(block.body) : 0), 0);

export interface MapWish {
  cols: number;
  rows: number;
  walls: number;
  items: number;
  control: Control;
  /** Prefer ways that repeat themselves, so a loop is worth it. */
  repeating: boolean;
}

/** Walks through an empty map. Returns false for a step that leaves it or crosses the way. */
const walker = (way: Cell[], { cols, rows }: MapWish) => (dir: Direction) => {
  const last = way.at(-1)!;
  const next = { x: last.x + DELTA[dir].x, y: last.y + DELTA[dir].y };
  if (next.x < 0 || next.y < 0 || next.x >= cols || next.y >= rows || way.some((cell) => same(cell, next))) return false;
  way.push(next);
  return true;
};
const anywhere = (rng: Rng, { cols, rows }: MapWish): Cell => ({ x: rng.int(0, cols - 1), y: rng.int(0, rows - 1) });

/** A random way through an empty map. */
function randomWay(rng: Rng, wish: MapWish): Cell[] | null {
  const { cols, rows } = wish;
  const way = [anywhere(rng, wish)];
  const go = walker(way, wish);
  const length = rng.int(Math.max(2, Math.floor((cols + rows) / 2)), cols + rows - 1);
  let dir = rng.pick(DIRECTIONS);
  for (let tries = 0; way.length <= length && tries < 40; tries++) {
    if (rng.next() < 0.45) dir = rng.pick(DIRECTIONS);
    if (!go(dir)) dir = rng.pick(DIRECTIONS);
  }
  return way.length > 2 ? way : null;
}

const times = <T>(count: number, ...items: T[]): T[] => Array.from({ length: count }, () => items).flat();
/** A way that repeats itself: stairs with high or flat steps, a corner, a corridor, or a walk around some rocks. */
function repeatingWay(rng: Rng, wish: MapWish): Cell[] | null {
  const ahead = rng.pick(DIRECTIONS);
  const aside = turn(ahead, rng.pick([1, -1]));
  const back = turn(turn(ahead, 1), 1);
  const side = rng.int(2, 3);
  const stairs = times(rng.int(2, 4), ahead, aside);
  const flatStairs = times(rng.int(2, 3), ahead, ahead, aside);
  const corner = [...times(rng.int(3, 4), ahead), ...times(rng.int(3, 4), aside)];
  const corridor = times(rng.int(3, 5), ahead);
  const around = [...times(side, ahead), ...times(side, aside), ...times(side, back)];
  const moves = rng.pick([stairs, stairs, flatStairs, flatStairs, corner, corridor, ...(wish.control === 'turns' ? [around, around] : [])]);
  for (let tries = 0; tries < 20; tries++) {
    const way = [anywhere(rng, wish)];
    if (moves.every(walker(way, wish))) return way;
  }
  return null;
}

const directionTo = (from: Cell, to: Cell): Direction => DIRECTIONS.find((dir) => from.x + DELTA[dir].x === to.x && from.y + DELTA[dir].y === to.y)!;

/**
 * Rocks for a way that repeats itself. As long as another way is shorter, a rock goes where that one leaves it.
 * Mostly this is straight behind a corner, so the rocks also show where to turn. Null: that takes too many of them.
 */
function closeShortCuts(map: RobotMap, way: Cell[], control: Control, most: number): Cell[] | null {
  const moves = way.slice(1).map((cell, i) => directionTo(way[i], cell));
  const length = moves.length + (control === 'turns' ? moves.filter((dir, i) => i > 0 && dir !== moves[i - 1]).length : 0);
  const walls: Cell[] = [];
  for (;;) {
    const shortest = solve({ ...map, walls }, control)!;
    if (shortest.length >= length) return walls;
    const exit = runProgram({ ...map, walls }, shortest.map((type) => ({ type }))).steps.find((step) => !way.some((cell) => same(cell, step)));
    if (!exit || walls.length === most) return null;
    walls.push({ x: exit.x, y: exit.y });
  }
}

/** Invents a map that can always be solved. */
export function inventMap(rng: Rng, wish: MapWish): RobotMap {
  const { cols, rows, control, repeating } = wish;
  for (let attempt = 0; attempt < 60; attempt++) {
    const way = repeating ? repeatingWay(rng, wish) : randomWay(rng, wish);
    if (!way) continue;
    const open: RobotMap = { cols, rows, start: { ...way[0], dir: directionTo(way[0], way[1]) }, goal: way.at(-1)!, walls: [], items: rng.sample(way.slice(1, -1), wish.items) };
    const needed = repeating ? closeShortCuts(open, way, control, wish.walls) : [];
    if (!needed) continue;
    const elsewhere: Cell[] = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (![...way, ...needed].some((cell) => same(cell, { x, y }))) elsewhere.push({ x, y });
    const map = { ...open, walls: [...needed, ...rng.sample(elsewhere, wish.walls - needed.length)] };
    const solution = solve(map, control);
    // Two or more different decisions, otherwise there is nothing to think about.
    if (!solution || solution.length < 2) continue;
    if (repeating && countBlocks(solveWithRepeats(map, control)!) >= solution.length) continue;
    // Rocks beside the way are only decoration. At least one should stand in it, unless the map is about
    // repeating steps. After many tries any map is welcome.
    if (map.walls.length > 0 && !repeating && attempt < 45 && solve(open, control)!.length === solution.length) continue;
    return map;
  }
  // A plain corridor always works, even for unusual sizes.
  const y = Math.floor(rows / 2);
  return { cols, rows, start: { x: 0, y, dir: 'right' }, goal: { x: cols - 1, y }, walls: [], items: [] };
}

/** Every way to put exactly one mistake into a program, also inside repeats. */
function mistakesIn(program: Block[]): Block[][] {
  const swaps: Record<Command, Command[]> = {
    forward: ['turn-left', 'turn-right'],
    'turn-left': ['turn-right', 'forward'],
    'turn-right': ['turn-left', 'forward'],
    'go-up': ['go-down', 'go-left', 'go-right'],
    'go-down': ['go-up', 'go-left', 'go-right'],
    'go-left': ['go-right', 'go-up', 'go-down'],
    'go-right': ['go-left', 'go-up', 'go-down'],
  };
  return program.flatMap((block, index): Block[][] => {
    const replace = (other: Block) => program.map((entry, i) => (i === index ? other : entry));
    const without = program.length > 1 ? [program.filter((_, i) => i !== index)] : [];
    if (block.type !== 'repeat') return [...swaps[block.type].map((type) => replace({ type })), ...without];
    const times = [block.times - 1, block.times + 1].filter((n) => n >= 2);
    return [...times.map((n) => replace({ ...block, times: n })), ...mistakesIn(block.body).map((body) => replace({ ...block, body }))];
  });
}

/** Puts one mistake into a working program. The result never solves the map. */
export function breakProgram(rng: Rng, map: RobotMap, program: Block[]): Block[] {
  return rng.shuffle(mistakesIn(program)).find((candidate) => !runProgram(map, candidate).success) ?? program.slice(0, 1);
}
