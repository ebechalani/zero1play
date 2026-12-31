import { describe, expect, it } from 'vitest';
import type { CurriculumNode } from '@zero1/core';
import type { Change, Changes } from '../categories/changes.ts';
import { adding, adopting, branchOf, findIn, gamesIn, levelsBelow, levelsFor, moving, placesFor, removing, renumbered, sorting, treeOf, usualLevel, type Entry, type Game, type Item, type Level } from './tree.ts';

const node = (id: string, parentId: string | null, level: Level, order = 0, more: Partial<CurriculumNode> = {}): CurriculumNode => ({ id, parentId, level, title: { en: id }, order, sample: false, ...more });
const item = (data: CurriculumNode) => ({ kind: 'curriculum', id: data.id, version: 1, status: 'published', inCore: true, data }) as Item;
const game = (id: string, ...objectiveIds: string[]) => ({ kind: 'activity', id, data: { id, objectiveIds } }) as unknown as Game;

/** Two grades, one of them with units, numbered one after the other as the sample is. */
const items = [
  node('school', null, 'curriculum', 0),
  node('kg1', 'school', 'grade', 1),
  node('colours', 'kg1', 'unit', 2),
  node('red', 'colours', 'lesson', 3),
  node('see-red', 'red', 'objective', 4),
  node('blue', 'colours', 'lesson', 5),
  node('shapes', 'kg1', 'unit', 6),
  node('kg2', 'school', 'grade', 7),
].map(item);

/** What the tree looks like, one letter of space for each step down. */
const drawn = (entries: readonly Entry[], depth = 0): string[] => entries.flatMap((entry) => [' '.repeat(depth) + entry.id, ...drawn(entry.children, depth + 1)]);
const apply = (before: readonly Item[], { create = [], change = [], remove = [] }: Changes): Item[] => {
  const changes = new Map(change.map((one: Change) => [one.id, one]));
  const gone = new Set(remove.map(({ id }) => id));
  const after = before.filter(({ id }) => !gone.has(id)).map((one) => (changes.has(one.id) ? { ...one, data: changes.get(one.id)!.to(one.data) as CurriculumNode } : one));
  return [...after, ...create.map(({ data }) => item(data as CurriculumNode))];
};
/** Everybody else reads the entries as one list. It has to be in the order of the tree. */
const expectOneList = (all: readonly Item[]) => {
  const numbers = treeOf(all).roots.flatMap(branchOf).map(({ data }) => data.order);
  expect(numbers).toEqual([...new Set(numbers)].sort((a, b) => a - b));
};

