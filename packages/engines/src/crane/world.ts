// The yard of the crane without a screen: places in a grid, posts, and ways between them. A place is
// a number, counted row by row, so places can be compared and saved as they are.
import type { Rng } from '@zero1/core';

export interface Yard {
  cols: number;
  rows: number;
  /** Places with a post. Nothing can stand there or pass. */
  posts: number[];
}

export const DIRECTIONS = ['up', 'right', 'down', 'left'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const spotOf = ({ cols }: Pick<Yard, 'cols'>, place: number) => ({ x: place % cols, y: Math.floor(place / cols) });

/** The next place in a direction. Null: there the yard ends. */
export function nextTo({ cols, rows }: Pick<Yard, 'cols' | 'rows'>, place: number, direction: Direction): number | null {
  const { x, y } = spotOf({ cols }, place);
  if (direction === 'up') return y > 0 ? place - cols : null;
  if (direction === 'down') return y < rows - 1 ? place + cols : null;
  if (direction === 'left') return x > 0 ? place - 1 : null;
  return x < cols - 1 ? place + 1 : null;
}

/** Moves between two places when nothing is in the way. */
export function distance(yard: Pick<Yard, 'cols'>, from: number, to: number): number {
  const [a, b] = [spotOf(yard, from), spotOf(yard, to)];
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** The shortest ways from one place to all others that can be reached. */
export function waysFrom(yard: Yard, taken: Iterable<number>, from: number): Map<number, Direction[]> {
  const closed = new Set([...yard.posts, ...taken]);
  const ways = new Map<number, Direction[]>([[from, []]]);
  // A map can be extended while it is being read, so it is its own queue.
  for (const [place, way] of ways) {
    for (const direction of DIRECTIONS) {
      const next = nextTo(yard, place, direction);
      if (next !== null && !closed.has(next) && !ways.has(next)) ways.set(next, [...way, direction]);
    }
  }
  return ways;
}

/** The directions that lead nearer to a place, the longer side first. */
function nearer(yard: Yard, from: number, to: number): Direction[] {
  const [a, b] = [spotOf(yard, from), spotOf(yard, to)];
  const across: Direction[] = b.x > a.x ? ['right'] : b.x < a.x ? ['left'] : [];
  const along: Direction[] = b.y > a.y ? ['down'] : b.y < a.y ? ['up'] : [];
  return Math.abs(b.x - a.x) >= Math.abs(b.y - a.y) ? [...across, ...along] : [...along, ...across];
}

/**
 * The next move of somebody who points at a place. It always leads nearer, never around a post: finding
 * the way around is what the child does. May lead against something, and then the thing bumps into it.
 */
export function towards(yard: Yard, taken: readonly number[], from: number, to: number): Direction | null {
  const closed = new Set([...yard.posts, ...taken]);
  const isOpen = (place: number): boolean =>
    place === to ||
    nearer(yard, place, to).some((direction) => {
      const next = nextTo(yard, place, direction)!;
      return (next === to || !closed.has(next)) && isOpen(next);
    });
  const directions = nearer(yard, from, to);
  const step = (direction: Direction) => nextTo(yard, from, direction)!;
  return directions.find((direction) => (step(direction) === to || !closed.has(step(direction))) && isOpen(step(direction))) ?? directions.find((direction) => !closed.has(step(direction))) ?? directions[0] ?? null;
}

/* ---------- The solution ---------- */

/** One thing on its way to another place, usually to its own. */
export interface Trip {
  thing: number;
  to: number;
  way: Direction[];
}

/** So many situations are looked at before the search gives up. The game never needs nearly as many. */
const PATIENCE = 3000;
/** Every thing that is not at home counts as much as this many moves, and so does each one in its way. */
const AWAY = 5;

/** For each place those beside it, without posts. */
const neighbours = (yard: Yard): number[][] =>
  Array.from({ length: yard.cols * yard.rows }, (_, place) => DIRECTIONS.map((direction) => nextTo(yard, place, direction)).filter((next) => next !== null && !yard.posts.includes(next)) as number[]);

/** More moves than any way can have. */
const FAR = 0xffff;

/** How far it is home, when the things in the way have to be moved first. */
function toil(beside: readonly number[][], taken: Uint8Array, best: Uint16Array, from: number, to: number): number {
  if (from === to) return 0;
  best.fill(FAR);
  best[from] = 0;
  const waiting = [from];
  for (let i = 0; i < waiting.length; i++) {
    const place = waiting[i];
    const sum = best[place] + 1;
    // Whatever is farther than home already does not lead there any faster.
    if (sum >= best[to]) continue;
    for (const next of beside[place]) {
      const own = sum + taken[next] * AWAY;
      if (own >= best[next]) continue;
      best[next] = own;
      waiting.push(next);
    }
  }
  return AWAY + (best[to] === FAR ? Infinity : best[to]);
}

/**
 * Brings all things to their goals. When they are in each other's way, one of them steps aside first.
 * It looks for a short solution, not for the shortest one: that could take minutes.
 */
export function solve(yard: Yard, places: readonly number[], goals: readonly number[], patience = PATIENCE): Trip[] | null {
  interface Situation {
    places: number[];
    moves: number;
    /** How far it still is. */
    rest: number;
    trips: Trip[];
  }
  const beside = neighbours(yard);
  // Thousands of ways are measured, so the same two lists serve for all of them.
  const taken = new Uint8Array(beside.length);
  const best = new Uint16Array(beside.length);
  const restOf = (places: number[]) => {
    taken.fill(0);
    for (const place of places) taken[place] = 1;
    return places.reduce((sum, place, i) => sum + toil(beside, taken, best, place, goals[i]), 0);
  };
  // Situations of the same worth lie on one pile, the oldest first. The best pile comes first.
  const piles: Situation[][] = [];
  const keep = (situation: Situation) => (piles[situation.rest * 4 + situation.moves] ??= []).push(situation);
  keep({ places: [...places], moves: 0, rest: restOf([...places]), trips: [] });
  const seen = new Set([places.join()]);
  for (let looked = 0; looked < patience; looked++) {
    const next = piles.find((pile) => pile?.length > 0)?.shift();
    if (!next) return null;
    const { places, moves, rest, trips } = next;
    if (rest === 0) return trips;
    for (const [thing, place] of places.entries()) {
      const ways = waysFrom(yard, places.filter((_, i) => i !== thing), place);
      const home = ways.get(goals[thing]);
      // Whoever can go home does not need another place first.
      for (const [to, way] of place !== goals[thing] && home ? [[goals[thing], home] as const] : ways) {
        const moved = places.with(thing, to);
        const key = moved.join();
        if (seen.has(key)) continue;
        seen.add(key);
        keep({ places: moved, moves: moves + way.length, rest: restOf(moved), trips: [...trips, { thing, to, way }] });
      }
    }
  }
  return null;
}

/** What to do next. The thing on the crane comes first, when it can go straight home. */
export function advise(yard: Yard, places: readonly number[], goals: readonly number[], held: number | null): Trip | null {
  if (held !== null && places[held] !== goals[held]) {
    const way = waysFrom(yard, places.filter((_, i) => i !== held), places[held]).get(goals[held]);
    if (way) return { thing: held, to: goals[held], way };
  }
  return solve(yard, places, goals)?.[0] ?? null;
}

/** The next thing could not go home before, and can do it now, because this one has left its old place. */
export function hasMadeWay(yard: Yard, places: readonly number[], goals: readonly number[], thing: number, from: number, next: number): boolean {
  const canGo = (now: readonly number[]) => waysFrom(yard, now.filter((_, i) => i !== next), now[next]).has(goals[next]);
  return places[next] !== goals[next] && canGo(places) && !canGo(places.with(thing, from));
}

/* ---------- New yards ---------- */

export interface Wish {
  cols: number;
  rows: number;
  things: number;
  posts: number;
}

export interface Puzzle extends Yard {
  starts: number[];
  goals: number[];
  /** The least number of moves for each thing, around the posts. */
  least: number[];
}

/** The best of so many. */
const TRIES = 120;
/** The solution of a new yard has to be found this quickly. Others would be too hard for children as well. */
const SIMPLE = 40;

/** So many times a thing may have to step aside where there are posts. More of it is no fun, only work. */
const ASIDES = 2;

/** Posts that leave one yard in which everything can be reached, and no dead ends where a thing could lock another one in. */
function inventPosts(rng: Rng, cols: number, rows: number, count: number): number[] {
  const all = Array.from({ length: cols * rows }, (_, place) => place);
  for (; count > 0; count--) {
    for (let i = 0; i < 200; i++) {
      const posts = rng.sample(all, count).sort((a, b) => a - b);
      const yard = { cols, rows, posts };
      const free = new Set(all.filter((place) => !posts.includes(place)));
      const isOpen = (place: number) => DIRECTIONS.filter((direction) => free.has(nextTo(yard, place, direction) ?? -1)).length > 1;
      if ([...free].every(isOpen) && waysFrom(yard, [], [...free][0]).size === free.size) return posts;
    }
  }
  return [];
}

/** More posts than that would leave no room to drive, and more things could not pass each other. */
export function roomFor(cols: number, rows: number, wishedPosts: number): { posts: number; things: number } {
  const count = cols * rows;
  const posts = Math.min(wishedPosts, Math.floor(count / 4));
  return { posts, things: Math.max(1, Math.floor((count - posts) / 2) - Number(count > 8)) };
}

/** Invents a start and a plan that clearly differ and need a sensible number of moves. There is always a solution. */
export function inventPuzzle(rng: Rng, wish: Wish): Puzzle {
  const { cols, rows } = wish;
  const count = cols * rows;
  const room = roomFor(cols, rows, wish.posts);
  const { posts } = room;
  const things = Math.max(1, Math.min(wish.things, room.things));
  const farthest = Math.min(cols + rows - 2, 5) + 2;
  let yard: Yard = { cols, rows, posts: [] };
  let best: { puzzle: Puzzle; faults: number } | null = null;
  for (let i = 0; !best || (i < TRIES && best.faults > 0); i++) {
    // Good posts are rare, so each find is tried with several plans. If chance should never find anything, the posts go.
    if (i % 12 === 0) yard = { cols, rows, posts: inventPosts(rng, cols, rows, i < TRIES ? posts : 0) };
    // Standing where another thing belongs is a puzzle of its own. A little of it is fun where there are posts already.
    const isHard = yard.posts.length > 2;
    const free = Array.from({ length: count }, (_, place) => place).filter((place) => !yard.posts.includes(place));
    const starts = rng.sample(free, things);
    const goals: number[] = [];
    const least: number[] = [];
    for (const start of starts) {
      // Two moves at least, or the start hardly differs from the plan.
      const ways = [...waysFrom(yard, [], start)].filter(([place, way]) => way.length > (i < TRIES ? 1 : 0) && way.length <= farthest && !goals.includes(place) && (isHard || !starts.includes(place)));
      if (ways.length === 0) break;
      const [goal, way] = rng.pick(ways);
      goals.push(goal);
      least.push(way.length);
    }
    if (goals.length < things) continue;
    const shifts = new Set(starts.map((start, i) => goals[i] - start));
    const isDetour = least.some((moves, i) => moves > distance(yard, starts[i], goals[i]));
    const crossings = goals.filter((goal) => starts.includes(goal)).length;
    const faults =
      // A plan that is only shifted looks right at first sight.
      (things > 1 && shifts.size < 2 ? 8 : 0) +
      // Posts beside every way would only be decoration.
      (isHard && !isDetour ? 6 : 0) +
      Math.max(0, crossings - 1) * 6;
    if (best && faults >= best.faults) continue;
    const trips = solve(yard, starts, goals, SIMPLE);
    if (!trips) continue;
    // On the easy levels every thing can go straight to its place, in some order. On the hard one a few step aside.
    const asides = Math.max(0, trips.length - things - (isHard ? ASIDES : 0));
    if (!best || faults + asides * 6 < best.faults) best = { puzzle: { ...yard, starts, goals, least }, faults: faults + asides * 6 };
  }
  return best.puzzle;
}
