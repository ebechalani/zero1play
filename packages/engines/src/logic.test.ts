import { spawnSync } from 'node:child_process';
import { createRng, EMPTY_CATALOG, zAttribute, zResource, type Catalog, type Difficulty, type EngineLogic, type PlanContext, type Resource } from '@zero1/core';
import { ordersIn, unvowelledWords } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import type { CountingRound } from './counting/logic.ts';
import type { DragRound } from './drag-drop/logic.ts';
import { ENGINES } from './logic.ts';
import type { MemoryRound } from './memory/logic.ts';
import type { PatternRound } from './pattern/logic.ts';
import type { RobotRound } from './robot-grid/logic.ts';
import { breakProgram, flatten, inventMap, runProgram, solve, withRepeats, type Command } from './robot-grid/world.ts';
import type { SortingRound } from './sorting/logic.ts';

const time = '2026-01-01T00:00:00.000Z';
const file = { hash: 'a'.repeat(64), mime: 'image/svg+xml', bytes: 10 };
/** Everything has a picture of its own. */
const pictureOf = (id: string) => ({ ...file, hash: Buffer.from(id).toString('hex').padEnd(64, '0') });
const animal = (id: string, habitat: string, extra: Partial<Resource> = {}): Resource =>
  zResource.parse({
    id, version: 1, kind: 'animal', name: { en: id, fr: `le ${id}`, ar: `${id} ع` }, category: 'animals', subcategory: habitat,
    attributes: { habitat }, image: pictureOf(id), createdAt: time, updatedAt: time, ...extra,
  });
