import { createRng, EMPTY_CATALOG, zResource, type PlanContext, type Resource } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { dragDrop, zDragConfig, type DragConfig, type DragRound } from './logic.ts';

const picture = (id: string, related: string[] = [], name = id): Resource =>
  zResource.parse({ id, version: 1, kind: 'object', name: { en: name }, category: 'things', related, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' });
const pair = (a: string, b: string) => ({ a, b });

/** The rounds of forty games on the hardest level. */
function roundsOf(pictures: Resource[], config: Partial<DragConfig>): DragRound[] {
  const resource = (id: string) => pictures.find((one) => one.id === id);
  const context = (seed: number) => ({ rng: createRng(seed), lang: 'en', numerals: 'western', difficulty: 3, catalog: EMPTY_CATALOG, resource, rules: { rounds: null, shuffle: true } }) as unknown as PlanContext;
  return Array.from({ length: 40 }, (_, seed) => dragDrop.plan(zDragConfig.parse({ items: pictures.map(({ id }) => id), ...config }), context(seed + 1))).flat();
}

describe('drag-drop: things that belong together', () => {
  const farm = [picture('hay', ['horse', 'cow']), picture('horse'), picture('milk'), picture('cow', ['milk']), picture('egg', ['hen']), picture('hen'), picture('honey'), picture('bee')];
  const pairs = [pair('hay', 'horse'), pair('milk', 'cow'), pair('egg', 'hen'), pair('honey', 'bee')];

  it('have one right place each, also by what the library knows', () => {
    const goTogether = (a: string, b: string) => [[a, b], [b, a]].some(([one, other]) => farm.find(({ id }) => id === one)!.related.includes(other!));
    const rounds = roundsOf(farm, { mode: 'pairs', pairs });
    for (const { pieces, targets } of rounds) {
      for (const { resourceId, targetId } of pieces) for (const target of targets) if (target.id !== targetId) expect(goTogether(resourceId, target.resourceId), `${resourceId} and ${target.resourceId}`).toBe(false);
    }
    // Nothing is left out for ever.
    expect(new Set(rounds.flatMap(({ pieces }) => pieces.map(({ resourceId }) => resourceId)))).toEqual(new Set(['hay', 'milk', 'egg', 'honey']));
  });

  it('never come alone', () => {
    // The first pair shares a picture with each of the others.
    const rounds = roundsOf(farm, { mode: 'pairs', pairs: [pair('hay', 'cow'), pair('milk', 'cow'), pair('hay', 'horse')] });
    for (const { targets } of rounds) expect(targets).toHaveLength(2);
  });
});

describe('drag-drop: what a teacher does with pairs', () => {
  const library = [picture('bee', ['honey']), picture('honey'), picture('hen', ['egg']), picture('egg'), picture('lion')];
  const resource = (id: string) => library.find((one) => one.id === id);
  const [slot] = dragDrop.slots;
  const start = zDragConfig.parse({ mode: 'pairs', items: ['bee', 'honey'], pairs: [pair('honey', 'bee')] });
  const issues = (config: DragConfig) => dragDrop.validate(config, { lang: 'en', resource } as PlanContext).map(({ level, resourceId, message }) => [level, resourceId, message.en]);

  it('makes a pair of new pictures that belong together', () => {
    const more = slot.set(start, ['bee', 'honey', 'egg', 'lion', 'hen'], resource);
    expect(more.pairs).toEqual([pair('honey', 'bee'), pair('hen', 'egg')]);
    expect(slot.set(more, ['bee', 'egg', 'lion', 'hen'], resource).pairs).toEqual([pair('hen', 'egg')]);
  });
  it('hears about pictures that nobody will see', () => {
    const more = slot.set(start, ['bee', 'honey', 'egg', 'hen', 'lion'], resource);
    expect(issues(more)).toEqual([['warning', 'lion', '“lion” has no partner yet, so it does not appear in the game.']]);
    expect(issues({ ...more, mode: 'shadow' })).toEqual([]);
    expect(dragDrop.resourceIds(more)).toEqual(['bee', 'honey', 'egg', 'hen', 'lion']);
  });
  it('gets an idea without pictures that nobody will see', () => {
    const { ideas } = dragDrop.suggest({ resources: library, catalog: EMPTY_CATALOG, lang: 'en' });
    const idea = zDragConfig.parse(ideas.find(({ id }) => id === 'drag-drop:pairs')!.config);
    expect(idea.pairs).toHaveLength(2);
    expect(issues(idea)).toEqual([]);
  });
});

describe('drag-drop: two pictures with the same name', () => {
  const meet = (pictures: Resource[], count: number) =>
    roundsOf(pictures, { levels: { 3: { count, rounds: 3, extra: 1 } } as DragConfig['levels'] }).filter(({ pieces }) => pieces.filter(({ resourceId }) => resourceId.startsWith('star')).length > 1).length;
  const stars = [picture('star-in-the-sky', [], 'Star'), picture('star-shape', [], 'star')];

  it('do not meet, because nobody could tell them apart by listening', () => {
    expect(meet([...stars, picture('sun'), picture('moon'), picture('tree')], 3)).toBe(0);
  });
  it('meet when there is nothing else', () => {
    expect(meet([...stars, picture('sun')], 3)).toBeGreaterThan(0);
  });
});
