import { expect, it } from 'vitest';
import { activity, lesson } from '@zero1/core/content/test-kit.ts';
import { wayTo, type Thing } from './news.ts';

const game = (id: string, worldId: string, isNew = false): Thing => ({ kind: 'game', item: activity(id, [], { worldId, isNew }) });
const way = (...things: Thing[]) => wayTo(things, (worldId) => worldId !== 'asleep');

it('leads to what has come: to one thing, to an island, or to a list', () => {
  expect(way(game('boats', 'meadow'))).toBe('/play/boats');
  expect(way(game('boats', 'meadow', true), game('kites', 'meadow', true))).toBe('/worlds/meadow');
  expect(way(game('boats', 'asleep'), game('kites', 'asleep'))).toBe('/browse?at=boats');
  expect(way(game('boats', 'meadow', true), game('owls', 'forest', true))).toBe('/browse?new=1&at=boats');
  // The list of the newest games shows neither lessons nor games that have lost their sign already.
  expect(way(game('boats', 'meadow', true), { kind: 'lesson', item: lesson('week', ['boats']) })).toBe('/browse?at=boats');
  expect(way(game('boats', 'meadow', true), game('owls', 'forest'))).toBe('/browse?at=boats');
});
