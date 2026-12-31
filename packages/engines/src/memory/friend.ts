// What the friend on the screen remembers, and which card it turns over. It knows a card only
// when it has lain open, and a test makes sure of that.
import { createRng, type Rng } from '@zero1/core';
import { seedFor } from '../kit/match/match.ts';
import type { FriendMemory, MemoryCard } from './logic.ts';
import { canTurn, type Table } from './table.ts';

/** The share of the cards it has seen that it can remember. */
export const REMEMBERS: Record<FriendMemory, number> = { little: 0.15, half: 0.5, most: 0.92 };

/** After every match that the child has lost and plays again, the friend remembers less. The one that remembers most stays as it is. */
export const shareAfter = (memory: FriendMemory, losses: number) => REMEMBERS[memory] * (memory === 'most' ? 1 : 0.6 ** losses);

/** The keys of the cards that it remembers. The last look at a card decides, so it can also forget one again. */
export function remembered(turned: readonly string[], share: number, seed: number): Set<string> {
  const known = new Map<string, boolean>();
  turned.forEach((key, look) => known.set(key, createRng(seedFor(seed, 0, look)).next() < share));
  return new Set([...known].filter(([, isKnown]) => isKnown).map(([key]) => key));
}

interface View {
  cards: readonly MemoryCard[];
  table: Table;
  known: ReadonlySet<string>;
  rng: Rng;
}

/** Turns over a pair that it knows. Otherwise it looks at a card that it does not know yet. */
export function chooseCard({ cards, table, known, rng }: View): MemoryCard {
  const waiting = cards.filter((card) => canTurn(table, card));
  const familiar = waiting.filter(({ key }) => known.has(key));
  const [open] = table.open;
  const partner = open
    ? familiar.find(({ resourceId }) => resourceId === open.resourceId)
    : familiar.find((card, i) => familiar.some((later, j) => j > i && later.resourceId === card.resourceId));
  const strangers = waiting.filter((card) => !familiar.includes(card));
  return partner ?? rng.pick(strangers.length > 0 ? strangers : waiting);
}
