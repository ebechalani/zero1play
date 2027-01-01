import { expect, test } from 'vitest';
import { WORLD_IDS } from '@zero1/core';
import { NEWEST } from './newest.ts';
import { kindOf, WORLD_ACTIVITIES } from './worlds.ts';

const wayThrough = (world: string) => WORLD_ACTIVITIES.filter((seed) => seed.world === world);

test('the classroom belongs to the games of teachers alone', () => {
  // Its path shows what was made on the device. A game of ours would be on no path at all.
  expect(wayThrough('my-classroom').map(({ id }) => id)).toEqual([]);
});

test('the way through a world leads from the youngest to the oldest, and ends with the challenge', () => {
  for (const world of WORLD_IDS) {
    const way = wayThrough(world);
    const ages = way.filter(({ mastery }) => !mastery).map(({ ages: [from] }) => from);
    expect(ages, world).toEqual(ages.toSorted((a, b) => a - b));
    const challenge = way.findIndex(({ mastery }) => mastery);
    if (challenge !== -1) expect(way.slice(challenge).every(({ mastery }) => mastery), world).toBe(true);
  }
});

test('the sign "New" is on the newest games, and on so few that it points at something', () => {
  const newest = Object.values(NEWEST).flatMap((games) => games.map(({ id }) => id));
  const signed = WORLD_ACTIVITIES.filter(({ isNew }) => isNew).map(({ id }) => id);
  expect(signed.toSorted()).toEqual(newest.toSorted());
  expect(signed.length).toBeLessThan(WORLD_ACTIVITIES.length / 4);
});

test('two games of one kind stand side by side only when nothing else is left for that age', () => {
  for (const world of WORLD_IDS) {
    const way = wayThrough(world).filter(({ mastery }) => !mastery);
    way.forEach((seed, i) => {
      if (i === 0 || kindOf(seed) !== kindOf(way[i - 1]) || seed.ages[0] !== way[i - 1].ages[0]) return;
      const others = way.slice(i).filter(({ ages: [from] }) => from === seed.ages[0]);
      expect(new Set(others.map(kindOf)), `${world}: ${seed.id}`).toEqual(new Set([kindOf(seed)]));
    });
  }
});
