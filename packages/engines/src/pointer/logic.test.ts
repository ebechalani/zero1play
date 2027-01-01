import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type PlanContext, type Resource } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { layBlanket, mayStay } from './blanket.ts';
import { FAR, hidingPlaces, moved, sightOf, toWindow, towards, toWorld, WORLD, zoomAt } from './camera.ts';
import { BLANKETS, pointer, type PointerConfig } from './logic.ts';
import { gaitOf, MOST, type HandsRound, type PointerRound, type SidesRound, type TouchRound, type ZoomRound } from './plan.ts';
import { landscape } from './scenes.ts';
import { alongSlide, planSlides } from './slides.ts';
import { kindTime, meet, press } from './together.ts';
import { call, enter, meant, poseOf, walk, type Walker } from './wander.ts';

const LEVELS: Difficulty[] = [1, 2, 3];
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

const FRUITS = ['apple', 'pear', 'lemon', 'cherry'];
const ANIMALS = ['cow', 'duck', 'frog', 'cat', 'bee'];
const picture = (id: string, subcategory: string): Resource =>
  zResource.parse({
    id, version: 1, kind: 'object', name: { en: id }, category: 'test', subcategory, attributes: id === 'bee' ? { movement: 'fly' } : {},
    image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 1 },
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  });
const LIBRARY = new Map([...FRUITS.map((id) => picture(id, 'fruit')), ...ANIMALS.map((id) => picture(id, 'animal'))].map((resource) => [resource.id, resource]));

function plan<Round extends PointerRound>(config: Partial<PointerConfig>, difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): Round[] {
  return pointer.plan(pointer.schema.parse({ items: [...LIBRARY.keys()], ...config }), {
    lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => LIBRARY.get(id),
    rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
  }) as Round[];
}

describe('left and right', () => {
  it('gives both baskets as much, and the signs always tell the truth', () => {
    for (const difficulty of LEVELS)
      for (const seed of SEEDS)
        for (const { signs, things, swapAt } of plan<SidesRound>({ mode: 'sides' }, difficulty, seed)) {
          expect(signs.left.some((id) => signs.right.includes(id))).toBe(false);
          const isFruit = (id: string) => FRUITS.includes(id);
          things.forEach(({ id, side }, i) => {
            const shown = signs[(swapAt !== null && i >= swapAt) === (side === 'left') ? 'right' : 'left'];
            if (difficulty === 1) expect(shown).toEqual([id]);
            else expect(isFruit(shown[0])).toBe(isFruit(id));
          });
          expect(swapAt === null).toBe(difficulty < 3);
          for (const side of ['left', 'right']) expect(things.filter((thing) => thing.side === side).length).toBeGreaterThan(1);
        }
  });
  it('sends also a single thing to either side', () => {
    const levels = { ...pointer.schema.parse({}).levels };
    levels[1] = { ...levels[1], count: 1 };
    const sides = SEEDS.flatMap((seed) => plan<SidesRound>({ mode: 'sides', levels }, 1, seed).map(({ things }) => things[0].side));
    expect(new Set(sides).size).toBe(2);
  });
  it('fits its toys into every stage, and the slides end in the baskets', () => {
    for (const [width, height] of [[340, 380], [560, 250], [360, 480], [900, 700], [1500, 900]]) {
      const { thing, plate, tubs, mouse, slides } = planSlides(width, height);
      for (const box of [thing, plate, tubs.left, tubs.right, mouse]) {
        expect(box.x).toBeGreaterThanOrEqual(-1);
        expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
        expect(box.y).toBeGreaterThanOrEqual(-1);
        expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
      }
      expect(mouse.width / 2).toBeGreaterThanOrEqual(48);
      const [x] = alongSlide(slides.right, 1);
      expect(x).toBeCloseTo(tubs.right.x + tubs.right.width / 2);
    }
  });
});

