import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type PlanContext, type Resource } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { bestStone, explore, fadedHalf, fewFor, possibleWorlds, readingOf } from './explore.ts';
import { middleOf, neighboursOf, roomOf, stepsBetween, stoneBeside, stonesOf } from './hex.ts';
import { beachRoom, coldest, mapRoom } from './layout.ts';
import { treasure, type BeachRound, type MapRound, type TreasureRound } from './logic.ts';
import { inventWay, follow, same, squaresOf, type Leg } from './ways.ts';
import { pitchOf } from './warmth.ts';

const time = '2026-01-01T00:00:00.000Z';
const thing = (id: string): Resource => zResource.parse({ id, version: 1, kind: 'object', name: { en: id }, category: 'toys', createdAt: time, updatedAt: time });
const things = new Map(['key', 'ball', 'drum'].map((id) => [id, thing(id)]));
const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 25 }, (_, i) => i + 1);
const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => things.get(id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const plan = <R extends TreasureRound>(config: Record<string, unknown>, difficulty: Difficulty, seed: number, rules = {}) =>
  treasure.plan(treasure.schema.parse({ items: [...things.keys()], ...config }), context(difficulty, seed, rules)) as R[];

/** Walks from neighbour to neighbour, without knowing any formula. Neighbours touch each other on the screen. */
function walks(from: number, beach: { cols: number; rows: number }, turned: boolean): number[] {
  const middles = stonesOf(beach).map((stone) => middleOf(stone, beach, turned));
  const steps = middles.map(() => Infinity);
  steps[from] = 0;
  const queue = [from];
  for (const stone of queue) {
    middles.forEach((middle, other) => {
      if (steps[other] < Infinity || Math.hypot(middle.x - middles[stone].x, middle.y - middles[stone].y) > 1.01) return;
      steps[other] = steps[stone] + 1;
      queue.push(other);
    });
  }
  return steps;
}

describe('six-sided stones', () => {
  const beaches = [{ cols: 5, rows: 4 }, { cols: 7, rows: 6 }, { cols: 9, rows: 7 }, { cols: 4, rows: 3 }];
  it.each(beaches)('$cols x $rows: the distance is the shortest walk, lying and standing', (beach) => {
    for (const from of stonesOf(beach)) {
      const expected = stonesOf(beach).map((to) => stepsBetween(from, to, beach.cols));
      expect(walks(from, beach, false)).toEqual(expected);
      expect(walks(from, beach, true)).toEqual(expected);
    }
  });
  it('a stone in the middle has six neighbours, and one in a corner two or three', () => {
    expect(neighboursOf(8, { cols: 5, rows: 4 })).toEqual([3, 4, 7, 9, 13, 14]);
    expect(neighboursOf(0, { cols: 5, rows: 4 })).toHaveLength(2);
    expect(neighboursOf(4, { cols: 5, rows: 4 })).toHaveLength(3);
  });
  it('arrow keys lead to a stone in their direction, and to all of them', () => {
    const ways = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    for (const beach of beaches) for (const turned of [false, true]) {
      const reached = [0];
      for (const stone of reached) for (const [key, [dx, dy]] of Object.entries(ways)) {
        const next = stoneBeside(stone, key, beach, turned);
        if (next === null) continue;
        expect(stepsBetween(stone, next, beach.cols)).toBe(1);
        const [from, to] = [middleOf(stone, beach, turned), middleOf(next, beach, turned)];
        expect((to.x - from.x) * dx + (to.y - from.y) * dy).toBeGreaterThan(0.8);
        if (!reached.includes(next)) reached.push(next);
      }
      expect(reached).toHaveLength(beach.cols * beach.rows);
    }
    expect(stoneBeside(3, 'Enter', beaches[0], false)).toBeNull();
  });
  it('all stones lie inside of their room', () => {
    for (const beach of beaches) {
      for (const turned of [false, true]) {
        const room = roomOf(beach, turned);
        for (const stone of stonesOf(beach)) {
          const { x, y } = middleOf(stone, beach, turned);
          expect(Math.min(x, y)).toBeGreaterThanOrEqual(0.499);
          expect(x).toBeLessThanOrEqual(room.width - 0.499);
          expect(y).toBeLessThanOrEqual(room.height - 0.499);
        }
      }
    }
  });
});

describe('the clever explorer', () => {
  it('never loses the treasure out of sight, and finds it with few stones', () => {
    const beach = { cols: 9, rows: 7 };
    for (const hidden of [0, 8, 31, 44, 62]) {
      const turned = explore(beach, [hidden]);
      expect(turned.at(-1)).toBe(hidden);
      expect(turned.length).toBeLessThanOrEqual(6);
      turned.forEach((_, i) => expect(possibleWorlds(beach, turned.slice(0, i), [hidden])).toContainEqual([hidden]));
    }
  });
  it('finds two treasures as well', () => {
    const turned = explore({ cols: 9, rows: 7 }, [3, 51]);
    expect(turned).toEqual(expect.arrayContaining([3, 51]));
    expect(new Set(turned).size).toBe(turned.length);
  });
  it('turns the only stone that is left', () => {
    const beach = { cols: 5, rows: 4 };
    const [first, second] = explore(beach, [7]);
    const worlds = possibleWorlds(beach, [first, second], [7]);
    if (worlds.length === 1) expect(bestStone(beach, worlds)).toBe(7);
  });
  it('fades about half of the beach, and never a treasure', () => {
    const beach = { cols: 7, rows: 6 };
    for (const hidden of [[5], [20], [3, 39]]) {
      const faded = fadedHalf(beach, [17, 24], hidden);
      expect(faded).toHaveLength(20);
      expect(faded.filter((stone) => hidden.includes(stone) || stone === 17 || stone === 24)).toEqual([]);
    }
  });
});

describe('beaches', () => {
  const beaches = LEVELS.flatMap((level) => SEEDS.slice(0, 8).flatMap((seed) => plan<BeachRound>({}, level, seed).map((round) => ({ level, round }))));
  it('hide every treasure under a stone of its own, never under the first one', () => {
    for (const { round } of beaches) {
      const places = round.treasures.map(({ stone }) => stone);
      expect(new Set(places).size).toBe(round.tells === 'two' ? 2 : 1);
      expect(places.every((place) => place >= 0 && place < round.cols * round.rows && place !== round.first)).toBe(true);
    }
  });
  it('have the sizes of their levels, and help the youngest', () => {
    expect(new Set(beaches.map(({ level, round }) => `${level} ${round.cols}x${round.rows} ${round.tells}`))).toEqual(new Set(['1 5x4 glimmer', '2 7x6 colours', '3 9x7 numbers', '3 9x7 two']));
  });
  it('begin in another place every time, and never beside the treasure', () => {
    for (const level of LEVELS) expect(new Set(beaches.filter((beach) => beach.level === level).map(({ round }) => round.first)).size).toBeGreaterThan(3);
    for (const { round } of beaches) for (const { stone } of round.treasures) expect(stepsBetween(round.first, stone, round.cols)).toBeGreaterThan(1);
  });
  it('need few stones, and allow some more', () => {
    for (const { round } of beaches) {
      expect(round.clever).toBeGreaterThan(1);
      expect(round.clever).toBeLessThanOrEqual(round.tells === 'two' ? 11 : 6);
      expect(fewFor(round.clever)).toBeGreaterThan(round.clever + 1);
    }
  });
  it('whoever follows the glimmer always gets there', () => {
    for (const { round } of beaches.filter(({ level }) => level === 1)) {
      const [{ stone: hidden }] = round.treasures;
      let at = round.first;
      for (let steps = stepsBetween(at, hidden, round.cols); steps > 0; steps--) {
        const warmer = neighboursOf(at, round).filter((stone) => readingOf(stone, [hidden], round.cols) === steps - 1);
        expect(warmer.length).toBeGreaterThan(0);
        at = warmer.at(-1)!;
      }
      expect(at).toBe(hidden);
    }
  });
  it('sound higher the warmer they are', () => {
    for (const { round } of beaches) for (let steps = 2; steps <= coldest(round); steps++) expect(pitchOf(steps, coldest(round))).toBeLessThan(pitchOf(steps - 1, coldest(round)));
  });
});

describe('ways', () => {
  const size = { cols: 7, rows: 5 };
  it('north is up, east is right', () => {
    const legs: Leg[] = [{ to: 'north', count: 3 }, { to: 'east', count: 2 }];
    expect(follow({ x: 1, y: 4 }, legs)).toEqual([{ x: 1, y: 4 }, { x: 1, y: 3 }, { x: 1, y: 2 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 }]);
    expect(follow({ x: 3, y: 1 }, [{ to: 'south', count: 1 }, { to: 'west', count: 1 }]).at(-1)).toEqual({ x: 2, y: 2 });
  });
  it('turn after every leg, stay on the map and never cross themselves', () => {
    for (const seed of SEEDS) {
      for (const start of squaresOf(size)) {
        const taken = [{ x: 3, y: 2 }].filter((square) => !same(square, start));
        const legs = inventWay(createRng(seed), size, start, 3, taken)!;
        expect(legs.length).toBeGreaterThan(1);
        const way = follow(start, legs);
        expect(way.every(({ x, y }) => x >= 0 && y >= 0 && x < size.cols && y < size.rows)).toBe(true);
        expect(new Set(way.map(({ x, y }) => `${x} ${y}`)).size).toBe(way.length);
        expect(way.some((square) => taken.some((other) => same(square, other)))).toBe(false);
        legs.slice(1).forEach(({ to }, i) => expect(['north', 'south'].includes(to)).not.toBe(['north', 'south'].includes(legs[i].to)));
      }
    }
  });
});

describe('maps', () => {
  const maps = (['map', 'steps'] as const).flatMap((mode) => LEVELS.flatMap((level) => SEEDS.flatMap((seed) => plan<MapRound>({ mode }, level, seed).map((round) => ({ mode, level, round })))));
  it('hide every treasure on a free square of its own', () => {
    for (const { round } of maps) {
      const taken = [...round.landmarks.map(({ at }) => at), ...round.finds.map(({ at }) => at)];
      expect(new Set(taken.map(({ x, y }) => `${x} ${y}`)).size).toBe(taken.length);
      expect(taken.every(({ x, y }) => x >= 0 && y >= 0 && x < round.cols && y < round.rows)).toBe(true);
    }
  });
  it('have as many treasures as the level says', () => {
    for (const { level, round } of maps) expect(round.finds).toHaveLength([0, 2, 3, 3][level]);
  });
  it('describe the way to the treasure, and nothing else', () => {
    for (const { mode, level, round } of maps) {
      expect(round.guide).toBe(mode === 'map' ? ['', 'symbols', 'letters', 'compass'][level] : ['', 'arrows', 'arrows', 'words'][level]);
      for (const [i, { at, from, legs }] of round.finds.entries()) {
        if (round.guide === 'symbols' || round.guide === 'letters') {
          expect([from, legs]).toEqual([null, []]);
          continue;
        }
        expect(follow(from!, legs).at(-1)).toEqual(at);
        // A compass way begins at something that can be seen. Whoever follows cards goes on where the last one ended.
        if (round.guide === 'compass') expect(round.landmarks.some((landmark) => same(landmark.at, from!))).toBe(true);
        else if (i > 0) expect(from).toEqual(round.finds[i - 1].at);
      }
    }
  });
  it('give every column and every row a sign of its own', () => {
    for (const { round } of maps.filter(({ round }) => round.guide === 'symbols')) {
      expect([round.signs.cols.length, round.signs.rows.length]).toEqual([round.cols, round.rows]);
      expect(new Set([...round.signs.cols, ...round.signs.rows]).size).toBe(round.cols + round.rows);
    }
  });
  it('find room for ways with four parts', () => {
    const levels = { 3: { legs: 4 } };
    const finds = SEEDS.flatMap((seed) => plan<MapRound>({ mode: 'steps', levels }, 3, seed).flatMap((round) => round.finds.slice(1)));
    expect(finds.filter(({ legs }) => legs.length === 4).length / finds.length).toBeGreaterThan(0.9);
  });
  it('never run out of symbols or of room, whatever a teacher sets', () => {
    const levels = { 1: { signs: 'symbols', mapCols: 8, mapRows: 6 }, 2: { signs: 'compass', mapCols: 3, mapRows: 3, legs: 4, finds: 3 }, 3: { signs: 'letters', mapCols: 8, mapRows: 6 } };
    for (const level of LEVELS) for (const mode of ['map', 'steps']) for (const seed of SEEDS) for (const round of plan<MapRound>({ mode, levels }, level, seed)) {
      expect(round.finds.length).toBeGreaterThan(0);
      if (round.guide === 'symbols') expect(round.signs.rows.every(Boolean)).toBe(true);
    }
  });
});

describe('what is hidden', () => {
  const found = (rounds: TreasureRound[]) => rounds.flatMap((round) => (round.kind === 'beach' ? round.treasures : round.finds).map(({ item }) => item));
  it('is what the teacher chose, in that order when nothing is mixed', () => {
    expect(found(plan({ mode: 'map' }, 1, 3, { shuffle: false, rounds: 2 }))).toEqual(['key', 'ball', 'drum', 'key']);
    expect(new Set(found(plan({ items: ['key', 'lost'] }, 2, 5)))).toEqual(new Set(['key']));
  });
  it('is a golden coin when nobody chose anything', () => {
    for (const mode of ['warm', 'map', 'steps']) expect(new Set(found(plan({ mode, items: [] }, 1, 3)))).toEqual(new Set([null]));
  });
});

describe('room on small screens', () => {
  const STAGES = [{ width: 340, height: 380 }, { width: 560, height: 250 }, { width: 374, height: 575 }, { width: 1500, height: 900 }];
  it('every stone and every square can be touched, and nothing is too large', () => {
    for (const stage of STAGES) {
      for (const beach of [{ cols: 5, rows: 4 }, { cols: 7, rows: 6 }, { cols: 9, rows: 7 }]) {
        const { unit, isWide, panel, turned, shore } = beachRoom(stage, beach, 1);
        const room = roomOf(beach, turned);
        expect(unit).toBeGreaterThanOrEqual(beach.cols > 7 ? 37 : beach.cols > 5 ? 43 : 56);
        expect((room.width + 2 * shore) * unit + (isWide ? panel : 0)).toBeLessThanOrEqual(stage.width);
        expect((room.height + 2 * shore) * unit + (isWide ? 0 : panel)).toBeLessThanOrEqual(stage.height);
      }
      for (const level of LEVELS) for (const mode of ['map', 'steps']) for (const round of plan<MapRound>({ mode }, level, 4)) expect(mapRoom(stage, round, 1).unit).toBeGreaterThanOrEqual(36);
    }
  });
});

describe('what teachers and children are told', () => {
  it('says how many treasures lie under the stones of this round', () => {
    const config = treasure.schema.parse({});
    const asked = (round?: TreasureRound) => treasure.instructions!(config, 3, round).en ?? '';
    for (const seed of SEEDS) for (const round of plan<BeachRound>({}, 3, seed)) expect(asked(round).startsWith(round.treasures.length === 2 ? 'Two treasures lie' : 'A treasure lies')).toBe(true);
    expect(asked()).toMatch(/^A treasure lies/);
  });
  it('warns when a map with two symbols cannot be as big as it was set', () => {
    const issues = (levels: object) => treasure.validate!(treasure.schema.parse({ mode: 'map', levels }), context(1, 1));
    expect(issues({})).toEqual([]);
    expect(issues({ 1: { mapCols: 8 } })).toMatchObject([{ level: 'warning' }]);
    expect(issues({ 1: { mapRows: 6 } })).toMatchObject([{ level: 'warning' }]);
    expect(issues({ 1: { mapCols: 8, signs: 'letters' } })).toEqual([]);
  });
});