describe('the tree', () => {
  it('puts everything below what it names, in the order of the numbers', () => {
    const { roots, lost } = treeOf(items.toReversed());
    expect(drawn(roots)).toEqual(['school', ' kg1', '  colours', '   red', '    see-red', '   blue', '  shapes', ' kg2']);
    expect(lost).toEqual([]);
  });
  it('loses nothing whose place is gone, and survives a circle', () => {
    expect(drawn(treeOf(items.filter(({ id }) => id !== 'kg1')).lost)).toEqual(['colours', ' red', '  see-red', ' blue', 'shapes']);
    const circle = [node('a', 'b', 'unit', 0), node('b', 'a', 'unit', 1), node('c', 'c', 'unit', 2)].map(item);
    expect(treeOf(circle).lost.flatMap(branchOf).map(({ id }) => id).sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('levels', () => {
  const { byId } = treeOf(items);
  it('go on like the entries that are there', () => {
    expect(levelsBelow(null)).toEqual(['curriculum']);
    expect(levelsBelow(byId.get('red')!)).toEqual(['objective', 'competency']);
    expect(usualLevel(byId.get('kg1')!)).toBe('unit');
    expect(usualLevel(byId.get('kg2')!)).toBe('term');
    expect(usualLevel(treeOf([item(node('last', null, 'competency'))]).lost[0])).toBeUndefined();
  });
  it('stay between what is above and what is below', () => {
    expect(levelsFor(byId.get('colours')!)).toEqual(['term', 'unit']);
    expect(levelsFor(byId.get('shapes')!)).toEqual(['term', 'unit', 'lesson', 'objective', 'competency']);
    expect(levelsFor(byId.get('school')!)).toEqual(['curriculum']);
  });
  it('decide where an entry can go', () => {
    const tree = treeOf(items);
    expect(placesFor(tree, tree.byId.get('red')!).map(({ id }) => id)).toEqual(['school', 'kg1', 'colours', 'shapes', 'kg2']);
    expect(placesFor(tree, tree.byId.get('kg1')!).map(({ id }) => id)).toEqual(['school']);
  });
});

it('finds words in every language and in the notes, with the way that leads there', () => {
  const tree = treeOf([...items.filter(({ id }) => id !== 'red'), item(node('red', 'colours', 'lesson', 3, { title: { en: 'Red things', ar: 'أشياء حَمراء' }, notes: { fr: 'En été' } }))]);
  for (const words of ['red THINGS', 'حمراء', 'été']) expect(findIn(tree, words)).toEqual({ fitting: new Set(['red']), way: new Set(['school', 'kg1', 'colours']) });
  expect(findIn(tree, 'red blue').fitting.size).toBe(0);
});

it('counts every game once, for an entry and for all that is above it', () => {
  const counts = gamesIn(treeOf(items), [game('one', 'see-red', 'red'), game('two', 'see-red', 'see-red', 'elsewhere'), game('three', 'shapes')]);
  expect(Object.fromEntries([...counts].map(([id, games]) => [id, games.length]))).toEqual({ school: 3, kg1: 3, colours: 2, red: 2, 'see-red': 2, blue: 0, shapes: 1, kg2: 0 });
});

describe('changing it', () => {
  it('adds at the end of a branch', () => {
    const after = apply(items, adding(items, [node('green', 'colours', 'lesson'), node('see-green', 'green', 'objective'), node('more', null, 'curriculum')]));
    expect(drawn(treeOf(after).roots)).toEqual(['school', ' kg1', '  colours', '   red', '    see-red', '   blue', '   green', '    see-green', '  shapes', ' kg2', 'more']);
    expectOneList(after);
  });
  it('needs no other change once there is room between the numbers', () => {
    let now = apply(items, adding(items, [node('a', 'colours', 'lesson')]));
    for (const id of ['b', 'c', 'd']) {
      const changes = adding(now, [node(id, 'colours', 'lesson')]);
      expect(changes.change).toEqual([]);
      now = apply(now, changes);
      expectOneList(now);
    }
    expect(drawn(treeOf(now).roots).slice(5, 10)).toEqual(['   blue', '   a', '   b', '   c', '   d']);
  });
  it('moves a branch to another place, with everything below it', () => {
    const after = apply(items, moving(items, 'colours', 'kg2', null));
    expect(drawn(treeOf(after).roots)).toEqual(['school', ' kg1', '  shapes', ' kg2', '  colours', '   red', '    see-red', '   blue']);
    expectOneList(after);
    const back = apply(after, moving(after, 'colours', 'kg1', null));
    expect(drawn(treeOf(back).roots)).toEqual(drawn(treeOf(items).roots));
    expectOneList(back);
  });
  it('moves it behind the neighbour that somebody has chosen, wherever that one is by then', () => {
    const lessons = (all: readonly Item[]) => treeOf(all).byId.get('colours')!.children.map(({ id }) => id);
    const now = apply(items, adding(items, ['green', 'white'].map((id) => node(id, 'colours', 'lesson'))));
    const sorted = apply(now, sorting(now, 'colours', ['white', 'blue', 'green', 'red']));
    const after = apply(sorted, moving(sorted, 'red', 'colours', 'blue'));
    expect(lessons(after)).toEqual(['white', 'blue', 'red', 'green']);
    expectOneList(after);
    // It has left for somewhere else.
    const without = sorted.filter(({ id }) => id !== 'blue');
    expect(lessons(apply(without, moving(without, 'white', 'colours', 'blue')))).toEqual(['green', 'red', 'white']);
  });
  it('finds a place for what has lost its own', () => {
    const without = items.filter(({ id }) => id !== 'kg1');
    const after = apply(without, moving(without, 'shapes', 'kg2', null));
    expect(drawn(treeOf(after).roots)).toEqual(['school', ' kg2', '  shapes']);
    expect(drawn(treeOf(after).lost)).toEqual(['colours', ' red', '  see-red', ' blue']);
  });
  it('sorts the entries of one place, and keeps what somebody added meanwhile', () => {
    const now = apply(items, adding(items, [node('kg3', 'school', 'grade')]));
    const after = apply(now, sorting(now, 'school', ['kg2', 'kg1']));
    expect(drawn(treeOf(after).roots)).toEqual(['school', ' kg2', ' kg1', '  colours', '   red', '    see-red', '   blue', '  shapes', ' kg3']);
    expectOneList(after);
  });
  it('sorts what has lost its place just as well', () => {
    const without = items.filter(({ id }) => id !== 'kg1');
    const after = apply(without, sorting(without, null, ['shapes', 'colours']));
    expect(drawn(treeOf(after).lost)).toEqual(['shapes', 'colours', ' red', '  see-red', ' blue']);
    expect(drawn(treeOf(after).roots)).toEqual(['school', ' kg2']);
    // The first one may have been deleted meanwhile.
    expect(apply(without, sorting(without, null, ['gone', 'shapes', 'colours']))).toEqual(after);
  });
  it('stops when the place is gone, and leaves everything as it is', () => {
    for (const change of [() => adding(items, [node('green', 'gone', 'lesson')]), () => moving(items, 'red', 'gone', null), () => moving(items, 'gone', 'kg1', null), () => sorting(items, 'gone', ['red']), () => sorting(items, 'colours', ['gone'])]) {
      expect(change).toThrow(expect.objectContaining({ code: 'not-found' }));
    }
  });
  it('does not add again what was saved, when only the answer had got lost', () => {
    const [green, below] = [node('green', 'colours', 'lesson'), node('see-green', 'green', 'objective')];
    const now = apply(items, adding(items, [green]));
    expect(adding(now, [green])).toEqual({ create: [], change: [] });
    expect(adding(now, [green, below]).create?.map(({ data }) => data.id)).toEqual(['see-green']);
  });
  it('deletes from the bottom up and takes the links out of the games', () => {
    const { change, remove } = removing(items, [game('one', 'see-red', 'shapes'), game('two', 'shapes')], treeOf(items).byId.get('colours')!);
    expect(remove?.map(({ id }) => id)).toEqual(['blue', 'see-red', 'red', 'colours']);
    expect(change?.map(({ id, to }) => [id, to({ objectiveIds: ['see-red', 'shapes'] } as never)])).toEqual([['one', { objectiveIds: ['shapes'] }]]);
  });
  it('leaves alone what somebody else has moved away or added in the meantime', () => {
    const seen = treeOf(items).byId.get('colours')!;
    const moved = apply(items, moving(items, 'red', 'shapes', null));
    const now = apply(moved, adding(moved, [node('green', 'colours', 'lesson')]));
    const { change, remove } = removing(now, [game('one', 'see-red', 'blue')], seen);
    expect(remove?.map(({ id }) => id)).toEqual(['blue', 'colours']);
    expect(change?.map(({ to }) => to({ objectiveIds: ['see-red', 'blue'] } as never))).toEqual([{ objectiveIds: ['see-red'] }]);
    // Somebody else was faster, and everything is gone already.
    expect(removing([], [game('one', 'shapes')], seen)).toEqual({ change: [], remove: [] });
  });
  it('makes a sample real, with everything below it', () => {
    const sample = [node('a', null, 'curriculum', 0, { sample: true }), node('b', 'a', 'grade', 1, { sample: true }), node('c', 'a', 'grade', 2)].map(item);
    const changes = adopting(treeOf(sample).roots[0]);
    expect(changes.change?.map(({ id }) => id)).toEqual(['a', 'b']);
    expect(apply(sample, changes).some(({ data }) => data.sample)).toBe(false);
  });
});

describe('numbers', () => {
  const list = (...numbers: (number | undefined)[]) => numbers.map((order, i): Entry => ({ id: String(i), data: node(String(i), null, 'unit', order), item: order === undefined ? undefined : item(node(String(i), null, 'unit', order)), parent: null, children: [] }));
  const after = (...numbers: (number | undefined)[]) => {
    const next = renumbered(list(...numbers));
    return numbers.map((number, i) => next.get(String(i)) ?? number);
  };
  it('changes nothing that is right', () => {
    expect(renumbered(list(3, 7, 8)).size).toBe(0);
    expect(renumbered([]).size).toBe(0);
  });
  it('fills the room between two entries', () => {
    expect(after(100, undefined, undefined, 200)).toEqual([100, 110, 120, 200]);
    expect(after(100, undefined, 104)).toEqual([100, 102, 104]);
    expect(after(undefined, 5)).toEqual([-985, 5]);
    expect(after(undefined, undefined)).toEqual([1000, 2000]);
  });
  it('pushes on only as many as it must', () => {
    expect(after(1, undefined, 2, 3, 900, 901)).toEqual([1, 11, 21, 31, 900, 901]);
    expect(after(1, 2, undefined, 3, 4)).toEqual([1, 2, 1002, 2002, 3002]);
  });
  it('lets the longer part stay when two change places', () => {
    expect(after(500, 100, 200, 300, 400)).toEqual([-890, 100, 200, 300, 400]);
  });
});
