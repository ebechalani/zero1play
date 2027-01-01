import { createRng, EMPTY_CATALOG, zCatalog, zResource, type Difficulty, type PlanContext, type Resource } from '@zero1/core';
import { CORE_RESOURCES } from '@zero1/content/resources/index.ts';
import { describe, expect, it } from 'vitest';
import { APART, changeAt, NEEDS_LOOK, pictureOf, placesOf, type Kind } from './changes.ts';
import { planAlbum, planBench } from './layout.ts';
import { differences, type DetailRound, type DifferencesConfig, type TwoRound } from './logic.ts';
import { bestPoint, interestOf, lookAt, settle } from './looks.ts';
import { boxOf, distance, overlap, UNITS, unitOf } from './scene.ts';

const time = '2026-01-01T00:00:00.000Z';
const LIBRARY = new Map(
  CORE_RESOURCES.map(({ ages, ...seed }): [string, Resource] => [
    seed.id,
    zResource.parse({ ...seed, version: 1, ageRange: ages, image: { hash: Buffer.from(seed.id).toString('hex').padEnd(64, '0').slice(0, 64), mime: 'image/svg+xml', bytes: 10 }, createdAt: time, updatedAt: time }),
  ]),
);
const FARM = ['cow', 'horse', 'sheep', 'hen', 'chick', 'duck', 'goat', 'rabbit', 'dog', 'cat', 'tractor', 'tree', 'house', 'flower', 'mushroom', 'butterfly', 'bee', 'cloud', 'kite', 'airplane'];
const SEA = ['fish', 'whale', 'octopus', 'turtle', 'crab', 'dolphin'];
const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);

const context = (difficulty: Difficulty, seed: number, rounds: number | null = null): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => LIBRARY.get(id),
  rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const config = (items: string[], places: string[], more: object = {}): DifferencesConfig => differences.schema.parse({ items, places, ...more });
const POOLS = [config(FARM, ['bg-farm']), config(SEA, ['bg-underwater']), config(['cow', 'tree', 'balloon'], []), config([...FARM, ...SEA, 'rocket', 'planet', 'star'], ['bg-space', 'bg-underwater', 'bg-city'])];

const twoRounds = (made: DifferencesConfig, difficulty: Difficulty, seed: number) => differences.plan(made, context(difficulty, seed)) as TwoRound[];
const detailRounds = (made: DifferencesConfig, difficulty: Difficulty, seed: number) => differences.plan({ ...made, mode: 'detail' }, context(difficulty, seed)) as DetailRound[];
type Planned<R> = { round: R; difficulty: Difficulty; made: DifferencesConfig }[];
/** Every round of every kind of picture, at every level. */
const all = <R,>(play: (made: DifferencesConfig, difficulty: Difficulty, seed: number) => R[]): Planned<R> =>
  POOLS.flatMap((made) => LEVELS.flatMap((difficulty) => SEEDS.flatMap((seed) => play(made, difficulty, seed).map((round) => ({ round, difficulty, made })))));
const TWO = all(twoRounds);
const DETAIL = all(detailRounds);

describe('the landscape', () => {
  it('stays inside of the picture, hides nothing, and nothing is too small for a phone', () => {
    for (const { round } of TWO) {
      for (const thing of round.things) {
        const box = boxOf(thing);
        expect(Math.min(box.left, box.top)).toBeGreaterThanOrEqual(-0.01);
        expect(box.right).toBeLessThanOrEqual(UNITS.width + 0.01);
        expect(box.bottom).toBeLessThanOrEqual(UNITS.height + 0.01);
        expect(thing.size).toBeGreaterThan(0.45);
      }
      round.things.forEach((thing, i) => {
        for (const front of round.things.slice(i + 1)) expect(overlap(boxOf(thing), boxOf(front))).toBeLessThan(0.17 * thing.size ** 2);
      });
    }
  });
  it('sets clouds into the sky and cows onto the meadow', () => {
    for (const seed of SEEDS) {
      for (const { things } of twoRounds(POOLS[0], 3, seed)) {
        for (const { id, y, floats } of things) {
          const isInTheAir = ['butterfly', 'bee', 'cloud', 'kite', 'airplane'].includes(id);
          expect(floats, id).toBe(isInTheAir);
          if (isInTheAir) expect(y, id).toBeLessThan(0.56);
          else expect(y, id).toBeGreaterThan(0.7);
        }
      }
    }
  });
  it('lets fish swim in the sea, and nobody else', () => {
    for (const seed of SEEDS) {
      for (const { placeId, things } of twoRounds(POOLS[3], 2, seed)) {
        const isSea = placeId === 'bg-underwater';
        for (const { id } of things) expect(SEA.includes(id), `${id} in ${placeId}`).toBe(isSea);
      }
    }
  });
});