const RESOURCES: Resource[] = [
  animal('cow', 'farm', { related: ['milk'], sounds: [file as never] }), animal('hen', 'farm', { related: ['egg'], sounds: [file as never] }), animal('goat', 'farm', { sounds: [file as never] }),
  animal('fish', 'sea'), animal('whale', 'sea'), animal('crab', 'sea'),
  animal('milk', 'farm', { kind: 'object', category: 'food', subcategory: null, attributes: {} }), animal('egg', 'farm', { kind: 'object', category: 'food', subcategory: null, attributes: {} }),
];
const CATALOG: Catalog = {
  ...EMPTY_CATALOG,
  attributes: [zAttribute.parse({ id: 'habitat', name: { en: 'Habitat' }, question: { en: 'Where do they live?', fr: 'Où vivent-ils ?', ar: 'أَيْنَ تَعِيش؟' }, values: [{ id: 'farm', name: { en: 'Farm' } }, { id: 'sea', name: { en: 'Sea' } }] })],
};
const byId = new Map(RESOURCES.map((resource) => [resource.id, resource]));
const context = (difficulty: Difficulty, seed = 7, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: CATALOG, resource: (id) => byId.get(id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const engines = Object.values(ENGINES);
const LEVELS = [1, 2, 3] as const;
const make = (engine: EngineLogic, preset?: Record<string, unknown>, resources = RESOURCES) => engine.createConfig({ resources, catalog: CATALOG, preset });
const rounds = <R>(engine: EngineLogic, config: unknown, difficulty: Difficulty = 1, seed = 7, rules = {}) => engine.plan(config, context(difficulty, seed, rules)) as R[];

it('loads without a screen, as on the server that checks the games', () => {
  const load = `await import(${JSON.stringify(new URL('./logic.ts', import.meta.url).href)})`;
  expect(spawnSync(process.execPath, ['--input-type=module', '--eval', load], { encoding: 'utf8' }).stderr).toBe('');
});

describe.each(engines.map((engine) => [engine.id, engine] as const))('%s', (_, engine) => {
  it('makes a ready game from any handful of pictures, at every level', () => {
    const config = make(engine);
    for (const difficulty of LEVELS) {
      const ctx = context(difficulty);
      expect(engine.validate(config, ctx).filter((issue) => issue.level === 'error')).toEqual([]);
      expect(engine.plan(config, ctx).length).toBeGreaterThan(0);
    }
  });
  it('plans the same rounds for the same seed, and data only', () => {
    const config = make(engine);
    for (const difficulty of LEVELS) {
      const plan = rounds(engine, config, difficulty, 11);
      expect(rounds(engine, config, difficulty, 11)).toEqual(plan);
      expect(JSON.parse(JSON.stringify(plan))).toEqual(plan);
    }
  });
  it('keeps its configuration through saving and loading', () => {
    const config = make(engine);
    expect(engine.schema.parse(JSON.parse(JSON.stringify(config)))).toEqual(config);
  });
  it('completes an empty configuration, and refuses to call it ready unless it is', () => {
    const config = engine.schema.parse({});
    const playable = engine.plan(config, context(1)).length > 0;
    const errors = engine.validate(config, context(1)).filter((issue) => issue.level === 'error');
    expect(playable).toBe(errors.length === 0);
  });
  it('survives pictures that are not available', () => {
    const config = make(engine);
    const ctx = { ...context(2), resource: (id: string) => (id === 'cow' || id === 'fish' ? undefined : byId.get(id)) };
    for (const round of engine.plan(config, ctx)) expect(JSON.stringify(round)).not.toMatch(/"(p:|t:)?(cow|fish)"/);
  });
  it('drops unknown keys and rejects damaged values', () => {
    expect(engine.schema.parse({ evil: 'code' })).not.toHaveProperty('evil');
    expect(engine.schema.safeParse({ levels: { 1: { rounds: 'many' } } }).success).toBe(false);
    expect(engine.schema.safeParse({ levels: { 1: { rounds: 1e9 } } }).success).toBe(false);
  });
  it('has settings and slots that read and write the configuration', () => {
    const config = make(engine);
    for (const setting of engine.settings) {
      for (const level of LEVELS) {
        const next =
          setting.type === 'toggle' ? setting.set(config, !setting.get(config, level), level)
          : setting.type === 'number' ? setting.set(config, setting.max, level)
          : setting.type === 'choice' ? setting.set(config, setting.options.at(-1)!.value, level)
          : setting.type === 'lines' ? setting.set(config, setting.get(config, level).slice(0, 1), level)
          : setting.set(config, [setting.options[0].value], level);
        const saved = engine.schema.parse(next);
        const value = setting.get(saved, level);
        if (setting.type === 'number') expect(value).toBe(setting.max);
        if (setting.type === 'choice') expect(value).toBe(setting.options.at(-1)!.value);
        if (setting.type === 'multi') expect(value).toEqual([setting.options[0].value]);
      }
    }
    for (const slot of engine.slots) {
      const ids = ['cow', 'fish'].slice(0, slot.max);
      expect(slot.get(slot.set(config, ids, (id) => byId.get(id)))).toEqual(ids);
    }
  });
  it('explains itself in three languages', () => {
    const texts = [engine.name, engine.description, ...LEVELS.map((level) => engine.instructions(make(engine), level)), ...engine.slots.flatMap((slot) => [slot.label, slot.help]), ...engine.settings.map((setting) => setting.label)];
    for (const text of texts) for (const lang of ['en', 'fr', 'ar'] as const) expect(text[lang]?.trim(), JSON.stringify(text)).toBeTruthy();
  });
  it('speaks to every child in Arabic, with all vowel marks', () => {
    const titles = engine.suggest({ resources: RESOURCES, catalog: CATALOG, lang: 'ar' }).ideas.map((idea) => idea.title);
    const words = [engine.name, ...LEVELS.map((level) => engine.instructions(make(engine), level)), ...titles].map((text) => text.ar!);
    expect(words.flatMap((text) => [...unvowelledWords(text), ...ordersIn(text)])).toEqual([]);
  });
  it('suggests activities that can be played as they are', () => {
    const { ideas } = engine.suggest({ resources: RESOURCES, catalog: CATALOG, lang: 'en' });
    // A game without places for pictures, such as chess, cannot be made from them.
    if (engine.slots.length > 0) expect(ideas.length).toBeGreaterThan(0);
    for (const idea of ideas) {
      const config = engine.schema.parse(idea.config);
      expect(engine.validate(config, context(1)).filter((issue) => issue.level === 'error'), idea.id).toEqual([]);
      expect(engine.plan(config, context(1)).length, idea.id).toBeGreaterThan(0);
    }
  });
  it('follows the number of rounds a teacher sets', () => {
    if (engine.id === 'sorting') return; // limited by how many pictures there are
    expect(rounds(engine, make(engine), 1, 3, { rounds: 4 })).toHaveLength(4);
  });
});

describe('fair rounds', () => {
  const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
  it('memory: every card has exactly one partner', () => {
    for (const seed of seeds) {
      for (const { cards } of rounds<MemoryRound>(ENGINES.memory, make(ENGINES.memory), 2, seed)) {
        const counts = new Map<string, number>();
        for (const card of cards) counts.set(card.resourceId, (counts.get(card.resourceId) ?? 0) + 1);
        expect([...counts.values()].every((count) => count === 2)).toBe(true);
        expect(new Set(cards.map((card) => card.key)).size).toBe(cards.length);
      }
    }
  });
  it('choices contain the answer once and no two things with the same name', () => {
    const twins = [...RESOURCES, animal('cow-2', 'farm', { name: { en: 'Cow', fr: 'vache', ar: 'بقرة' } })];
    const ctx = (seed: number) => ({ ...context(3, seed), resource: (id: string) => twins.find((resource) => resource.id === id) });
    for (const engine of [ENGINES['listen-select'], ENGINES['match-words']]) {
      const config = make(engine, undefined, twins);
      for (const seed of seeds) {
        for (const round of engine.plan(config, ctx(seed)) as { targetId: string; choiceIds: string[] }[]) {
          expect(round.choiceIds.filter((id) => id === round.targetId)).toHaveLength(1);
          const names = round.choiceIds.map((id) => twins.find((resource) => resource.id === id)!.name.en!.toLowerCase());
          expect(new Set(names).size).toBe(names.length);
        }
      }
    }
  });
  it('never shows the same picture under two names', () => {
    const [hen, chicken, ...rest] = RESOURCES.filter(({ kind }) => kind === 'animal');
    const family = [hen, { ...chicken, image: hen.image }, ...rest];
    for (const id of ['memory', 'pattern', 'drag-drop', 'listen-select', 'match-words'] as const) {
      const config = make(ENGINES[id], undefined, family);
      for (const seed of seeds) {
        const planned = JSON.stringify(ENGINES[id].plan(config as never, { ...context(3, seed), resource: (id: string) => family.find((resource) => resource.id === id) }));
        expect(planned, id).not.toMatch(new RegExp(`[":]${chicken.id}"`));
      }
    }
  });
  it('counting: the answer is offered, differs from the other choices, and is never negative', () => {
    for (const mode of ['count', 'collect', 'add', 'subtract']) {
      for (const difficulty of LEVELS) {
        for (const seed of seeds) {
          for (const round of rounds<CountingRound>(ENGINES.counting, make(ENGINES.counting, { mode }), difficulty, seed)) {
            expect(round.answer).toBeGreaterThanOrEqual(mode === 'subtract' ? 1 : 0);
            if (mode === 'collect') expect(round.supply).toBeGreaterThan(round.answer);
            else {
              expect(round.choices.filter((n) => n === round.answer)).toHaveLength(1);
              expect(new Set(round.choices).size).toBe(round.choices.length);
              expect(Math.min(...round.choices)).toBeGreaterThanOrEqual(0);
            }
            if (mode === 'add') expect(round.parts.reduce((a, b) => a + b)).toBe(round.answer);
            if (mode === 'subtract') expect(round.parts[0] - round.parts[1]).toBe(round.answer);
          }
        }
      }
    }
  });
  it('drag and drop: every target has one piece, strangers belong nowhere', () => {
    for (const mode of ['shadow', 'words', 'pairs']) {
      for (const seed of seeds) {
        for (const round of rounds<DragRound>(ENGINES['drag-drop'], make(ENGINES['drag-drop'], { mode }), 3, seed)) {
          for (const target of round.targets) expect(round.pieces.filter((piece) => piece.targetId === target.id)).toHaveLength(1);
          expect(new Set(round.pieces.map((piece) => piece.resourceId)).size).toBe(round.pieces.length);
        }
      }
    }
  });
  it('sorting: no basket stays empty and nothing appears twice in a round', () => {
    for (const difficulty of LEVELS) {
      for (const seed of seeds) {
        for (const round of rounds<SortingRound>(ENGINES.sorting, make(ENGINES.sorting), difficulty, seed)) {
          for (const basket of round.baskets) expect(round.pieces.some((piece) => piece.basketId === basket.id)).toBe(true);
          expect(new Set(round.pieces.map((piece) => piece.resourceId)).size).toBe(round.pieces.length);
        }
      }
    }
  });
  it('patterns: the row follows its rule, and every missing picture can be chosen', () => {
    for (const mode of ['continue', 'missing']) {
      for (const difficulty of LEVELS) {
        for (const seed of seeds) {
          for (const { type, cells, gaps, choiceIds } of rounds<PatternRound>(ENGINES.pattern, make(ENGINES.pattern, { mode }), difficulty, seed)) {
            cells.forEach((cell, index) => expect(cell).toBe(cells[index % type.length]));
            expect(new Set(cells).size).toBe(new Set(type).size);
            for (const gap of gaps) expect(choiceIds).toContain(cells[gap]);
            expect(new Set(choiceIds).size).toBe(choiceIds.length);
            // Otherwise it would be the same as asking what comes next.
            if (mode === 'missing') expect(Math.max(...gaps)).toBeLessThan(cells.length - 1);
            // The rule can be seen before the first gap.
            expect(Math.min(...gaps)).toBeGreaterThanOrEqual(type.length);
          }
        }
      }
    }
  });
});

describe('sorting suggestions', () => {
  it('asks for the one missing fact when most pictures have it', () => {
    const resources = [...RESOURCES.slice(0, 6), animal('seal', 'sea', { attributes: {} })];
    const { missing } = ENGINES.sorting.suggest({ resources, catalog: CATALOG, lang: 'en' });
    expect(missing).toEqual([{ resourceId: 'seal', field: { kind: 'attribute', attributeId: 'habitat' }, unlocks: CATALOG.attributes[0].question }]);
  });
});

describe('the robot world', () => {
  it.each(['program', 'debug'])('solves every invented map with the solution it offers (%s)', (mode) => {
    for (const difficulty of LEVELS) {
      for (let seed = 1; seed <= 60; seed++) {
        for (const round of rounds<RobotRound>(ENGINES['robot-grid'], make(ENGINES['robot-grid'], { mode }), difficulty, seed)) {
          expect(runProgram(round.map, round.solution).success).toBe(true);
          if (mode === 'debug') {
            expect(round.starter.length).toBeGreaterThan(0);
            expect(runProgram(round.map, round.starter).success).toBe(false);
          }
        }
      }
    }
  }, 60_000);
  it('makes repeating worthwhile on the level that teaches it', () => {
    let used = 0;
    let total = 0;
    for (let seed = 1; seed <= 40; seed++) {
      for (const round of rounds<RobotRound>(ENGINES['robot-grid'], make(ENGINES['robot-grid']), 3, seed)) {
        total += 1;
        if (round.solution.some((block) => block.type === 'repeat')) used += 1;
      }
    }
    expect(used / total).toBeGreaterThan(0.9);
  });
  it('writes repetitions without changing what the program does', () => {
    const rng = createRng(5);
    for (let i = 0; i < 300; i++) {
      const commands = Array.from({ length: rng.int(1, 12) }, () => rng.pick<Command>(['forward', 'turn-left']));
      expect(flatten(withRepeats(commands)).map((step) => step.command)).toEqual(commands);
    }
  });
  it('stops at walls and at the edge, and notices forgotten things', () => {
    const map = { cols: 3, rows: 1, start: { x: 0, y: 0, dir: 'right' as const }, goal: { x: 2, y: 0 }, walls: [], items: [] };
    expect(runProgram(map, [{ type: 'turn-left' }, { type: 'forward' }]).steps.at(-1)).toMatchObject({ bump: true, x: 0, y: 0 });
    expect(runProgram({ ...map, walls: [{ x: 1, y: 0 }] }, [{ type: 'forward' }]).steps.at(-1)).toMatchObject({ bump: true });
    expect(runProgram({ cols: 3, rows: 2, start: map.start, goal: map.goal, walls: [], items: [{ x: 0, y: 1 }] }, [{ type: 'forward' }, { type: 'forward' }])).toMatchObject({ success: false, incomplete: true });
    expect(solve({ ...map, walls: [{ x: 1, y: 0 }] }, 'turns')).toBeNull();
    expect(runProgram(map, [{ type: 'repeat', times: 2, body: [{ type: 'forward' }] }]).success).toBe(true);
  });
  it('always finds a map, even for odd wishes', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const map = inventMap(createRng(seed), { cols: 3, rows: 2, walls: 16, items: 3, control: 'turns', repeating: true });
      expect(solve(map, 'turns')).not.toBeNull();
    }
  });
  it('puts rocks in the way, not only beside it', () => {
    for (const wish of [
      { cols: 4, rows: 3, walls: 2, items: 0, control: 'arrows', repeating: false },
      { cols: 6, rows: 5, walls: 5, items: 1, control: 'turns', repeating: false },
    ] as const) {
      const maps = Array.from({ length: 40 }, (_, seed) => inventMap(createRng(seed + 1), wish));
      const detours = maps.filter((map) => solve(map, wish.control)!.length > solve({ ...map, walls: [] }, wish.control)!.length);
      expect(detours.length, JSON.stringify(wish)).toBeGreaterThanOrEqual(34);
    }
  });
  it('never offers a broken program that works', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const map = inventMap(createRng(seed), { cols: 5, rows: 4, walls: 3, items: 0, control: 'arrows', repeating: false });
      const solution = solve(map, 'arrows')!.map((type) => ({ type }));
      expect(runProgram(map, breakProgram(createRng(seed), map, solution)).success).toBe(false);
    }
  });
});
