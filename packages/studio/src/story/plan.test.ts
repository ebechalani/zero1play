import { describe, expect, it } from 'vitest';
import { insertScenes, newDialogue, newGame, newStory, storyMap, type Mission } from '@zero1/core';
import { CARD, cardAt, lineOf, neighbour, signAt, sizeOf } from './plan.ts';

const start = (): Mission => {
  const story = newStory({ createdAt: '2026-01-01T00:00:00.000Z' });
  const [talk, end] = story.scenes;
  return { ...story, startId: 'talk', scenes: [{ ...talk, id: 'talk', next: 'end' }, { ...end, id: 'end' }] as Mission['scenes'] };
};
/** talk → game → end, and a helper beside the game for whoever found it hard. */
const branched = (): Mission => {
  const withGame = insertScenes(start(), { from: 'talk', way: 'next' }, [{ ...newGame('farm'), id: 'game' }]);
  return insertScenes(withGame, { from: 'game', way: 'hard' }, [{ ...newDialogue(), id: 'help' }]);
};
/** The end of a line: its last two numbers. */
const endOf = (line: string) => line.match(/-?[\d.]+/g)!.map(Number);

describe('the map of a story on the screen', () => {
  it('puts nothing on top of anything else', () => {
    const map = storyMap(branched());
    const cards = [cardAt(-1, 0), ...map.scenes.map(({ row, lane }) => cardAt(row, lane))];
    for (const [i, a] of cards.entries())
      for (const b of cards.slice(i + 1)) expect(Math.abs(a.x - b.x) >= CARD.width || Math.abs(a.y - b.y) >= CARD.height).toBe(true);
    // Every plus stands between the rows, with room for a finger.
    const sign = signAt(0, 0);
    expect(sign.y - (cardAt(0, 0).y + CARD.height)).toBeGreaterThan(1.125);
    expect(cardAt(1, 0).y - sign.y).toBeGreaterThan(1.125 + 0.9);
  });

  it('is large enough for every card and for what stands below the last one', () => {
    const map = storyMap(branched());
    const { width, height } = sizeOf(map);
    for (const { row, lane } of map.scenes) {
      expect(cardAt(row, lane).x + CARD.width).toBeLessThan(width);
      expect(signAt(row, lane).y + 1.125).toBeLessThan(height);
    }
    expect(sizeOf({ rows: 1, lanes: 1 }, 2).width).toBeGreaterThan(sizeOf({ rows: 1, lanes: 1 }).width);
  });

  it('draws every way from its scene to the upper edge of the next one', () => {
    const map = storyMap(branched());
    const placed = new Map(map.scenes.map((place) => [place.scene.id, place]));
    const bends: Record<string, number> = {};
    for (const way of map.ways) {
      const to = placed.get(way.to!)!;
      const line = lineOf(way, placed.get(way.from)!, to);
      expect(endOf(line).at(-1)).toBeCloseTo(cardAt(to.row, to.lane).y);
      bends[`${way.from} ${way.way}`] = line.match(/Q/g)?.length ?? 0;
    }
    // The usual way runs straight down. The other one leaves at the side, and comes back from the side.
    expect(bends).toEqual({ 'talk next': 0, 'game next': 0, 'game hard': 1, 'help next': 2 });
  });

  it('ends a line at its sign when nothing follows', () => {
    const story = branched();
    const open = { ...story, scenes: story.scenes.map((scene) => (scene.id === 'help' ? { ...scene, next: null } : scene)) as Mission['scenes'] };
    const map = storyMap(open);
    const way = map.ways.find(({ from }) => from === 'help')!;
    const from = map.scenes.find(({ scene }) => scene.id === 'help')!;
    expect(endOf(lineOf(way, from, undefined)).at(-1)).toBeCloseTo(signAt(from.row, from.lane).y);
  });

  it('knows what lies above, below and beside a scene', () => {
    const map = storyMap(branched());
    expect(neighbour(map, null, [1, 0])).toBe('talk');
    expect(neighbour(map, 'talk', [1, 0])).toBe('game');
    expect(neighbour(map, 'talk', [-1, 0])).toBeNull();
    expect(neighbour(map, null, [-1, 0])).toBeUndefined();
    expect(neighbour(map, 'game', [0, 1])).toBe('help');
    expect(neighbour(map, 'help', [0, -1])).toBeDefined();
    expect(neighbour(map, 'end', [1, 0])).toBeUndefined();
  });
});
