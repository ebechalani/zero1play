import { createRng, type Difficulty, type PlanContext, type Resource } from '@zero1/core';
import { CATALOG, starterItems } from '@zero1/content';
import { CORE_RESOURCES, PACK_RESOURCES } from '@zero1/content/resources/index.ts';
import { pictureName } from '@zero1/content/resources/define.ts';
import { describe, expect, it } from 'vitest';
import { SOUNDS } from '../../../content/sounds/index.ts';
import { ENGINES } from '../logic.ts';
import { factsOf, isOther } from './facts.ts';
import { cubesOf, isFair, makeRound, PIECES, RULES, standouts, traitsOf, type FigureRound } from './figures.ts';
import { planRoom } from './layout.ts';
import { oddOneOut } from './logic.ts';
import { loner } from './loner.ts';
import { doubtsAbout, type PictureRound } from './pictures.ts';

const file = (name: string, mime: string) => ({ hash: Buffer.from(name.padEnd(32, '-')).toString('hex').slice(0, 64), mime, bytes: 1000 }) as never;
const seeds = [...CORE_RESOURCES, ...Object.values(PACK_RESOURCES).flat()];
const files = new Map([...seeds.flatMap((seed) => pictureName(seed) ?? []).map((name) => [name, file(name, 'image/svg+xml')] as const), ...SOUNDS.map(({ id }) => [`sounds/${id}`, file(id, 'audio/wav')] as const)]);
const items = starterItems({ files, engines: ENGINES, now: '2026-01-01T00:00:00.000Z' });
const LIBRARY = new Map(items.filter(({ kind }) => kind === 'resource').map(({ data }) => [(data as Resource).id, data as Resource]));
const games = items.filter(({ kind }) => kind === 'activity').map(({ data }) => data as { id: string; engine: { id: string }; config: unknown }).filter(({ engine }) => engine.id === 'odd-one-out');

const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: CATALOG, resource: (id) => LIBRARY.get(id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 120 }, (_, i) => i + 1);

describe('who stands out', () => {
  it('is the only one without a partner', () => {
    expect(loner(['a', 'a', 'b', 'a'])).toBe(2);
    expect(loner([1, 1, 2, 2, 3])).toBe(4);
    for (const nobody of [['a', 'a', 'a'], ['a', 'a', 'b', 'c'], ['a', 'b', 'c', 'd'], ['a', 'a', 'b', 'b']]) expect(loner(nobody)).toBeNull();
  });
});

describe('figures', () => {
  it.each(RULES)('%s: exactly one stands out, by every trait, for every number of things', (rule) => {
    for (const count of [4, 5, 6]) {
      for (const isBusy of [false, true]) {
        for (const seed of SEEDS.slice(0, 60)) {
          const { figures, odd } = makeRound(rule, { rng: createRng(seed), count, isBusy, isFine: seed % 2 === 0 });
          expect(figures).toHaveLength(count);
          expect([...new Set(Object.values(standouts(figures)))], JSON.stringify(figures)).toEqual([odd]);
          expect(isFair(rule, figures, odd)).toBe(true);
        }
      }
    }
  });
  it('have no other difference at all at level 1, and at level 2 something that distracts', () => {
    for (const seed of SEEDS) {
      const plan = (level: Difficulty) => oddOneOut.plan(oddOneOut.schema.parse({ by: 'rule' }), context(level, seed)) as FigureRound[];
      for (const { figures, rule } of plan(1)) {
        const differing = Object.keys(traitsOf(figures[0])).filter((name) => new Set(figures.map((figure) => traitsOf(figure)[name])).size > 1);
        expect(differing.filter((name) => ![rule, 'even', 'corners', 'axis'].includes(name))).toEqual([]);
      }
      for (const { figures } of plan(2)) expect(new Set(figures.map((figure) => JSON.stringify(figure))).size).toBeGreaterThan(2);
    }
  });
  it('get harder within a game, and every rule of the level comes up before one comes twice', () => {
    for (const seed of SEEDS) {
      const rules = (oddOneOut.plan(oddOneOut.schema.parse({ by: 'rule' }), context(3, seed)) as FigureRound[]).map(({ rule }) => rule);
      expect(new Set(rules).size).toBe(6);
      expect(['mirror', 'ten']).toContain(rules.at(-1));
    }
  });
  it('made of cubes never look the same in a mirror', () => {
    PIECES.forEach((_, piece) => {
      const turned = (isMirrored: boolean) => [0, 1, 2, 3].map((turn) => JSON.stringify(cubesOf({ piece, turn, isMirrored })));
      expect(new Set([...turned(false), ...turned(true)]).size).toBe(8);
    });
  });
  it('put the odd one in every place', () => {
    const places = SEEDS.map((seed) => (makeRound('shape', { rng: createRng(seed), count: 4, isBusy: false, isFine: false })).odd);
    expect(new Set(places).size).toBe(4);
  });
});

