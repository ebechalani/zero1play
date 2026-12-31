// A wheel that goes round with a few orders on it: the smallest program with a loop. Pure functions.
import type { Rng } from '@zero1/core';
import { ahead, apply, ARROW_COMMANDS, DIRECTIONS, isFree, isInside, same, solve, TURN_COMMANDS, type Cell, type Command, type Control, type Direction, type RobotMap, type State } from './world.ts';

/** These two only do something when a stone is right in front of the robot. */
export const STONE_ORDERS = ['stone-left', 'stone-right'] as const;
export type StoneOrder = (typeof STONE_ORDERS)[number];
export type WheelOrder = Command | StoneOrder;
export type Slots = readonly (WheelOrder | null)[];

/** How often the wheel goes round: a number that is given, a number that the child sets, or until the robot has arrived. */
export const TURNINGS = ['given', 'set', 'until'] as const;
export type Turning = (typeof TURNINGS)[number];
/** The numbers that a child can set. */
export const ROUNDS = { min: 2, max: 9 } as const;

export const isStoneOrder = (order: string): order is StoneOrder => order === 'stone-left' || order === 'stone-right';
export const turningCommand = (order: StoneOrder): Command => (order === 'stone-left' ? 'turn-left' : 'turn-right');

export interface WheelStep extends State {
  /** Which place on the wheel runs, and in which round, counted from 1. */
  slot: number;
  round: number;
  order: WheelOrder;
  /** False when there was no stone, so nothing had to be done. */
  acts: boolean;
  bump: boolean;
  item: number | null;
}
export interface WheelRun {
  steps: WheelStep[];
  success: boolean;
  /** It stands on the goal, but something on the way was forgotten. */
  incomplete: boolean;
  /** The wheel would go round for ever, because the robot is where it was before. */
  endless: boolean;
}

/** Lets the wheel turn. With a number the robot has to stand on the goal when the wheel stops. Without one it stops as soon as he is there. */
export function runWheel(map: RobotMap, slots: Slots, times: number | null): WheelRun {
  const steps: WheelStep[] = [];
  const left = new Set([...map.items.keys()].filter((index) => !same(map.items[index], map.start)));
  let state: State = { ...map.start };
  const seen = new Set<string>();
  const isDone = () => same(state, map.goal) && left.size === 0;
  const end = (more: Partial<WheelRun> = {}): WheelRun => ({ steps, success: false, incomplete: false, endless: false, ...more });
  if (slots.every((order) => order === null)) return end();
  for (let round = 1; times === null || round <= times; round++) {
    const key = `${state.x},${state.y},${state.dir},${left.size}`;
    if (times === null && seen.has(key)) return end({ endless: true });
    seen.add(key);
    for (const [slot, order] of slots.entries()) {
      if (order === null) continue;
      const isStone = isStoneOrder(order);
      const front = ahead(state, state.dir);
      const acts = !isStone || (isInside(map, front) && !isFree(map, front));
      const { bump, ...next } = acts ? apply(map, state, isStone ? turningCommand(order) : order) : { ...state, bump: false };
      state = next;
      const found = map.items.findIndex((item, index) => left.has(index) && same(item, state));
      if (found >= 0) left.delete(found);
      steps.push({ ...state, slot, round, order, acts, bump, item: found >= 0 ? found : null });
      if (bump) return end();
      if (times === null && isDone()) return end({ success: true });
    }
  }
  return end({ success: isDone(), incomplete: same(state, map.goal) && left.size > 0 });
}

export const ordersOf = (control: Control, turning: Turning): WheelOrder[] =>
  turning === 'until' ? [...TURN_COMMANDS, ...STONE_ORDERS] : [...(control === 'arrows' ? ARROW_COMMANDS : TURN_COMMANDS)];

export interface WheelAnswer {
  slots: WheelOrder[];
  /** Null: until the robot has arrived. */
  times: number | null;
}

/** All ways to fill so many places, whatever they do. */
function* fillings(orders: readonly WheelOrder[], size: number): Generator<WheelOrder[]> {
  if (size === 0) yield [];
  else for (const rest of fillings(orders, size - 1)) for (const order of orders) yield [...rest, order];
}
/** The numbers of rounds that may be tried. */
const timesFor = (turning: Turning, given: number | null) =>
  turning === 'until' ? [null] : turning === 'given' ? [given] : Array.from({ length: ROUNDS.max - ROUNDS.min + 1 }, (_, i) => ROUNDS.min + i);

export interface WheelTask {
  map: RobotMap;
  /** Places on the wheel. */
  size: number;
  orders: readonly WheelOrder[];
  turning: Turning;
  /** The number of rounds, when it is given. */
  given: number | null;
}
/** Everything that leads to the goal, wheels with few orders first. */
export function* answersFor({ map, size, orders, turning, given }: WheelTask): Generator<WheelAnswer> {
  for (let count = 1; count <= size; count++) {
    for (const slots of fillings(orders, count)) {
      for (const times of timesFor(turning, given)) if (runWheel(map, slots, times).success) yield { slots, times };
    }
  }
}
const canDo = (task: WheelTask) => !answersFor(task).next().done;

/** The answer that is closest to what lies on the wheel already, so that a hint never throws away a good idea. */
export function closestAnswer(task: WheelTask, slots: Slots, times: number | null): WheelAnswer | null {
  let best: WheelAnswer | null = null;
  let bestScore = -Infinity;
  for (const answer of answersFor(task)) {
    // An order that is missing is a smaller change than another one.
    const score = slots.reduce((sum, order, i) => sum + (order === (answer.slots[i] ?? null) ? 2 : order === null ? 1 : 0), 0) + (answer.times === times ? 0.5 : 0) - answer.slots.length * 0.01;
    if (score > bestScore) [best, bestScore] = [answer, score];
  }
  return best;
}

