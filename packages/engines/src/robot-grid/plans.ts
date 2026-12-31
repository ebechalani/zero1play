// The rounds of the games in which orders are followed, or put on a wheel. Writing programs has its plan in `logic.ts`.
import { forLevel, type PlanContext } from '@zero1/core';
import type { RobotConfig, RobotRound } from './logic.ts';
import { inventOrders, ordersFor, type Orders } from './orders.ts';
import { answersFor, inventWheel, ordersOf, type InventedWheel, type WheelTask } from './wheel.ts';
import { ARROW_COMMANDS, TURN_COMMANDS, type Control, type RobotMap } from './world.ts';

/** Who walks, where to, and what is in the way. */
type Look = Pick<RobotRound, 'robotId' | 'goalId' | 'itemId' | 'wallIds'>;

/** From the shortest to the longest over all rounds. The last one is always the longest. */
const growing = (from: number, to: number, index: number, count: number) => Math.min(to, Math.ceil(from + ((to - from) * index) / Math.max(1, count - 1)));

/** Tries again until something new comes, but not for ever: small maps have few ways. */
function fresh<T>(seen: Set<string>, invent: () => T, name: (made: T) => string): T {
  for (let tries = 1; ; tries++) {
    const made = invent();
    if (seen.has(name(made)) && tries < 16) continue;
    seen.add(name(made));
    return made;
  }
}

export function planOrders(config: RobotConfig, { rng, rules, difficulty }: PlanContext, look: Look): RobotRound[] {
  const control: Control = config.mode === 'read' ? 'arrows' : 'turns';
  const level = forLevel(config.levels, difficulty);
  const drawn = config.maps.filter((map) => map.level === difficulty).flatMap((map) => ordersFor(map, control) ?? []);
  const count = rules.rounds ?? (drawn.length > 0 ? drawn.length : level.rounds);
  const seen = new Set<string>();
  const least = Math.max(2, Math.round(level.orders * 0.55));
  const invent = (_: unknown, index: number): Orders =>
    fresh(seen, () => inventOrders(rng, { ...level, control, length: growing(least, level.orders, index, count) }), ({ orders }) => orders.join());
  const tasks = drawn.length > 0 ? drawn.slice(0, count) : Array.from({ length: count }, invent);
  return tasks.map(({ map, orders }) => ({
    ...look,
    map,
    control,
    commands: [...(control === 'arrows' ? ARROW_COMMANDS : TURN_COMMANDS)],
    repeat: false,
    starter: [],
    solution: orders.map((type) => ({ type })),
    maxBlocks: orders.length,
    answer: level.answer,
  }));
}

/** With a drawn map and this level: what has to be done. The number of rounds is that of the shortest answer. */
function taskFor(level: RobotConfig['levels'][1], map: RobotMap): InventedWheel | null {
  const control = wheelControl(level);
  const task: WheelTask = { map, size: level.slots, orders: ordersOf(control, level.turning), turning: level.turning === 'until' ? 'until' : 'set', given: null };
  const answer = answersFor(task).next();
  return answer.done ? null : { map, answer: answer.value };
}
/** Whoever looks at a stone has a front. */
export const wheelControl = ({ control, turning }: RobotConfig['levels'][1]): Control => (turning === 'until' ? 'turns' : control);
export const isPossibleWheel = (level: RobotConfig['levels'][1], map: RobotMap) => taskFor(level, map) !== null;

export function planWheels(config: RobotConfig, { rng, rules, difficulty }: PlanContext, look: Look): RobotRound[] {
  const level = forLevel(config.levels, difficulty);
  const { turning, slots, cols, rows, walls } = level;
  const control = wheelControl(level);
  const drawn = config.maps.filter((map) => map.level === difficulty).flatMap((map) => taskFor(level, map) ?? []);
  const count = rules.rounds ?? (drawn.length > 0 ? drawn.length : level.rounds);
  // A question about a stone needs another order beside it.
  const least = Math.min(slots, Math.max(turning === 'until' ? 2 : 1, slots - 2));
  const seen = new Set<string>();
  const invent = (_: unknown, index: number): InventedWheel =>
    fresh(seen, () => inventWheel(rng, { cols, rows, walls, control, turning, size: growing(least, slots, index, count) }), ({ answer }) => answer.slots.join());
  const tasks = drawn.length > 0 ? drawn.slice(0, count) : Array.from({ length: count }, invent);
  return tasks.map(({ map, answer }) => ({
    ...look,
    map,
    control,
    commands: [...(control === 'arrows' ? ARROW_COMMANDS : TURN_COMMANDS)],
    repeat: false,
    starter: [],
    solution: [],
    maxBlocks: answer.slots.length,
    wheel: { ...answer, turning, orders: ordersOf(control, turning) },
  }));
}