describe('pictures', () => {
  const kind = games.filter(({ config }) => (config as { by: string }).by === 'kind');
  it('are used by ready-made games', () => expect(kind.length).toBeGreaterThan(1));
  it.each(kind.map((game) => [game.id, game] as const))('%s: only one is right, for a reason that is true', (_, { config }) => {
    for (const level of LEVELS) {
      const facts = new Set<string>();
      for (const seed of SEEDS) {
        const rounds = oddOneOut.plan(config as never, context(level, seed)) as PictureRound[];
        for (const { ids, oddId, reason } of rounds) {
          facts.add(`${reason!.fact}:${reason!.value}`);
          const known = ids.map((id) => factsOf(LIBRARY.get(id)!));
          const odd = ids.indexOf(oddId);
          expect(new Set(ids).size).toBe(ids.length);
          // Some facts have only three pictures.
          expect(level === 3 ? [4, 5] : [4]).toContain(ids.length);
          known.forEach((facts, i) => expect(facts[reason!.fact] === reason!.value, `${ids[i]} in ${ids.join(' ')}`).toBe(i !== odd));
          expect(isOther(reason!.fact, reason!.value, known[odd][reason!.fact])).toBe(true);
          expect(doubtsAbout(known, odd, reason!.fact), `level ${level}, ${reason!.fact}: ${ids.join(' ')}, not ${oddId}`).toBeLessThan(10);
        }
      }
      // Otherwise the children know after two rounds what it is about.
      expect(facts.size, [...facts].join(' ')).toBeGreaterThan(level === 1 ? 2 : 5);
    }
  });
  it('of a teacher: strangers are the odd ones, and the reason is only told when all agree', () => {
    const plan = (items: string[], others: string[]) => oddOneOut.plan(oddOneOut.schema.parse({ items, others }), context(1, 3)) as PictureRound[];
    for (const { oddId, reason, ids } of plan(['bee', 'owl', 'parrot', 'butterfly'], ['cow', 'fish'])) {
      expect(['cow', 'fish']).toContain(oddId);
      expect(ids).toHaveLength(4);
      expect(reason).toEqual({ fact: 'movement', value: 'fly' });
    }
    // What a clock, a car and a banana have in common is a secret of this teacher.
    expect(plan(['clock', 'car', 'banana'], ['cow', 'fish'])[0].reason).toBeNull();
  });
  it('with sounds: everything can be heard', () => {
    const config = oddOneOut.schema.parse({ by: 'sound', items: ['cow', ...SOUNDS.map(({ id }) => id)] });
    expect(oddOneOut.validate(config, context(1, 1))).toEqual([]);
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        for (const { ids } of oddOneOut.plan(config, context(level, seed)) as PictureRound[]) for (const id of ids) expect(LIBRARY.get(id)!.sounds.length, id).toBeGreaterThan(0);
      }
    }
  });
  it('tells teachers what is missing', () => {
    const issues = (config: object, level: Difficulty = 1) => oddOneOut.validate(oddOneOut.schema.parse(config), context(level, 1)).map((issue) => issue.level);
    expect(issues({ items: ['cow', 'horse'] })).toEqual(['error']);
    expect(issues({ items: ['cow', 'horse'], others: ['car'] })).toEqual([]);
    expect(issues({ by: 'sound', items: ['cow', 'horse', 'sheep', 'car'] })).toEqual(['error']);
    expect(issues({ items: ['cow', 'horse', 'lion', 'car'], levels: { 1: { facts: ['sides'] } } })).toEqual(['warning']);
  });
});

describe('the stage', () => {
  it('keeps everything apart on every screen, and uses the room of a tall one for the strip', () => {
    for (const [width, height] of [[340, 330], [370, 560], [560, 200], [680, 280], [760, 640], [1000, 620], [1500, 900]]) {
      for (const count of [4, 5, 6]) {
        const { size, places, strip, mat, caption } = planRoom({ width, height, count, scale: 1, least: 54 });
        const name = `${width}x${height}, ${count} things`;
        const boxes = [strip, ...places.map(({ x, y }) => ({ x, y, width: size, height: size }))];
        for (const [i, one] of boxes.entries()) {
          expect(one.x >= -1 && one.y >= -1 && one.x + one.width <= width + 1 && one.y + one.height <= height + 1, name).toBe(true);
          for (const other of boxes.slice(i + 1)) {
            const isApart = one.x + one.width <= other.x + 1 || other.x + other.width <= one.x + 1 || one.y + one.height <= other.y + 1 || other.y + other.height <= one.y + 1;
            expect(isApart, name).toBe(true);
          }
        }
        expect(mat.y + mat.height, name).toBeLessThanOrEqual(caption.y);
      }
    }
    expect(planRoom({ width: 370, height: 560, count: 4, scale: 1, least: 54 }).strip.height).toBeGreaterThan(80);
  });
});
