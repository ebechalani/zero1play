import { createRng, zAttribute, zResource, type PlanContext, type Resource } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { gridHeight, gridWidth } from '@zero1/engine-sdk/layout/fitGrid.ts';
import { addBasket, fill, isSortedBy, picturesIn, putInto, removeBasket, sortBy, takeOut } from './baskets.ts';
import { deal } from './deal.ts';
import { basketsFor } from './help.ts';
import { sorting, zSortingConfig } from './logic.ts';
import { fieldOf, planPaper } from './paper.ts';
import { planRoom, TAG, type Setting, type Wishes } from './room.ts';
import { basketShape, spotsIn } from './shape.ts';

describe('sorting: the shelf', () => {
  it('has a place for the first pieces, and the others wait', () => {
    expect(deal(['a', 'b', 'c', 'd'], 2, [])).toEqual({ shelf: ['a', 'b'], line: ['c', 'd'] });
  });
  it('gives the place of a piece to the next one, and nothing else moves', () => {
    expect(deal(['a', 'b', 'c', 'd'], 2, ['a'])).toEqual({ shelf: ['c', 'b'], line: ['d'] });
    expect(deal(['a', 'b', 'c', 'd'], 2, ['a', 'c', 'b', 'd'])).toEqual({ shelf: [null, null], line: [] });
  });
  it('gets smaller in the middle of a round, and nothing comes twice', () => {
    expect(deal(['a', 'b', 'c', 'd'], 1, ['c', 'b'])).toEqual({ shelf: ['a'], line: ['d'] });
  });
});

describe('sorting: hints', () => {
  const baskets = ['a', 'b', 'c', 'd'].map((id) => ({ id, label: {}, color: '#2563EB', iconId: null }));
  const pieces = ['a', 'b', 'c', 'd', 'a', 'c'].map((basketId, i) => ({ id: `p${i}`, resourceId: `r${i}`, basketId }));
  it('leave two baskets, and then the right one', () => {
    for (const { id, basketId } of pieces) {
      expect(basketsFor({ baskets, pieces }, id, 0)).toEqual(['a', 'b', 'c', 'd']);
      const two = basketsFor({ baskets, pieces }, id, 1);
      expect(two).toHaveLength(2);
      expect(two).toContain(basketId);
      expect(basketsFor({ baskets, pieces }, id, 2)).toEqual([basketId]);
    }
  });
  it('tell the answer at once when there are only two baskets', () => {
    expect(basketsFor({ baskets: baskets.slice(0, 2), pieces }, 'p1', 1)).toEqual(['b']);
  });
});

describe('sorting: room in a basket', () => {
  it.each([1, 1.35, 1.7])('is enough for every number of things, %s wide', (aspect) => {
    const shape = basketShape(aspect);
    for (let count = 1; count <= 15; count++) {
      const { size, spots } = spotsIn(shape, count);
      expect(spots).toHaveLength(count);
      expect(size).toBeGreaterThan(17);
      for (const { x, y } of spots) {
        expect(x).toBeGreaterThanOrEqual(shape.x - shape.rx - 0.01);
        expect(x + size).toBeLessThanOrEqual(shape.x + shape.rx + 0.01);
        expect(y).toBeGreaterThan(0);
        // The rim hides the feet, and never more than the lower half.
        expect(y + size / 2).toBeLessThan(shape.y + shape.ry);
      }
    }
  });
});

