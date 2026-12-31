// Which pieces make an amount? Used to plan fair rounds, for hints and to show the answer.
import { fewestOf, sumOf } from './money.ts';

/** More pieces than this never lie on the counter, so every combination can be tried. */
export const MOST_PIECES = 12;

/** The best combination that makes the amount, as places in the list, or null. The lowest cost wins. */
function bestWay(values: readonly number[], amount: number, costOf: (chosen: number[]) => number): number[] | null {
  let best: { chosen: number[]; cost: number } | null = null;
  for (let mask = 0; mask < 2 ** values.length; mask++) {
    let sum = 0;
    for (let i = 0; i < values.length; i++) if (mask & (1 << i)) sum += values[i];
    if (sum !== amount) continue;
    const chosen = values.flatMap((_, i) => (mask & (1 << i) ? [i] : []));
    const cost = costOf(chosen);
    if (!best || cost < best.cost) best = { chosen, cost };
  }
  return best?.chosen ?? null;
}

/** The fewest of these pieces that make the amount, or null when they cannot. */
export const fewestAmong = (pieces: readonly number[], amount: number) => bestWay(pieces, amount, ({ length }) => length);

/** Somebody who only ever adds pieces that still fit always arrives at the amount. */
export function isNeverStuck(pieces: readonly number[], amount: number): boolean {
  const seen = new Set<number>();
  const arrives = (used: number, sum: number): boolean => {
    if (sum === amount || seen.has(used)) return true;
    seen.add(used);
    const next = pieces.flatMap((value, i) => (!(used & (1 << i)) && sum + value <= amount ? [i] : []));
    return next.length > 0 && next.every((i) => arrives(used | (1 << i), sum + pieces[i]));
  };
  return arrives(0, 0);
}

export interface Laid<Id> {
  id: Id;
  value: number;
}
export interface Way<Id> {
  /** Pieces that have to come back first. */
  back: Id[];
  /** Pieces that are missing. In a till these are the drawers. */
  add: Id[];
}

/** A step costs this much more when something has to be taken back: nobody likes to undo. */
const UNDO = 4;

/** From what lies there to the exact amount, with as little undoing as possible. */
export function wayTo<Id>(laid: readonly Laid<Id>[], supply: readonly Laid<Id>[], amount: number, isEndless: boolean): Way<Id> | null {
  if (!isEndless) {
    const all = [...laid, ...supply];
    const chosen = bestWay(all.map(({ value }) => value), amount, (chosen) => {
      const kept = chosen.filter((i) => i < laid.length).length;
      return (laid.length - kept) * UNDO + chosen.length - kept;
    });
    return chosen && { back: laid.flatMap(({ id }, i) => (chosen.includes(i) ? [] : [id])), add: chosen.flatMap((i) => (i < laid.length ? [] : [all[i].id])) };
  }
  // A till never runs out. The last ones laid down go back first.
  for (let kept = laid.length; kept >= 0; kept--) {
    const rest = amount - sumOf(laid.slice(0, kept).map(({ value }) => value));
    const values = rest < 0 ? null : fewestOf(supply.map(({ value }) => value), rest);
    if (values) return { back: laid.slice(kept).map(({ id }) => id), add: values.map((value) => supply.find((piece) => piece.value === value)!.id) };
  }
  return null;
}
