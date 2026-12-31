// What lies on the pans, how heavy it is, and which way leads to a balance.
import { sumOf, type Load, type ScalesRound } from './rounds.ts';

/** Where a piece of the supply is: at home, or on one of the pans. */
export type Place = 'home' | 'left' | 'right';
/** One place for each piece of the supply. */
export type Places = readonly Place[];

export const allHome = ({ supply }: Pick<ScalesRound, 'supply'>): Places => supply.map(() => 'home');
export const weightOf = (loads: readonly Load[]) => sumOf(loads.map(({ value }) => value));

/** What is on each side now. Whatever stood there from the beginning is part of it. */
export function pans({ left, supply }: Pick<ScalesRound, 'left' | 'supply'>, places: Places) {
  const on = (side: Place) => sumOf(supply.map(({ value }, i) => (places[i] === side ? value : 0)));
  return { left: weightOf(left) + on('left'), right: on('right') };
}

export interface Move {
  index: number;
  to: Place;
}

/** Taking something off again feels like a step back, so another way is better when it is as short. */
const COST = { stay: 0, add: 100, away: 101, over: 201 };

/**
 * The shortest way from here to a balance: what has to be taken off, and then what has to be put on.
 * Null when nothing leads there. No tasks like that are made, but the search does not know it.
 */
export function wayToBalance(round: Pick<ScalesRound, 'left' | 'supply' | 'both'>, places: Places): Move[] | null {
  const options: Place[] = round.both ? ['home', 'right', 'left'] : ['home', 'right'];
  /** The cheapest way to every difference between the pans that the pieces so far can make. */
  let ways = new Map<number, { cost: number; to: Place[] }>([[weightOf(round.left), { cost: 0, to: [] }]]);
  round.supply.forEach(({ value }, i) => {
    const next = new Map<number, { cost: number; to: Place[] }>();
    for (const [difference, { cost, to }] of ways) {
      for (const place of options) {
        const total = cost + (place === places[i] ? COST.stay : places[i] === 'home' ? COST.add : place === 'home' ? COST.away : COST.over);
        const now = difference + (place === 'left' ? value : place === 'right' ? -value : 0);
        const known = next.get(now);
        if (!known || total < known.cost) next.set(now, { cost: total, to: [...to, place] });
      }
    }
    ways = next;
  });
  const best = ways.get(0);
  if (!best) return null;
  const moves = best.to.flatMap((to, index): Move[] => (to === places[index] ? [] : [{ index, to }]));
  return [...moves.filter(({ to }) => to === 'home'), ...moves.filter(({ to }) => to !== 'home')];
}

/** How many pieces it takes at least. Infinity when it cannot be done. */
export const fewestPieces = (round: Pick<ScalesRound, 'left' | 'supply' | 'both'>) => wayToBalance(round, allHome(round))?.length ?? Infinity;
