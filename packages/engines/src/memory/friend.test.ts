import { describe, expect, it } from 'vitest';
import { createRng } from '@zero1/core';
import { chooseCard, remembered, REMEMBERS, shareAfter } from './friend.ts';
import type { FriendMemory, MemoryCard } from './logic.ts';
import { scoreOf } from './useDuel.ts';
import { closeCards, compare, EMPTY_TABLE, turnOver, type Table } from './table.ts';

const deck = (pairs: number): MemoryCard[] =>
  Array.from({ length: pairs }, (_, i) => ['a', 'b'].map((side): MemoryCard => ({ key: `${i}:${side}`, resourceId: String(i), face: 'picture' }))).flat();
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

/** One try after the other, by a player who remembers this share of what has lain open. Returns how many tries it takes. */
function play(cards: readonly MemoryCard[], share: number, seed: number, each?: (state: { table: Table; turned: string[] }, choice: MemoryCard) => void): number {
  let table: Table = EMPTY_TABLE;
  const turned: string[] = [];
  let tries = 0;
  while (table.found.length * 2 < cards.length) {
    const card = chooseCard({ cards, table, known: remembered(turned, share, seed), rng: createRng(seed * 1000 + turned.length) });
    each?.({ table, turned: [...turned] }, card);
    turned.push(card.key);
    table = turnOver(table, card);
    if (table.open.length < 2) continue;
    tries++;
    const result = compare(table)!;
    table = result.outcome === 'pair' ? result.table : closeCards(result.table);
  }
  return tries;
}

describe('the friend on the screen', () => {
  it('never uses a card that it has not seen', () => {
    for (const seed of SEEDS) {
      const cards = createRng(seed).shuffle(deck(6));
      play(cards, REMEMBERS.most, seed, ({ table, turned }, choice) => {
        const hidden = cards.filter(({ key }) => !turned.includes(key));
        // Other pictures below all cards that nobody has seen: the choice must stay the same.
        const swapped = createRng(seed + 7).shuffle(hidden.map(({ resourceId }) => resourceId));
        const others = cards.map((card) => (hidden.includes(card) ? { ...card, resourceId: swapped[hidden.indexOf(card)]! } : card));
        const again = chooseCard({ cards: others, table, known: remembered(turned, REMEMBERS.most, seed), rng: createRng(seed * 1000 + turned.length) });
        expect(again.key).toBe(choice.key);
      });
    }
  });

  it('remembers only what has lain open', () => {
    for (const share of Object.values(REMEMBERS)) for (const seed of SEEDS) for (const key of remembered(['a', 'b', 'a', 'c'], share, seed)) expect(['a', 'b', 'c']).toContain(key);
    expect(remembered([], 1, 1).size).toBe(0);
  });

  it('remembers badly at first, then half, then nearly everything', () => {
    const seen = Array.from({ length: 40 }, (_, i) => `card-${i}`);
    const shareOf = (memory: FriendMemory) => SEEDS.reduce((sum, seed) => sum + remembered(seen, REMEMBERS[memory], seed).size, 0) / (SEEDS.length * seen.length);
    expect(shareOf('little')).toBeLessThan(0.22);
    expect(shareOf('half')).toBeCloseTo(0.5, 1);
    expect(shareOf('most')).toBeGreaterThan(0.87);
  });

  it('needs fewer tries the more it remembers', () => {
    const tries = (memory: FriendMemory) => SEEDS.reduce((sum, seed) => sum + play(createRng(seed).shuffle(deck(6)), REMEMBERS[memory], seed), 0) / SEEDS.length;
    const [little, half, most] = [tries('little'), tries('half'), tries('most')];
    expect(little).toBeGreaterThan(half + 2);
    expect(half).toBeGreaterThan(most + 1);
  });

  it('is kinder after every match that the child has lost, but never at its best', () => {
    for (const memory of ['little', 'half'] as const) expect([1, 2, 3].map((losses) => shareAfter(memory, losses) < shareAfter(memory, losses - 1))).toEqual([true, true, true]);
    expect([shareAfter('half', 0), shareAfter('most', 5)]).toEqual([REMEMBERS.half, REMEMBERS.most]);
  });

  it('does the same again with the same seed', () => {
    const run = () => {
      const keys: string[] = [];
      play(deck(5), 0.5, 3, (_, { key }) => keys.push(key));
      return keys;
    };
    expect(run()).toEqual(run());
  });
});

it('counts the pairs of both sides', () => {
  expect(scoreOf({})).toEqual([0, 0]);
  expect(scoreOf({ cow: 0, sun: 1, apple: 0 })).toEqual([2, 1]);
});