describe('sorting: rounds', () => {
  const picture = (id: string, image = id): Resource =>
    zResource.parse({ id, version: 1, kind: 'object', name: { en: id }, category: 'things', image: { hash: Buffer.from(image.padEnd(32, '-')).toString('hex'), mime: 'image/svg+xml', bytes: 1 }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' });
  const roundsOf = (pictures: Resource[], count: number, rounds: number) => {
    const config = zSortingConfig.parse({
      baskets: [{ id: 'left', label: {} }, { id: 'right', label: {} }],
      items: pictures.map(({ id }, i) => ({ resourceId: id, basketId: i % 2 === 0 ? 'left' : 'right' })),
      levels: { 1: { count, rounds } },
    });
    const context = { rng: createRng(1), lang: 'en', difficulty: 1, resource: (id: string) => pictures.find((one) => one.id === id), rules: { rounds: null, shuffle: true } } as unknown as PlanContext;
    return sorting.plan(config, context).map(({ pieces }) => pieces.map(({ resourceId }) => resourceId).sort());
  };
  const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => picture(id));

  it('are as many as a teacher sets, also with few pictures', () => {
    expect(roundsOf(six, 6, 3)).toHaveLength(3);
    expect(roundsOf(six, 4, 5)).toHaveLength(5);
  });
  it('show everything once before anything comes up twice', () => {
    for (const count of [2, 3]) expect(new Set(roundsOf(six, count, 6 / count).flat()).size).toBe(6);
  });
  it('never show the same picture twice, whatever it is called', () => {
    // It would lie in both baskets.
    for (const round of roundsOf([...six, picture('g', 'a'), picture('h', 'a')], 8, 2)) expect(round).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });
});

/** What the player leaves for a stage: phones upright and lying, tablets, laptops, whiteboards. */
const STAGES = [[344, 359], [374, 576], [634, 314], [771, 492], [1029, 664], [1548, 970]] as const;
/** The names on one line and on two: "Savanna", "Carapace ou coquille". */
const SHORT: Setting[] = [{ width: 4.6, least: 2, height: 1.15 }, { width: 4.6, least: 2, height: 2.3 }];
const LONG: Setting[] = [{ width: 9.6, least: 6.5, height: 1.15 }, { width: 5.6, least: 3.8, height: 2.3 }];

describe('sorting: room on the stage', () => {
  const plans = STAGES.flatMap(([width, height]) =>
    [1, 1.6].flatMap((scale) =>
      [2, 3, 4].flatMap((baskets) =>
        [baskets, 9, 16].flatMap((pieces) =>
          [SHORT, LONG].flatMap((tagNames) =>
            [false, true].flatMap((single) =>
              [null, SHORT].map((names) => {
                const wishes: Wishes = { stage: { width, height }, scale, baskets, fullest: Math.ceil(pieces / baskets), pieces, single, tagNames, names };
                return { wishes, room: planRoom(wishes)! };
              }),
            ),
          ),
        ),
      ),
    ),
  );
  it('is never left', () => {
    for (const { wishes, room } of plans) {
      const { baskets, shelf, line, padding } = room;
      const waiting = line ? line.size + padding : 0;
      const high = gridHeight(baskets) + 2 * padding + (line?.beside ? Math.max(line.size, gridHeight(shelf)) : gridHeight(shelf) + waiting);
      expect(high).toBeLessThanOrEqual(wishes.stage.height);
      // The one big thing has as much room on its other side.
      const beside = line?.beside ? (line.length + padding) * (wishes.single ? 2 : 1) : 0;
      expect(Math.max(gridWidth(baskets), gridWidth(shelf) + 2 * padding + beside)).toBeLessThanOrEqual(wishes.stage.width);
      if (line) expect(line.size + (line.seen - 1) * line.step).toBeLessThanOrEqual(line.length + 0.01);
    }
  });
  it('is enough for names that can be read and things that can be touched', () => {
    for (const { room, wishes } of plans) {
      const { tag, shelf, baskets } = room;
      const setting = wishes.tagNames!.find(({ width, height }) => tag.letters * width <= tag.text!.width + 0.01 && tag.letters * height <= tag.text!.height + 0.01);
      expect(tag.letters).toBeGreaterThanOrEqual(18);
      expect(setting).toBeDefined();
      expect(tag.picture * (1 + (tag.lying ? TAG.beside + TAG.end : 0)) + (tag.lying ? tag.text!.width : 0)).toBeLessThanOrEqual(baskets.width);
      expect(Math.min(shelf.width, shelf.height)).toBeGreaterThanOrEqual(64);
      expect(room.name?.letters ?? 18).toBeGreaterThanOrEqual(18);
      expect(shelf.cols * shelf.rows).toBeGreaterThanOrEqual(wishes.single ? 1 : 2);
    }
  });
  it('is for one big thing at a time when that is wanted', () => {
    const { shelf, line } = planRoom({ ...plans[0].wishes, pieces: 4, single: true })!;
    expect([shelf.cols, shelf.rows, line?.seen]).toEqual([1, 1, 3]);
  });
  it('is not expected of a stage that is folded up', () => {
    for (const stage of [{ width: 0, height: 0 }, { width: 344, height: 12 }]) expect(planRoom({ ...plans[0].wishes, stage })).toBeNull();
  });
});

describe('sorting: paper', () => {
  const cases = [2, 3, 4, 5, 6].flatMap((baskets) => [baskets, 6, 9, 12, 16].filter((pieces) => pieces >= baskets).map((pieces) => ({ baskets, pieces })));
  it('has room for all cards in the fullest basket, even if one gets nearly everything', () => {
    for (const { baskets, pieces } of cases) for (let fullest = Math.ceil(pieces / baskets); fullest <= pieces - baskets + 1; fullest++) {
      const { card, ...paper } = planPaper(baskets, fullest, pieces);
      const { width, height } = fieldOf(paper);
      expect(Math.floor(width / card) * Math.floor(height / card + 0.001)).toBeGreaterThanOrEqual(fullest);
    }
  });
  it('has cards that a child can cut out', () => {
    for (const { baskets, pieces } of cases) expect(planPaper(baskets, Math.ceil(pieces / baskets), pieces).card).toBeGreaterThanOrEqual(20);
  });
});

describe('sorting: what a teacher does', () => {
  const picture = (id: string, habitat?: string): Resource =>
    zResource.parse({ id, version: 1, kind: 'animal', name: { en: id }, category: 'animals', attributes: habitat ? { habitat } : {}, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' });
  const pictures = [picture('cow', 'farm'), picture('hen', 'farm'), picture('fish', 'sea'), picture('crab', 'sea'), picture('robot')];
  const resource = (id: string) => pictures.find((one) => one.id === id);
  const habitat = zAttribute.parse({ id: 'habitat', name: { en: 'Habitat' }, question: { en: 'Where?' }, values: ['farm', 'sea'].map((id) => ({ id, name: { en: id } })) });
  const start = sortBy(zSortingConfig.parse({}), habitat, pictures);

  it('sorts by a fact, without the pictures that do not have it', () => {
    expect(start.baskets.map(({ id }) => [id, picturesIn(start, id)])).toEqual([['farm', ['cow', 'hen']], ['sea', ['fish', 'crab']]]);
    expect(isSortedBy(start, habitat, resource)).toBe(true);
    expect(isSortedBy(putInto(start, 'sea', ['cow']), habitat, resource)).toBe(false);
  });
  it('moves pictures, adds them and takes them out, and none is in two baskets', () => {
    const moved = putInto(start, 'sea', ['cow', 'robot']);
    expect([picturesIn(moved, 'farm'), picturesIn(moved, 'sea')]).toEqual([['hen'], ['fish', 'crab', 'cow', 'robot']]);
    const filled = fill(moved, 'farm', ['cow', 'fish']);
    expect([picturesIn(filled, 'farm'), picturesIn(filled, 'sea')]).toEqual([['cow', 'fish'], ['crab', 'robot']]);
    expect(picturesIn(takeOut(filled, 'crab'), 'sea')).toEqual(['robot']);
  });
  it('adds baskets that look different, and removes them with everything in them', () => {
    const four = addBasket(addBasket(start));
    expect(new Set(four.baskets.map(({ id }) => id)).size).toBe(4);
    expect(new Set(four.baskets.map(({ color }) => color)).size).toBe(4);
    const { baskets, items } = removeBasket(four, 'farm');
    expect(baskets.map(({ id }) => id)).toEqual(['sea', 'basket-1', 'basket-2']);
    expect(items.map(({ resourceId }) => resourceId)).toEqual(['fish', 'crab']);
    expect(addBasket(removeBasket(four, 'basket-1')).baskets.at(-1)!.id).toBe('basket-1');
  });
  it('puts new pictures where they belong, as far as that is known', () => {
    const [slot] = sorting.slots;
    const goat = picture('goat', 'farm');
    const [squid, bird] = [picture('squid', 'sea'), picture('bird', 'forest')];
    const find = (id: string) => resource(id) ?? [goat, squid, bird].find((one) => one.id === id);
    const more = slot.set(start, [...slot.get(start), 'squid', 'goat', 'bird', 'robot'], find);
    expect([picturesIn(more, 'farm'), picturesIn(more, 'sea')]).toEqual([['cow', 'hen', 'goat', 'bird', 'robot'], ['fish', 'crab', 'squid']]);
    // The bird is asked about, because it lives in neither place. Nothing is known about the robot.
    const issues = (config: typeof start) => sorting.validate(config, { lang: 'en', resource: find } as PlanContext).map(({ resourceId, message }) => [resourceId, message.en]);
    expect(issues(more)).toEqual([['bird', 'Does “bird” belong in “farm”?']]);
    expect(issues(putInto(more, 'farm', ['fish']))).toEqual([['bird', expect.any(String)], ['fish', expect.any(String)]]);
    // Whoever mixes everything has another idea.
    expect(issues(putInto(putInto(more, 'farm', ['fish', 'crab']), 'sea', ['cow', 'hen']))).toEqual([]);
  });
});
