import { describe, expect, it } from 'vitest';
import type { Reward, RoomItem } from '@zero1/core';
import * as placing from './placing.ts';
import { depthOf, depthOnFloor, depthOnSeat, freeSpot, isHidden, isInFront, isOnWall, moveTo, nudge, outlineOf, pointOf, replace, seatOf, settle, sizesOf, takeOut, tidy, toFront, type Placed } from './placing.ts';
import { thingOf } from './things.ts';

const TYPES: Record<string, Reward['type']> = { pet: 'pet', deco: 'decoration', plant: 'plant', tree: 'plant', invention: 'invention' };
const thing = (art: string) => thingOf({ id: art, art, type: TYPES[art.split('-')[0]] ?? 'furniture' } as Reward)!;
const put = (art: string, x: number, y: number, extra: Partial<RoomItem> = {}): Placed => ({
  thing: thing(art),
  item: moveTo({ id: art, rewardId: art, x: 0, y: 0, scale: 1, flip: false, ...extra }, { x, y }),
});
/** Profiles keep four digits, which is not quite a whole unit. */
const spotOf = (item: RoomItem) => {
  const { x, y } = placing.spotOf(item);
  return { x: Math.round(x), y: Math.round(y) };
};
/** The same thing after a rule has moved it. */
const after = (one: Placed, item: RoomItem): Placed => ({ ...one, item });
const drop = (one: Placed, ...room: Placed[]) => spotOf(settle(one, room));
const inFrontOf = (a: Placed, b: Placed, room: Placed[]) => depthOf(a, room) > depthOf(b, room);

describe('letting something go', () => {
  it('never leaves the room, wherever somebody drops it', () => {
    for (const art of ['bed', 'pet-fish-bowl', 'rug', 'deco-lights', 'tent-play', 'bookshelf'])
      for (const [x, y] of [[-500, -500], [2500, -500], [-500, 2500], [2500, 2500], [800, 450]])
        for (const flip of [false, true]) {
          const one = put(art, 800, 700, { flip, scale: 9 });
          // The profile itself only keeps places from 0 to 1.
          const { left, right, top, bottom } = outlineOf(after(one, settle(after(one, moveTo(one.item, { x, y })), [])));
          expect(left, art).toBeGreaterThanOrEqual(-1);
          expect(right, art).toBeLessThanOrEqual(1601);
          expect(top, art).toBeGreaterThanOrEqual(0);
          expect(bottom, art).toBeLessThanOrEqual(907);
        }
  });

  it('puts furniture on the floor, pictures on the wall and rugs flat on the ground', () => {
    expect(drop(put('sofa', 800, 200)).y).toBe(612);
    expect(outlineOf(after(put('deco-clock', 800, 850), settle(put('deco-clock', 800, 850), []))).bottom).toBeLessThanOrEqual(547);
    expect(outlineOf(after(put('rug', 800, 100), settle(put('rug', 800, 100), []))).top).toBeGreaterThanOrEqual(603);
  });

  it('lets a cat land on the sofa, and not in the air above it', () => {
    const sofa = put('sofa', 1100, 700);
    const seat = drop(put('pet-cat', 1100, 560), sofa);
    expect(seat.y).toBeLessThan(700);
    expect(seat.y).toBeGreaterThan(560);
    // Next to the sofa it falls to the floor.
    expect(drop(put('pet-cat', 600, 560), sofa).y).toBe(612);
  });

  it('puts small things on the window sill, but not large ones', () => {
    expect(drop(put('plant-cactus', 400, 380)).y).toBe(403);
    expect(drop(put('plant-monstera', 400, 380)).y).toBeGreaterThan(300);
    expect(drop(put('bed', 400, 380)).y).toBe(612);
  });

  it('lets something stand before a large thing that would hide it', () => {
    const tent = put('tent-play', 1200, 860);
    expect(drop(put('pet-dog', 1200, 700), tent).y).toBe(860);
    expect(drop(put('pet-dog', 700, 700), tent).y).toBe(700);
  });
});

