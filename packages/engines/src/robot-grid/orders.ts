// Rows of orders that are given, and the child is the one who follows them. Pure functions.
import type { Rng } from '@zero1/core';
import { ahead, isInside, runProgram, same, solveNicely, turn, type Cell, type Command, type Control, type Direction, type RobotMap, type Step, DIRECTIONS } from './world.ts';

/** What the child shows: every single step, the tiles of the way, or only the last one of them. */
export const ANSWERS = ['steps', 'path', 'end'] as const;
export type Answer = (typeof ANSWERS)[number];

export interface OrdersWish {
  cols: number;
  rows: number;
  walls: number;
  items: number;
  control: Control;
  /** How many orders there are in the row. */
  length: number;
}
/** The orders, and the map on which they are followed. Its goal is where they end. */
export interface Orders {
  map: RobotMap;
  orders: Command[];
}

/**
 * What a tile means for a child that touches the way tile by tile, after `done` orders: the next one, one where the way
 * has been, or another one. A way may come back to a tile, for something that lies at its side. So the next one counts first.
 */
export function onTheWay(map: RobotMap, steps: readonly Step[], done: number, cell: Cell): { is: 'next' | 'known' | 'other'; order: number } {
  const order = steps.findIndex(({ command }, i) => i >= done && !command.startsWith('turn'));
  if (order >= 0 && same(steps[order], cell)) return { is: 'next', order };
  return { is: [map.start, ...steps.slice(0, done)].some((known) => same(known, cell)) ? 'known' : 'other', order };
}

const GO: Record<Direction, Command> = { up: 'go-up', right: 'go-right', down: 'go-down', left: 'go-left' };
/** So many equal arrows in a row are easy to count, but more are not. */
const MOST_EQUAL = 3;

/** A walk at random that leaves nothing and comes to no tile twice. Null: it got stuck. */
function wander(rng: Rng, { cols, rows, control, length }: OrdersWish): { orders: Command[]; way: Cell[]; dir: Direction } | null {
  const first = rng.pick(DIRECTIONS);
  const way: Cell[] = [{ x: rng.int(0, cols - 1), y: rng.int(0, rows - 1) }];
  const orders: Command[] = [];
  let dir = first;
  const isOpen = (towards: Direction) => {
    const next = ahead(way.at(-1)!, towards);
    return isInside({ cols, rows }, next) && !way.some((cell) => same(cell, next));
  };
  while (orders.length < length) {
    const equal = orders.length >= MOST_EQUAL && orders.slice(-MOST_EQUAL).every((order) => order === orders.at(-1));
    const sides = rng.shuffle([1, -1] as const).filter((by) => isOpen(turn(dir, by)));
    // With turns the last order is a step, because after a turn nobody could see where the row ends.
    const mayTurn = sides.length > 0 && (control === 'arrows' || orders.length < length - 1);
    const isStraight = isOpen(dir) && !equal && !(mayTurn && rng.next() < 0.45);
    if (!isStraight && !mayTurn) return null;
    if (!isStraight) {
      dir = turn(dir, sides[0]);
      if (control === 'turns') orders.push(sides[0] === 1 ? 'turn-right' : 'turn-left');
    }
    if (orders.length === length) return null;
    way.push(ahead(way.at(-1)!, dir));
    orders.push(control === 'turns' ? 'forward' : GO[dir]);
  }
  return { orders, way, dir: first };
}

/** There is something to think about, and the end is not simply beside the start. */
function isInteresting({ orders, way }: { orders: Command[]; way: Cell[] }): boolean {
  const kinds = new Set(orders);
  const [from, to] = [way[0], way.at(-1)!];
  return kinds.size >= Math.min(orders.length, orders.length >= 6 ? 3 : 2) && (orders.length < 4 || Math.abs(from.x - to.x) + Math.abs(from.y - to.y) >= 2);
}

/** Invents a row of orders and the map for it. Where the wish is too long for a small map, the row gets shorter. */
export function inventOrders(rng: Rng, wish: OrdersWish): Orders {
  const { cols, rows, walls, items } = wish;
  for (let length = wish.length; ; length--) {
    for (let attempt = 0; attempt < 80; attempt++) {
      const walk = wander(rng, { ...wish, length });
      if (!walk || (attempt < 60 && !isInteresting(walk))) continue;
      const { orders, way, dir } = walk;
      const elsewhere = Array.from({ length: cols * rows }, (_, i): Cell => ({ x: i % cols, y: Math.floor(i / cols) })).filter((cell) => !way.some((other) => same(cell, other)));
      return {
        orders,
        map: { cols, rows, start: { ...way[0], dir }, goal: way.at(-1)!, walls: rng.sample(elsewhere, Math.min(walls, Math.floor(elsewhere.length / 2))), items: rng.sample(way.slice(1, -1), items) },
      };
    }
  }
}

/**
 * The orders for a map that a teacher drew: a shortest way to the goal. Whoever turns round there does it over
 * a side that lies on the map, because the child touches the tile that the robot looks at.
 */
export function ordersFor(map: RobotMap, control: Control): Orders | null {
  const looksInside = (way: Command[]) => runProgram(map, way.map((type) => ({ type }))).steps.every(({ command, x, y, dir }) => !command.startsWith('turn') || isInside(map, ahead({ x, y }, dir)));
  const orders = solveNicely(map, control, looksInside);
  return orders && orders.length > 0 ? { map, orders } : null;
}
