import { describe, expect, it } from 'vitest';
import { atlas, fence, LEAST, meadow, sky, type Spot } from './layout.ts';
import { HOMES } from './orchestra.ts';
import { INSTRUMENT_IDS } from './pools.ts';
import { lengthOf, TUNES } from './tunes.ts';

/** The room above the trail, from a small phone to a whiteboard. */
const ROOMS = [[332, 300], [360, 470], [540, 185], [700, 300], [760, 520], [1000, 620], [1500, 800]].map(([width, height]) => ({ width, height }));
const each = <T,>(counts: number[], check: (room: { width: number; height: number }, count: number) => T) => ROOMS.forEach((room) => counts.forEach((count) => check(room, count)));

const outside = (spots: Spot[], { width, height }: { width: number; height: number }, slack = 1) =>
  spots.filter(({ x, y, size }) => x - size / 2 < -slack || y - size / 2 < -slack || x + size / 2 > width + slack || y + size / 2 > height + slack);
/** How far two circles reach into each other, as a share of the smaller one. */
const deepest = (spots: Spot[]) =>
  Math.max(...spots.flatMap((a, i) => spots.slice(i + 1).map((b) => ((a.size + b.size) / 2 - Math.hypot(a.x - b.x, a.y - b.y)) / Math.min(a.size, b.size))));

describe('discover: room for everything', () => {
  it('sets up the stands inside the room, big enough for a finger', () => {
    each([3, 5, 8, 12], (room, count) => {
      const spots = meadow(count, room);
      expect(spots).toHaveLength(count);
      expect(outside(spots, room, spots[0].size * 0.1), `${count} in ${room.width}x${room.height}`).toEqual([]);
      expect(spots[0].size).toBeGreaterThanOrEqual(LEAST);
      expect(deepest(spots)).toBeLessThan(0.12);
    });
  });

  it('lets no planet leave the sky or cover another one', () => {
    for (const room of ROOMS) {
      for (const hasAll of [false, true]) {
        const { planets, sun } = sky(room, hasAll);
        expect(outside(planets, room), `${room.width}x${room.height}`).toEqual([]);
        expect(deepest([sun, ...planets]), `${room.width}x${room.height}`).toBeLessThan(0.12);
        expect(planets.map(({ orbit }) => orbit).toSorted((a, b) => a - b).at(-1)).toBeGreaterThan(planets[0].orbit);
      }
    }
  });

  it('keeps the instruments apart from each other and on the map', () => {
    each([5, 8, 12], (room, count) => {
      const { spots } = atlas(INSTRUMENT_IDS.slice(0, count).map((id) => HOMES[id]), room);
      expect(outside(spots, room), `${count} in ${room.width}x${room.height}`).toEqual([]);
      expect(deepest(spots), `${count} in ${room.width}x${room.height}`).toBeLessThan(0.1);
    });
  });

  it('builds a fence that fits', () => {
    each([3, 5, 8, 12], (room, count) => {
      const { rows, cols, plank } = fence(count, room);
      expect(rows * cols).toBeGreaterThanOrEqual(count);
      expect(cols * plank.width).toBeLessThanOrEqual(room.width);
      expect(rows * plank.height).toBeLessThanOrEqual(room.height);
      expect(plank.width, `${count} in ${room.width}x${room.height}`).toBeGreaterThanOrEqual(LEAST);
    });
  });
});

describe('discover: tunes', () => {
  it.each(INSTRUMENT_IDS)('%s plays a short tune that every device can play', (id) => {
    const tune = TUNES[id];
    expect(tune.length).toBeGreaterThan(4);
    expect(tune.filter(({ pitch }) => pitch < 36 || pitch > 96)).toEqual([]);
    expect(tune.filter(({ seconds }) => seconds > 4)).toEqual([]);
    expect(lengthOf(tune)).toBeLessThan(8000);
  });
});