describe('friends to touch', () => {
  it('meets different friends, and more of them on higher levels', () => {
    const sizes = LEVELS.map((difficulty) => plan<TouchRound>({ mode: 'touch' }, difficulty, 5).map(({ friends }) => friends.length));
    expect(sizes).toEqual([[3, 4, 5], [5, 6, 7], [7, 8, 9]]);
    const [round] = plan<TouchRound>({ mode: 'touch' }, 1, 5);
    expect(new Set(round.friends.map(({ id }) => id)).size).toBe(3);
  });
  it('sends nobody up into the sky who has no wings', () => {
    const gait = (kind: Resource['kind'], subcategory: string, attributes = {}) => gaitOf({ ...picture('one', subcategory), kind, attributes });
    expect(gait('animal', 'small', { movement: 'hop' })).toBe('hop');
    expect(gait('animal', 'pets')).toBe('walk');
    expect(gait('animal', 'insects')).toBe('fly');
    expect(gait('object', 'toys')).toBe('float');
    const room = { width: 900, height: 420, size: 120 };
    const cat = enter('walk', [], room, createRng(4));
    // Somebody taps on a cloud: the cat comes, but stays on the meadow.
    call(cat, room, 700, 20);
    expect(cat.toX * (room.width - room.size) + room.size / 2).toBeCloseTo(700);
    expect(cat.toY).toBeGreaterThanOrEqual(0.6);
  });
  it('nobody ever leaves the stage or stands still for good', () => {
    const room = { width: 700, height: 420, size: 120 };
    for (const gait of ['fly', 'swim', 'hop', 'walk', 'crawl', 'float'] as const) {
      const rng = createRng(3);
      const walkers: Walker[] = [];
      for (let i = 0; i < 3; i++) walkers.push(enter(gait, walkers, room, rng));
      let way = 0;
      for (let step = 0; step < 60 * 60; step++) {
        const before = walkers[0].x;
        for (const walker of walkers) walk(walker, walkers, room, 1, rng, 1 / 60);
        way += Math.abs(walkers[0].x - before);
        for (const walker of walkers) {
          const { left: x, top: y } = poseOf(walker, room);
          expect(x).toBeGreaterThan(-60);
          expect(x).toBeLessThan(640);
          expect(y).toBeGreaterThan(-60);
          expect(y).toBeLessThan(360);
        }
      }
      // Once from edge to edge in a minute, at the very least.
      expect(way).toBeGreaterThan(1);
    }
  });
  it('a finger beside a friend means the friend, and one far away means nobody', () => {
    const room = { width: 700, height: 420, size: 120 };
    const friend = enter('walk', [], room, createRng(1));
    const { left, top } = poseOf(friend, room);
    const [x, y] = [left + 60, top + 60];
    const friends = new Map([['a', friend]]);
    expect(meant(friends, room, x + 60, y, 1.5)).toBe('a');
    expect(meant(friends, room, x > 350 ? x - 320 : x + 320, y, 1.5)).toBeUndefined();
  });
});

describe('the blanket', () => {
  it('covers the whole picture with the number of patches that was asked for, or a few more', () => {
    for (const ratio of [0.85, 1.2, 1.5])
      for (let count = 4; count <= MOST.patches; count++) {
        const { cols, rows, patches } = layBlanket(count, 0.25, ratio, count);
        expect(patches).toHaveLength(cols * rows);
        expect(Math.abs(patches.length - count)).toBeLessThanOrEqual(Math.max(2, count * 0.2));
        expect(new Set(patches.map(({ x, y }) => `${x} ${y}`)).size).toBe(patches.length);
      }
  });
  it('lets the last few crumbs fly by themselves, but never the first ones', () => {
    for (const difficulty of LEVELS) expect(mayStay(12, difficulty)).toBeLessThan(4);
  });
  it('gets smaller patches from level to level and from round to round', () => {
    for (const mode of ['wipe', 'tap', 'double'] as const) {
      const first = LEVELS.map((difficulty) => (plan({ mode }, difficulty, 1) as { patches: number }[]).map(({ patches }) => patches));
      expect(first[0][0]).toBeLessThan(first[1][0]);
      expect(first[1][0]).toBeLessThan(first[2][0]);
      for (const patches of first) expect(patches).toEqual([...patches].sort((a, b) => a - b));
    }
    expect(BLANKETS).toContain('doors');
  });
});

