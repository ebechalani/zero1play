// Putting parts on the board and turning them, and what a good helper would say about it.
import { at, beside, endsOf, isAlike, isOn, isSwitch, opposite, SIDES, turned, type Cell, type Part, type Placed, type Side } from './parts.ts';
import type { Task } from './tasks.ts';

interface Board {
  cols: number;
  rows: number;
}

/** How well a part lies here: every end that meets another one counts, and ends that lead nowhere count against it. */
function fit(parts: readonly Placed[], part: Placed, board: Board): number {
  return endsOf(part).reduce<number>((sum, side) => {
    const next = beside(part, side);
    if (!isOn(next, board)) return sum - 2;
    const other = at(parts, next);
    return other ? sum + (endsOf(other).includes(opposite(side)) ? 3 : -1) : sum;
  }, 0);
}

/** The way round in which it has the most neighbours. When several are equally good, it stays as it is. */
export function settle(parts: readonly Placed[], part: Placed, board: Board): Placed {
  const others = parts.filter(({ id }) => id !== part.id);
  return SIDES.map((by): Placed => ({ ...part, rot: turned(part.rot, by) })).reduce((best, next) => (fit(others, next, board) > fit(others, best, board) ? next : best));
}

/** Puts a part on a stud. What lay there goes to where the part came from, or back to the shelf. */
export function put(parts: readonly Placed[], part: Part, cell: Cell, board: Board): Placed[] {
  const before = parts.find(({ id }) => id === part.id);
  const old = at(parts, cell);
  if (old?.id === part.id) return [...parts];
  const rest = parts.filter((other) => other !== before && other !== old);
  const swapped = old && before ? [...rest, settle(rest, { ...old, x: before.x, y: before.y }, board)] : rest;
  return [...swapped, settle(swapped, { ...part, ...cell }, board)];
}

/** A quarter turn. A tap never does nothing: whoever turns a battery sees it turn. */
export const turn = (parts: readonly Placed[], id: string, by = 1): Placed[] => parts.map((part) => (part.id === id ? { ...part, rot: turned(part.rot, by) as Side } : part));

export type Advice =
  /** Something is missing on this stud. `piece` belongs there, turned like this. */
  | { kind: 'put'; cell: Cell; piece: string; part: Placed }
  /** This one lies on the right stud, but the wrong way round. */
  | { kind: 'turn'; piece: string; cell: Cell }
  /** Everything lies as it should, and only a switch is open. */
  | { kind: 'none' };

/** The next step on the way to the solution that the round knows. */
export function advise({ solution, turnable }: Pick<Task, 'solution' | 'turnable'>, parts: readonly Placed[], loose: readonly Part[]): Advice {
  /** Two wires of the same shape can do the same job. Two lamps can only when nobody tells them apart. */
  const canBe = (part: Part, wanted: Part) => part.kind === wanted.kind && part.mark === wanted.mark;
  const isRight = (part: Placed, wanted: Placed) => canBe(part, wanted) && isAlike(part, wanted);
  const isMine = ({ id }: Part) => loose.some((part) => part.id === id);
  for (const wanted of solution) {
    const now = at(parts, wanted);
    if (now && isRight(now, wanted)) continue;
    if (now && canBe(now, wanted)) return { kind: 'turn', piece: now.id, cell: wanted };
    if (now && !isMine(now)) continue;
    const free = loose.filter((part) => canBe(part, wanted));
    const inPlace = (part: Part) => solution.some((other) => at(parts, other)?.id === part.id && canBe(part, other));
    const piece = free.find(({ id }) => !parts.some((part) => part.id === id)) ?? free.find((part) => !inPlace(part));
    if (piece) return { kind: 'put', cell: wanted, piece: piece.id, part: { ...wanted, id: piece.id } };
  }
  const wrong = parts.find((part) => turnable.includes(part.id) && !solution.some((other) => other.id === part.id && isAlike(other, part)));
  return wrong ? { kind: 'turn', piece: wrong.id, cell: wrong } : { kind: 'none' };
}

/**
 * From the board as it is to a solved one, a part with every step. What the child has built and is right stays, and in
 * the end everything is taken away that nobody needs.
 */
export function wayTo(task: Pick<Task, 'solution' | 'turnable'>, start: readonly Placed[], loose: readonly Part[]): Placed[][] {
  const way: Placed[][] = [];
  const { solution } = task;
  let parts = start;
  const step = (next: Placed[]) => way.push((parts = next) as Placed[]);
  for (let steps = 0; steps < 2 * solution.length; steps++) {
    const advice = advise(task, parts, loose);
    if (advice.kind === 'none') break;
    if (advice.kind === 'turn') step(parts.map((part) => (part.id === advice.piece ? { ...part, rot: at(solution, part)!.rot } : part)));
    else step([...parts.filter((part) => part.id !== advice.piece && part !== at(parts, advice.cell)), advice.part]);
  }
  const needed = parts.filter((part) => at(solution, part));
  if (needed.length < parts.length) step(needed);
  return way;
}

/** Nothing lies in the way any more: every place of the solution is taken by something. */
export const isFull = ({ solution }: Pick<Task, 'solution'>, parts: readonly Placed[]) => solution.every((cell) => at(parts, cell));
export const switchesOf = (parts: readonly Placed[]) => parts.filter(({ kind }) => isSwitch(kind));
