// The rules of both puzzles, and the shortest way out of every position. No screen, so that tests can play.

/** The rings on every stick, from the bottom to the top. A ring is a number, and always the same toy. */
export type Sticks = readonly (readonly number[])[];
export interface Move {
  from: number;
  to: number;
}
export interface Puzzle {
  /** The finished tower, from the bottom to the top. */
  goal: readonly number[];
  /**
   * Where the moving tower came from. Then no ring may lie on a smaller one, and `goal` begins with the
   * biggest. `null` when any ring may lie on any other, and the tower may be built on every stick.
   */
  home: number | null;
}

/** Whether the top ring of one stick may go to another. */
export function allows({ goal, home }: Puzzle, sticks: Sticks, { from, to }: Move): boolean {
  const ring = sticks[from]?.at(-1);
  if (ring === undefined || from === to || !sticks[to]) return false;
  const below = sticks[to].at(-1);
  return home === null || below === undefined || goal.indexOf(below) < goal.indexOf(ring);
}

export const move = (sticks: Sticks, { from, to }: Move): Sticks =>
  sticks.map((rings, i) => (i === from ? rings.slice(0, -1) : i === to ? [...rings, sticks[from].at(-1)!] : rings));

/** How many rings at the bottom of a stick lie as in the finished tower. */
export function rightOn({ goal }: Puzzle, rings: readonly number[]): number {
  let right = 0;
  while (right < rings.length && rings[right] === goal[right]) right++;
  return right;
}

/** The sticks on which the finished tower counts. */
const places = ({ home }: Puzzle, sticks: Sticks) => sticks.map((_, i) => i).filter((i) => i !== home);

/** The stick with the finished tower, or -1. */
export const finishedOn = (puzzle: Puzzle, sticks: Sticks): number =>
  places(puzzle, sticks).find((i) => sticks[i].length === puzzle.goal.length && rightOn(puzzle, sticks[i]) === puzzle.goal.length) ?? -1;

/** At least so many moves are still needed until the tower stands on `target`. Never too many, or the search would miss the shortest way. */
function atLeast(puzzle: Puzzle, sticks: Sticks, target: number): number {
  const { goal } = puzzle;
  const right = rightOn(puzzle, sticks[target]);
  // What lies above has to go away and come back.
  let moves = goal.length - right + (sticks[target].length - right);
  sticks.forEach((rings, i) => {
    if (i === target) return;
    let lowest = goal.length;
    for (const ring of rings) {
      const place = goal.indexOf(ring);
      // A ring below this one is needed first, so this one has to step aside.
      if (place > lowest) moves++;
      else lowest = place;
    }
  });
  return moves;
}

interface Node {
  sticks: Sticks;
  cost: number;
  before: Node | null;
  by: Move | null;
}
const keyOf = (sticks: Sticks) => sticks.map((rings) => rings.join()).join('|');

/** The shortest way to the tower on one stick (A*), or null when it is not shorter than `limit` moves. */
function wayTo(puzzle: Puzzle, start: Sticks, target: number, limit: number): Move[] | null {
  const first = atLeast(puzzle, start, target);
  const costs = new Map([[keyOf(start), 0]]);
  /** The nodes to look at, by the number of moves that they need at least. */
  const waiting: Node[][] = [];
  waiting[first] = [{ sticks: start, cost: 0, before: null, by: null }];
  for (let total = first; total < waiting.length && total < limit; total++) {
    for (let node = waiting[total]?.pop(); node; node = waiting[total].pop()) {
      const { sticks, cost } = node;
      if (cost > costs.get(keyOf(sticks))!) continue;
      if (rightOn(puzzle, sticks[target]) === puzzle.goal.length) {
        const way: Move[] = [];
        for (let at: Node | null = node; at?.by; at = at.before) way.unshift(at.by);
        return way;
      }
      for (let from = 0; from < sticks.length; from++) {
        // The same ring twice in a row is never on a shortest way.
        if (node.by?.to === from) continue;
        for (let to = 0; to < sticks.length; to++) {
          const by = { from, to };
          if (!allows(puzzle, sticks, by)) continue;
          const next = move(sticks, by);
          const key = keyOf(next);
          if ((costs.get(key) ?? Infinity) <= cost + 1) continue;
          costs.set(key, cost + 1);
          const least = Math.max(total, cost + 1 + atLeast(puzzle, next, target));
          (waiting[least] ??= []).push({ sticks: next, cost: cost + 1, before: node, by });
        }
      }
    }
  }
  return null;
}

/** The shortest way to the finished tower. When several sticks are equally near, `wish` wins. Empty when it is finished. */
export function solve(puzzle: Puzzle, sticks: Sticks, wish = -1): Move[] {
  let best: Move[] | null = null;
  const targets = places(puzzle, sticks).sort((a, b) => atLeast(puzzle, sticks, a) - Number(a === wish) / 2 - atLeast(puzzle, sticks, b) + Number(b === wish) / 2);
  for (const target of targets) {
    const way = wayTo(puzzle, sticks, target, best ? best.length + Number(target === wish) : Infinity);
    if (way) best = way;
  }
  return best ?? [];
}

/** Where the flag of the moving tower stands: as soon as the biggest ring has moved, the tower goes there. */
export function flagOn({ goal, home }: Puzzle, sticks: Sticks, wish: number): number {
  const biggest = sticks.findIndex((rings) => rings.includes(goal[0]));
  return biggest === home ? wish : biggest;
}

/** So many moves still count as "not many more than needed". The younger, the more. */
export const fewFor = (best: number, difficulty: 1 | 2 | 3): number => best + Math.max(1, Math.round(best * { 1: 1, 2: 0.5, 3: 0.3 }[difficulty]));