describe('sizes', () => {
  it('keeps everything large enough for a finger and small enough for the room', () => {
    for (const art of ['pet-fish-bowl', 'bookshelf', 'deco-bunting', 'rug', 'lamp-moon']) {
      const { min, max } = sizesOf(thing(art));
      const small = outlineOf(put(art, 800, 700, { scale: min }));
      expect(Math.max(small.right - small.left, small.bottom - small.top), art).toBeGreaterThanOrEqual(84 - 1);
      expect(min).toBeLessThanOrEqual(1);
      expect(max).toBeGreaterThanOrEqual(1);
      expect(max).toBeLessThanOrEqual(2);
    }
  });
});

describe('moving with the arrow keys', () => {
  it('goes step by step and stops at the walls', () => {
    const bed = put('bed', 800, 700);
    expect(spotOf(nudge(bed, [bed], 20, 0))).toEqual({ x: 820, y: 700 });
    const atWall = after(bed, nudge(bed, [bed], 5000, 0));
    expect(outlineOf(atWall).right).toBeCloseTo(1600, 0);
    expect(spotOf(nudge(bed, [bed], 0, 5000)).y).toBe(884);
  });

  it('climbs onto a table at the back of the floor, and comes down again', () => {
    const desk = put('desk', 800, 640);
    const fish = put('pet-fish-bowl', 830, 620);
    const up = after(fish, nudge(fish, [desk, fish], 0, -20));
    expect(spotOf(up.item).y).toBeLessThan(560);
    expect(spotOf(nudge(up, [desk, up], 0, 20)).y).toBe(640);
    // Over the edge of the table it falls down as well.
    expect(spotOf(nudge(up, [desk, up], 400, 0)).y).toBe(640);
    // A cat is too large for this table.
    const cat = put('pet-cat', 830, 620);
    expect(spotOf(nudge(cat, [desk, cat], 0, -20)).y).toBe(612);
  });
});

describe('things on other things', () => {
  const sofa = put('sofa', 800, 700);
  const cat = after(put('pet-cat', 780, 600), settle(put('pet-cat', 780, 600), [sofa]));
  const room = [sofa, cat];
  const find = (items: RoomItem[], id: string) => spotOf(items.find((item) => item.id === id)!);

  it('come along when it is moved, turned or resized', () => {
    const moved = replace(room, moveTo(sofa.item, { x: 1000, y: 800 }));
    expect(find(moved, 'pet-cat').x).toBeCloseTo(980, 0);
    expect(find(moved, 'pet-cat').y - spotOf(cat.item).y).toBeCloseTo(100, 0);
    expect(find(replace(room, { ...sofa.item, flip: true }), 'pet-cat').x).toBeCloseTo(820, 0);
    const grown = replace(room, { ...sofa.item, scale: 1.5 });
    expect(find(grown, 'pet-cat').y).toBeCloseTo(700 - (700 - spotOf(cat.item).y) * 1.5, 0);
  });

  it('come down to the floor when it is put away', () => {
    expect(find(takeOut(room, 'sofa'), 'pet-cat').y).toBeCloseTo(700, 0);
    expect(takeOut(room, 'pet-cat')).toEqual([sofa.item]);
  });

  it('give the child a seat that turns along', () => {
    expect(seatOf(sofa)!.y).toBeLessThan(700);
    expect(seatOf(put('desk', 800, 700))).toBeNull();
    const swing = put('tent-play', 800, 700, { flip: true });
    expect(seatOf(swing)!.x).toBeLessThan(800);
  });
});