describe('two pictures', () => {
  it('differ in exactly as many places as the level says, far enough from each other', () => {
    for (const { round, difficulty, made } of TWO) {
      expect(round.changes.length).toBe(made.levels[difficulty].changes);
      expect(new Set(round.changes.map(({ at }) => at)).size).toBe(round.changes.length);
      const spots = round.changes.map((change) => placesOf(round.things, change));
      spots.forEach((one, i) => spots.slice(i + 1).forEach((other) => one.forEach((a) => other.forEach((b) => expect(distance(a, b)).toBeGreaterThan(APART * 0.85)))));
    }
  });
  it('never differ only in colours, and every change can also be shown without them', () => {
    for (const { round } of TWO) {
      expect(round.changes.filter(({ edit }) => edit.kind === 'color').length).toBeLessThanOrEqual(round.changes.length / 2);
      for (const { edit, plain } of round.changes) {
        if (NEEDS_LOOK.includes(edit.kind)) expect(plain && NEEDS_LOOK.includes(plain.kind)).toBe(false);
        else expect(plain).toBeUndefined();
      }
    }
    const made = { ...POOLS[0], kinds: ['color'] as Kind[] };
    for (const seed of SEEDS) for (const { changes } of twoRounds(made, 2, seed)) expect(changes.some(({ edit }) => edit.kind !== 'color')).toBe(true);
  });
  it('are different at every change, and the same everywhere else', () => {
    for (const { round } of TWO) {
      const [one, other] = ([0, 1] as const).map((side) => new Map(pictureOf(round.things, round.changes, side).map((thing) => [thing.at, JSON.stringify(thing)])));
      round.things.forEach((_, at) => {
        const isChanged = round.changes.some((change) => change.at === at);
        expect(one.get(at) !== other.get(at)).toBe(isChanged);
      });
      for (const { at, edit } of round.changes) {
        const thing = round.things[at];
        if (edit.kind === 'size') expect(edit.size / thing.size).toBeLessThan(0.7);
        if (edit.kind === 'other') expect(edit.id).not.toBe(thing.id);
        if (edit.kind === 'move') expect(distance(thing, { ...thing, x: edit.x, y: edit.y })).toBeGreaterThan(APART * 0.95);
      }
    }
  });
  it('show every kind of change, sooner or later', () => {
    const seen = new Set<string>();
    for (const { round } of TWO) for (const { edit } of round.changes) seen.add(edit.kind);
    expect([...seen].sort()).toEqual(['color', 'gone', 'move', 'other', 'size', 'turn']);
  });
  it('are touched at the change that is meant, on the smallest phone as well', () => {
    const { picture } = planAlbum({ width: 340, height: 380 });
    const unit = unitOf(picture.width, picture.height);
    for (const { round } of TWO) {
      round.changes.forEach((change, index) => {
        for (const { x, y, size } of placesOf(round.things, change)) {
          const point = { x: x * picture.width, y: y * picture.height - (size * unit) / 2 };
          expect(changeAt(round.things, round.changes, point, { x: picture.width, y: picture.height, unit }, 32)).toBe(index);
        }
      });
    }
  });
});

describe('a detail', () => {
  it('belongs to one thing only, and is among the marked places', () => {
    for (const { round, difficulty, made } of DETAIL) {
      expect(new Set(round.things.map(({ id }) => id)).size).toBe(round.things.length);
      expect(round.points.length).toBeGreaterThan(0);
      if (made.levels[difficulty].marks === 'all') expect(round.marks).toEqual([]);
      else expect(round.marks).toContain(round.target);
      if (difficulty === 1) expect(round.marks.length).toBe(3);
    }
  });
  it('is another thing in every round, as long as there are enough', () => {
    for (const seed of SEEDS) {
      const rounds = detailRounds(POOLS[0], 1, seed);
      expect(new Set(rounds.map(({ things, target }) => things[target].id)).size).toBe(rounds.length);
    }
  });
  it('gets smaller from level to level', () => {
    const size = (level: Difficulty) => Math.max(...detailRounds(POOLS[0], level, 3).map(({ radius }) => radius));
    expect(size(1)).toBeGreaterThan(size(2));
    expect(size(2)).toBeGreaterThan(size(3));
    for (const { round, difficulty } of DETAIL) expect(round.isTricky).toBe(difficulty === 3);
  });
});

