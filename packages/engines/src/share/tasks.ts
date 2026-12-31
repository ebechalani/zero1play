// What there is to share, with how many friends, and what each of them gets. The numbers always come
// out: friends get whole things, and what is left over is not enough for one more each.
import type { Rng } from '@zero1/core';

export const WISH_KINDS = ['more', 'twice', 'fewer'] as const;
/** One friend gets some more than the others, twice as many, or wants fewer. */
export type WishKind = (typeof WISH_KINDS)[number];

export interface Wish {
  kind: WishKind;
  /** Which friend, counted from the left. */
  friend: number;
  /** How many more or fewer. 2 for twice as many. */
  amount: number;
}

export interface Task {
  friends: number;
  /** What everybody gets who has no wish. */
  each: number;
  /** Left over at the end. Always less than there are friends. */
  rest: number;
  wish: Pick<Wish, 'kind' | 'amount'> | null;
  /** All things together. */
  count: number;
}

export interface TaskLimits {
  /** The most friends. */
  friends: number;
  /** The most things. */
  most: number;
  hasRest: boolean;
}

/** Nobody gets more than this: it is the end of the times tables, and more things on a plate could not be told apart. */
export const MOST_EACH = 12;
/** How many more or fewer somebody may want. */
const MOST_MORE = 3;
const MOST_FEWER = 2;

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** What one friend with a wish gets, when the others get `each`. */
export const wished = (each: number, wish: Task['wish']): number =>
  wish === null ? each : wish.kind === 'more' ? each + wish.amount : wish.kind === 'fewer' ? each - wish.amount : each * wish.amount;

const wishesOf = (kind: WishKind | null): Task['wish'][] => {
  if (kind === null) return [null];
  if (kind === 'twice') return [{ kind, amount: 2 }];
  return range(1, kind === 'more' ? MOST_MORE : MOST_FEWER).map((amount) => ({ kind, amount }));
};

/** Every task within the limits, for a number of friends. */
function tasksFor(friends: number, kind: WishKind | null, { most, hasRest }: TaskLimits): Task[] {
  return wishesOf(kind).flatMap((wish) =>
    range(1, MOST_EACH).flatMap((each) => {
      const own = wished(each, wish);
      if (own < 1 || own > MOST_EACH) return [];
      return range(0, hasRest ? friends - 1 : 0).flatMap((rest): Task[] => {
        const count = (friends - 1) * each + own + rest;
        return count <= most ? [{ friends, each, rest, wish, count }] : [];
      });
    }),
  );
}

/** Every task that fits, from few things to many. */
export function allTasks(kind: WishKind | null, limits: TaskLimits): Task[] {
  // The fewest friends of a level are two fewer than the most. With very few things there have to be still fewer.
  for (let fewest = Math.max(2, limits.friends - 2); fewest >= 2; fewest--) {
    const tasks = range(fewest, limits.friends).flatMap((friends) => tasksFor(friends, kind, limits));
    if (tasks.length === 0) continue;
    // One each is hardly sharing, and three things are none for somebody who can share thirty.
    const real = tasks.filter(({ each, count }) => each > 1 && count >= limits.most * 0.4);
    return (real.length > 0 ? real : tasks).sort((a, b) => a.count - b.count);
  }
  return [];
}

export type Wishes = 'none' | 'birthday' | 'all';

/** Which wish comes in which round. A level with all of them begins without one. */
function wishIn(round: number, rounds: number, wishes: Wishes): WishKind | null {
  if (wishes === 'none') return null;
  if (wishes === 'birthday') return 'more';
  const start = rounds > 2 ? 1 : 0;
  return round < start ? null : WISH_KINDS[(round - start) % WISH_KINDS.length];
}

/** One task for each round. They grow from round to round, and nothing comes twice as long as there is something else. */
export function drawTasks(rng: Rng, rounds: number, wishes: Wishes, limits: TaskLimits): Task[] {
  const seen = new Set<string>();
  const nameOf = ({ friends, each }: Task) => `${friends} ${each}`;
  return range(0, rounds - 1).flatMap((round) => {
    const tasks = allTasks(wishIn(round, rounds, wishes), limits);
    if (tasks.length === 0) return [];
    const from = Math.floor((tasks.length * round) / rounds);
    const band = tasks.slice(from, Math.max(from + 1, Math.ceil((tasks.length * (round + 1)) / rounds)));
    const fresh = [band, tasks].map((some) => some.filter((task) => !seen.has(nameOf(task)))).find(({ length }) => length > 0) ?? band;
    const task = rng.pick(fresh);
    seen.add(nameOf(task));
    return task;
  });
}

/** Numbers in a row around the right one. It may stand at every place, so that no place gives it away. */
export function numbersAround(rng: Rng, answer: number, count: number, least: number, most: number): number[] {
  const last = Math.max(most, least + count - 1);
  const first = rng.int(Math.max(least, answer - count + 1), Math.min(answer, last - count + 1));
  return range(first, first + count - 1);
}