describe('looking closer', () => {
  const windows = [{ width: 300, height: 260 }, { width: 420, height: 230 }, { width: 340, height: 420 }, { width: 1200, height: 760 }];
  it('looks for different things, and nothing else looks like them', () => {
    for (const difficulty of LEVELS)
      for (const seed of SEEDS)
        for (const { ids, others } of plan<ZoomRound>({ mode: 'zoom' }, difficulty, seed)) {
          expect(new Set([...ids, ...others]).size).toBe(ids.length + others.length);
          expect(others).toHaveLength([0, 1, 3][difficulty - 1]);
        }
  });
  it('tells teachers when there are fewer pictures than things to look for', () => {
    const config = pointer.schema.parse({ mode: 'zoom', items: FRUITS });
    const check = (count: number | null) => pointer.validate!({ ...config, levels: { ...config.levels, 3: { ...config.levels[3], count } } }, {
      lang: 'en', numerals: 'western', difficulty: 1, rng: createRng(1), catalog: EMPTY_CATALOG, resource: (id) => LIBRARY.get(id),
      rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
    }).map(({ level }) => level);
    expect([check(null), check(4), check(5)]).toEqual([[], [], ['warning']]);
  });
  it('keeps the point below the finger, and never looks past the edge', () => {
    for (const view of windows) {
      const { most } = sightOf(view, 3);
      const point = { x: view.width * 0.55, y: view.height * 0.5 };
      const nearer = zoomAt(FAR, view, 2, point, most);
      const [before, after] = [toWorld(point, FAR, view), toWorld(point, nearer, view)];
      expect(after.x).toBeCloseTo(before.x, 3);
      expect(after.y).toBeCloseTo(before.y, 3);
      // Also on the way there.
      expect(toWorld(point, towards(FAR, nearer, 0.3), view).x).toBeCloseTo(before.x, 3);
      const corner = moved(nearer, view, 1e5, 1e5, most);
      expect(toWorld({ x: 0, y: 0 }, corner, view).x).toBeCloseTo(0);
      expect(zoomAt(nearer, view, 0.001, point, most).zoom).toBe(1);
      expect(zoomAt(nearer, view, 1000, point, most).zoom).toBe(most);
    }
  });
  it('everything can come into the window as large as a fingertip, wherever it hides', () => {
    for (const view of windows)
      for (const difficulty of LEVELS)
        for (const scene of [0, 1, 2])
          for (const [x, y] of landscape(scene).spots) {
            const { size, near, most } = sightOf(view, difficulty);
            const place = { x, y: y - size / 2 };
            const camera = zoomAt(FAR, view, near, toWindow(place, FAR, view), most);
            const there = moved(camera, view, view.width / 2 - toWindow(place, camera, view).x, view.height / 2 - toWindow(place, camera, view).y, most);
            const at = toWindow(place, there, view);
            expect(at.x).toBeGreaterThan(20);
            expect(at.x).toBeLessThan(view.width - 20);
            expect(at.y).toBeGreaterThan(15);
            expect(at.y).toBeLessThan(view.height - 10);
          }
  });
  it('hides the next thing somewhere else', () => {
    const { spots } = landscape(1);
    for (const seed of SEEDS) {
      const places = hidingPlaces(spots, 5, createRng(seed));
      expect(places).toHaveLength(5);
      for (const [i, place] of places.slice(1).entries()) expect(Math.hypot(place.x - places[i].x, place.y - places[i].y)).toBeGreaterThan(300);
    }
    for (const scene of [0, 1, 2]) {
      expect(landscape(scene).spots.length).toBeGreaterThanOrEqual(MOST.count + 3);
      for (const [x, y] of landscape(scene).spots) expect(x > 60 && x < WORLD.width - 60 && y > 50 && y < WORLD.height - 40).toBe(true);
    }
  });
});

describe('both hands', () => {
  it('has less and less time between the two hands', () => {
    expect(LEVELS.map((difficulty) => plan<HandsRound>({ mode: 'both-hands' }, difficulty, 1)[0].within)).toEqual([700, 400, 200]);
  });
  it('knows together from one after the other', () => {
    const first = press({}, 'left', 1000);
    expect(meet(first, 200)).toEqual({ kind: 'waiting' });
    expect(meet(press(first, 'right', 1200), 200)).toEqual({ kind: 'both', gap: 200 });
    expect(meet(press(first, 'right', 1201), 200)).toEqual({ kind: 'late', gap: 201 });
    // Whoever drums on one pad starts anew with every beat.
    expect(meet(press(press(first, 'left', 1900), 'right', 1950), 200)).toEqual({ kind: 'both', gap: 50 });
  });
  it('gets patient with somebody who misses again and again', () => {
    expect([0, 1, 2, 3, 9].map((misses) => kindTime(200, misses))).toEqual([200, 200, 320, 512, 4000]);
  });
});

describe('the rounds', () => {
  it('follow the rules of the activity', () => {
    for (const mode of ['touch', 'wipe', 'tap', 'double', 'sides', 'zoom', 'both-hands'] as const) {
      expect(plan({ mode }, 2, 1, { rounds: 5 })).toHaveLength(5);
      expect(plan({ mode }, 2, 9)).toEqual(plan({ mode }, 2, 9));
    }
    expect((plan({ mode: 'wipe' }, 1, 4, { shuffle: false }) as { id: string }[]).map(({ id }) => id)).toEqual(FRUITS.slice(0, 3));
  });
});