export interface WheelWish {
  cols: number;
  rows: number;
  walls: number;
  control: Control;
  size: number;
  turning: Turning;
}
export interface InventedWheel {
  map: RobotMap;
  answer: WheelAnswer;
}

/** [forward, forward] three times is the same as [forward] six times. */
const isPeriodic = (slots: readonly WheelOrder[]) =>
  Array.from({ length: slots.length - 1 }, (_, i) => i + 1).some((size) => slots.length % size === 0 && slots.every((order, i) => order === slots[i % size]));
const moves = (order: WheelOrder) => order === 'forward' || order.startsWith('go-');
/** Turning left and right right after each other does nothing. */
const isSilly = (slots: readonly WheelOrder[]) =>
  slots.some((order, i) => {
    const next = slots[(i + 1) % slots.length];
    return [order, next].join() === 'turn-left,turn-right' || [order, next].join() === 'turn-right,turn-left' || [order, next].join() === 'go-up,go-down' || [order, next].join() === 'go-down,go-up' || [order, next].join() === 'go-left,go-right' || [order, next].join() === 'go-right,go-left';
  });

const LENGTH = { min: 3, max: 14 } as const;

/** Walks with these orders over a map that is still empty and lays the stones that they need. Null: it leads nowhere. */
function layWay(rng: Rng, wish: WheelWish, slots: readonly WheelOrder[], times: number | null): RobotMap | null {
  const { cols, rows } = wish;
  let state: State = { x: rng.int(0, cols - 1), y: rng.int(0, rows - 1), dir: rng.pick(DIRECTIONS) };
  const start = state;
  const way: Cell[] = [{ x: state.x, y: state.y }];
  const stones: Cell[] = [];
  /** Here nothing may lie, because the robot has looked and gone on. */
  const open: Cell[] = [];
  const has = (cells: Cell[], cell: Cell) => cells.some((other) => same(other, cell));
  const map = (): RobotMap => ({ cols, rows, start, goal: way.at(-1)!, walls: stones, items: [] });
  let [turned, passed] = [0, 0];
  const most = times ?? rng.int(4, 9);
  for (let round = 0; round < most; round++) {
    for (const order of slots) {
      const front = ahead(state, state.dir);
      if (isStoneOrder(order)) {
        const canLie = isInside({ cols, rows }, front) && !has(way, front) && !has(open, front) && !has(stones, front);
        if (canLie && rng.next() < 0.4) stones.push(front);
        if (has(stones, front)) {
          state = apply(map(), state, turningCommand(order));
          turned += 1;
        } else {
          open.push(front);
          passed += 1;
        }
        continue;
      }
      const { bump, ...next } = apply(map(), state, order);
      if (bump || (moves(order) && has(way, next))) return null;
      state = next;
      if (moves(order)) way.push({ x: next.x, y: next.y });
    }
  }
  if (way.length - 1 < (slots.length === 1 ? 2 : LENGTH.min) || way.length - 1 > LENGTH.max) return null;
  if (wish.turning === 'until' && (turned < 2 || passed < 1)) return null;
  const elsewhere = Array.from({ length: cols * rows }, (_, i): Cell => ({ x: i % cols, y: Math.floor(i / cols) })).filter((cell) => ![way, stones, open].some((cells) => has(cells, cell)));
  return { ...map(), walls: [...stones, ...rng.sample(elsewhere, Math.min(Math.max(0, wish.walls - stones.length), Math.floor(elsewhere.length / 2)))] };
}

/** Invents a map that needs the wheel: without it the way is longer than the places on it, and every one of them is needed. */
export function inventWheel(rng: Rng, wish: WheelWish): InventedWheel {
  const { control, turning } = wish;
  const orders = ordersOf(control, turning);
  for (let size = wish.size; size > 0; size--) {
    for (let attempt = 0; attempt < 1500; attempt++) {
      const slots = Array.from({ length: size }, () => rng.pick(orders));
      if (!slots.some(moves) || isPeriodic(slots) || isSilly(slots) || (turning === 'until' && !slots.some(isStoneOrder))) continue;
      // A wheel with few orders is more fun when it goes round often. Small maps have no room for that.
      const times = turning === 'until' ? null : rng.int(size <= 2 && attempt < 700 ? ROUNDS.min + 1 : ROUNDS.min, 5);
      const map = layWay(rng, wish, slots, times);
      if (!map || !runWheel(map, slots, times).success) continue;
      if (solve(map, control)!.length <= size) continue;
      const task: WheelTask = { map, size: size - 1, orders, turning: turning === 'given' ? 'set' : turning, given: null };
      if (canDo(task)) continue;
      // Otherwise it would work without a look at the stones.
      if (turning === 'until' && canDo({ ...task, size, orders: TURN_COMMANDS })) continue;
      return { map, answer: { slots, times } };
    }
  }
  // A plain corridor, for very unusual sizes.
  const y = Math.floor(wish.rows / 2);
  const dir: Direction = 'right';
  const map: RobotMap = { cols: wish.cols, rows: wish.rows, start: { x: 0, y, dir }, goal: { x: wish.cols - 1, y }, walls: [], items: [] };
  return { map, answer: { slots: [control === 'arrows' && turning !== 'until' ? 'go-right' : 'forward'], times: turning === 'until' ? null : wish.cols - 1 } };
}
