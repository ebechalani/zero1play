import { describe, expect, it } from 'vitest';
import { alongPath, nextOrder, orderAt } from './path.ts';

const stop = (id: string, order: number, mastery = false) => ({ id, order, mastery });

describe('the path of a world', () => {
  it('goes by the number, then by the name, and ends with the challenge', () => {
    const stops = [stop('challenge', 0, true), stop('c', 2), stop('b', 1), stop('a', 1)];
    expect(stops.toSorted(alongPath).map(({ id }) => id)).toEqual(['a', 'b', 'c', 'challenge']);
  });

  it('finds a number that puts a game at every place without touching the others', () => {
    for (const orders of [[], [4], [0, 1, 2, 3], [0, 10, 20], [-3, 0.5, 0.75], [1, 1.0001]]) {
      const others = orders.map((order, i) => stop(`g${i}`, order));
      for (let index = 0; index <= others.length; index++) {
        const moved = stop('moved', orderAt(others, index)!);
        expect([...others, moved].toSorted(alongPath).indexOf(moved), `${orders} at ${index}`).toBe(index);
      }
    }
  });

  it('puts a new game behind all others, but before the challenge', () => {
    const games = [stop('a', 3), stop('b', 7.5), stop('challenge', 1, true), stop('elsewhere', 40)].map((game) => ({ ...game, worldId: game.id === 'elsewhere' ? 'sea' : 'farm' }));
    const made = { ...stop('made', nextOrder(games, 'farm')), worldId: 'farm' };
    expect([...games, made].filter(({ worldId }) => worldId === 'farm').toSorted(alongPath).map(({ id }) => id)).toEqual(['a', 'b', 'made', 'challenge']);
    expect(nextOrder(games, 'moon')).toBe(0);
    expect(nextOrder(games, null)).toBe(0);
  });

  it('prefers whole numbers, and says when there is no room', () => {
    expect(orderAt([stop('a', 0), stop('b', 10)], 1)).toBe(1);
    expect(orderAt([stop('a', 0), stop('b', 1)], 1)).toBe(0.5);
    expect(orderAt([stop('a', 3), stop('b', 3)], 1)).toBeNull();
  });
});
