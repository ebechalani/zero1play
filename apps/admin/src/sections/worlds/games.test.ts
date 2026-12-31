import { describe, expect, it } from 'vitest';
import type { Activity } from '@zero1/core';
import { game } from '../../test-kit.tsx';
import { gamesIn, movesTo, type Game } from './games.ts';

const at = (id: string, worldId: string | null, order: number, changes: Partial<Activity> = {}) =>
  ({ ...game(id, [], { worldId, order, ...changes }), version: 1 }) as unknown as Game;
/** What the games are like after they have moved. */
const after = (worldId: string | null, going: Game[], all: Game[]): Game[] => {
  const changes = new Map(movesTo(worldId, going, all).map((change) => [change.id, change]));
  return all.map((one) => ({ ...one, data: (changes.get(one.id)?.to(one.data) as Activity | undefined) ?? one.data }));
};
const path = (games: Game[], worldId: string) => gamesIn(games, worldId).map(({ id, data }) => (data.mastery ? `${id}!` : id));

describe('games that move to another world', () => {
  const [fish, crab, whale] = [at('fish', 'sea', 0), at('crab', 'sea', 1), at('whale', 'sea', 2, { mastery: true })];
  const [oak, owl] = [at('oak', 'wood', 0), at('owl', 'wood', 7, { mastery: true })];

  it('come to the end of its path, in their order, before its challenge', () => {
    expect(path(after('wood', [crab, fish], [fish, crab, oak, owl]), 'wood')).toEqual(['oak', 'crab', 'fish', 'owl!']);
  });

  it('leave a world with one challenge', () => {
    expect(path(after('wood', [fish, whale], [fish, whale, oak, owl]), 'wood')).toEqual(['oak', 'fish', 'whale', 'owl!']);
    expect(path(after('wood', [fish, whale], [fish, whale, oak]), 'wood')).toEqual(['oak', 'fish', 'whale!']);
    // Two challenges at once: the first one stays one, unless the world has its own among them.
    expect(path(after('moon', [whale, owl], [whale, owl]), 'moon')).toEqual(['owl', 'whale!']);
    expect(path(after('wood', [fish, whale, oak, owl], [fish, whale, oak, owl]), 'wood')).toEqual(['fish', 'whale', 'oak', 'owl!']);
    // The challenge of this world moves only within it.
    expect(path(after('sea', [whale, fish], [fish, crab, whale]), 'sea')).toEqual(['crab', 'fish', 'whale!']);
  });

  it('are nowhere on the map without a world, and no challenge', () => {
    const [moved] = after(null, [whale], [whale]);
    expect(moved.data).toMatchObject({ worldId: null, mastery: false });
  });
});