describe('what is in front of what', () => {
  it('goes from the wall over the rugs to the front of the floor', () => {
    const [clock, cactus, rug, bed, dog] = [put('deco-clock', 800, 300), put('plant-cactus', 400, 403), put('rug', 800, 880), put('bed', 800, 640), put('pet-dog', 800, 800)];
    const room = [dog, bed, rug, cactus, clock];
    expect([...room].sort((a, b) => depthOf(a, room) - depthOf(b, room))).toEqual([clock, cactus, rug, bed, dog]);
    expect(depthOnFloor(700)).toBeGreaterThan(depthOf(bed, room));
    expect(depthOnFloor(700)).toBeLessThan(depthOf(dog, room));
  });

  it('keeps a cat before its own sofa, and behind what stands before the sofa', () => {
    const sofa = put('sofa', 800, 700);
    const cat = after(put('pet-cat', 800, 600), settle(put('pet-cat', 800, 600), [sofa]));
    const plant = put('plant-monstera', 850, 720);
    const room = [plant, cat, sofa];
    expect(inFrontOf(cat, sofa, room)).toBe(true);
    expect(inFrontOf(plant, cat, room)).toBe(true);
    expect(depthOnSeat(sofa, room)).toBeGreaterThan(depthOf(cat, room));
    expect(depthOnSeat(sofa, room)).toBeLessThan(depthOf(plant, room));
  });

  it('brings something to the front with one step', () => {
    const [bed, tent] = [put('bed', 800, 640), put('tent-play', 820, 860)];
    const room = [bed, tent];
    expect(isInFront(bed, room)).toBe(false);
    const items = toFront(room, 'bed');
    const next = [bed, tent].map((one) => after(one, items.find(({ id }) => id === one.item.id)!));
    const sorted = items.map(({ id }) => next.find(({ item }) => item.id === id)!);
    expect(isInFront(next[0], sorted)).toBe(true);
  });
});

describe('light and shadow', () => {
  it('hangs on the wall only what does not stand on anything', () => {
    const own = (y: number): Placed => ({ ...put('deco-globe', 1200, y), thing: { ...thing('deco-globe'), kind: 'free' } });
    const [clock, cat, high, low] = [put('deco-clock', 900, 200), put('pet-cat', 400, 700), own(300), own(700)];
    const room = [clock, cat, high, low];
    expect(room.map((one) => isOnWall(depthOf(one, room)))).toEqual([true, false, true, false]);
  });

  it('shines from the lamp, also when it is turned around', () => {
    const [lamp, turned] = [put('desk', 800, 700), put('desk', 800, 700, { flip: true })];
    const [here, there] = [lamp, turned].map((one) => pointOf(one, one.thing.light!));
    expect(here.x).toBeLessThan(800);
    expect(there.x - 800).toBeCloseTo(800 - here.x);
    expect(here.y).toBeCloseTo(there.y);
  });
});

describe('a place for something new', () => {
  it('is free when there is space, and always inside', () => {
    const room = [put('bed', 300, 700), put('sofa', 1300, 700)];
    const spot = freeSpot(thing('pet-dog'), room);
    const own = outlineOf(put('pet-dog', spot.x, spot.y));
    for (const other of room.map(outlineOf)) expect(own.left >= other.right || own.right <= other.left || own.top >= other.bottom).toBe(true);
    const picture = freeSpot(thing('deco-painting'), []);
    expect(outlineOf(put('deco-painting', picture.x, picture.y)).left).toBeGreaterThanOrEqual(614);
  });

  it('is not behind the furniture for somebody who stands around', () => {
    const room = [put('sofa', 800, 760), put('rug', 400, 800), put('deco-clock', 1200, 300)];
    expect(isHidden({ x: 820, y: 700 }, room)).toBe(true);
    expect(isHidden({ x: 820, y: 800 }, room)).toBe(false);
    expect(isHidden({ x: 300, y: 700 }, room)).toBe(false);
  });

  it('is in the part of the room that is on the screen', () => {
    const { x } = freeSpot(thing('pet-dog'), [], { from: 1000, to: 1400 });
    expect(x).toBeGreaterThan(1000);
    expect(x).toBeLessThan(1400);
  });
});

describe('a stored room', () => {
  it('stays as it is when everything is in its place', () => {
    const sofa = put('sofa', 800, 700);
    const cat = after(put('pet-cat', 800, 600), settle(put('pet-cat', 800, 600), [sofa]));
    const room = [sofa, cat, put('deco-clock', 1000, 200), put('rug', 700, 750), put('plant-cactus', 400, 403)];
    expect(tidy(room)).toEqual(room.map(({ item }) => item));
  });

  it('finds a place again for what hangs in the air or leaves the room', () => {
    const [lost, flying] = tidy([put('bed', 0, 700), put('sofa', 900, 90)]);
    expect(outlineOf(after(put('bed', 0, 0), lost)).left).toBeGreaterThanOrEqual(-1);
    expect(spotOf(flying).y).toBe(612);
  });
});