describe('what a picture tells', () => {
  const SIDE = 20;
  const paint = (color: (x: number, y: number) => [number, number, number] | null) => {
    const pixels = new Uint8ClampedArray(SIDE * SIDE * 4);
    for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) pixels.set([...(color(x, y) ?? [0, 0, 0]), color(x, y) ? 255 : 0], (y * SIDE + x) * 4);
    return pixels;
  };
  const ball = lookAt(paint(() => [240, 240, 245]));
  const flag = lookAt(paint((x) => (x < 10 ? [220, 30, 30] : [30, 30, 220])));

  it('knows what looks the same in a mirror, and what has no colour', () => {
    expect([ball.turns, ball.color < 0.1]).toEqual([0, true]);
    expect([flag.turns, flag.color > 0.5]).toEqual([1, true]);
    // The same picture further to the left is as symmetrical as before.
    expect(lookAt(paint((x) => (x < 8 ? [240, 240, 245] : null))).turns).toBe(0);
  });
  it('takes the other change when nobody would see the first one', () => {
    const changes = [{ at: 0, side: 1, edit: { kind: 'turn' }, plain: { kind: 'gone' } }, { at: 1, side: 0, edit: { kind: 'color', hue: 180 }, plain: { kind: 'gone' } }] as const;
    const kinds = (look: typeof ball | null) => settle([...changes], () => look).map(({ edit }) => edit.kind);
    expect(kinds(ball)).toEqual(['gone', 'gone']);
    expect(kinds(flag)).toEqual(['turn', 'color']);
    expect(kinds(null)).toEqual(['gone', 'gone']);
  });
  it('finds the point with something to see', () => {
    expect(interestOf(flag, { x: -0.3, y: 0 }, 0.1)).toBeCloseTo(0);
    expect(bestPoint(flag, [{ x: -0.3, y: 0 }, { x: 0, y: 0 }, { x: 0.3, y: 0.1 }], 0.15)).toEqual({ x: 0, y: 0 });
    expect(bestPoint(null, [{ x: 0.1, y: 0.2 }], 0.15)).toEqual({ x: 0.1, y: 0.2 });
    // For sharp eyes it shows less, but never nothing.
    const [middle, beside, nothing] = [{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: -0.3, y: 0 }];
    expect(bestPoint(flag, [middle, beside, nothing], 0.15)).toEqual(middle);
    expect(bestPoint(flag, [middle, beside, nothing], 0.15, true)).toEqual(beside);
  });
});

describe('the room', () => {
  const STAGES = [[340, 380], [560, 250], [366, 560], [1000, 560], [1024, 600], [1500, 900], [700, 700]].map(([width, height]) => ({ width, height }));
  it('fits every stage', () => {
    for (const stage of STAGES) {
      const { picture, isTall, rim, spine } = planAlbum(stage);
      expect((isTall ? picture.width : 2 * picture.width + spine) + 2 * rim).toBeLessThanOrEqual(stage.width);
      expect((isTall ? 2 * picture.height + spine : picture.height) + 2 * rim).toBeLessThanOrEqual(stage.height);
      const bench = planBench(stage);
      expect(bench.album.x + bench.picture.width + 2 * bench.rim).toBeLessThanOrEqual(stage.width + 1);
      expect(bench.album.y + bench.picture.height + 2 * bench.rim).toBeLessThanOrEqual(stage.height + 1);
      expect(Math.min(bench.album.x, bench.album.y, bench.question.x, bench.question.y)).toBeGreaterThanOrEqual(0);
      expect(unitOf(bench.picture.width, bench.picture.height)).toBeGreaterThan(50);
    }
  });
});

describe('a new activity', () => {
  const pictures = ['cow', 'sheep', 'tree'].map((id) => LIBRARY.get(id)!);
  const palette = { primary: '#2F6BFF', secondary: '#2F6BFF', accent: '#2F6BFF' };
  const catalog = zCatalog.parse({ themes: [{ id: 'space', name: { en: 'Space' }, palette, backgroundId: 'bg-space', objectIds: ['star'] }, { id: 'farm', name: { en: 'Farm' }, palette, backgroundId: 'bg-farm', objectIds: ['cow', 'sheep'] }] });
  it('takes place where the pictures belong, or where the teacher says', () => {
    expect(differences.createConfig({ resources: pictures, catalog }).places).toEqual(['bg-farm']);
    expect(differences.createConfig({ resources: [...pictures, LIBRARY.get('bg-city')!], catalog })).toMatchObject({ places: ['bg-city'], items: ['cow', 'sheep', 'tree'] });
    expect(differences.createConfig({ resources: pictures, catalog: EMPTY_CATALOG }).places).toEqual([]);
  });
});

it('the friend says that the small piece is turned, and only then', () => {
  const settings = config(FARM, ['bg-farm'], { mode: 'detail', levels: { 3: { marks: 'all', rounds: 8 } } });
  const rounds = differences.plan(settings, context(3, 1)) as DetailRound[];
  expect(rounds.some(({ turns }) => turns > 0)).toBe(true);
  for (const round of rounds) expect(differences.instructions!(settings, 3, round).en).toBe(round.turns > 0 ? 'This piece is turned. Where is it in the picture?' : 'Where is this in the picture?');
});
