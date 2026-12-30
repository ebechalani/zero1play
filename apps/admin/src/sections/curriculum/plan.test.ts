import { describe, expect, it } from 'vitest';
import type { CurriculumNode } from '@zero1/core';
import { readColumns, readRows } from './paste.ts';
import { planEntries, previewOf } from './plan.ts';
import { adding, treeOf, type Entry, type Item, type Level } from './tree.ts';

const item = (id: string, parentId: string | null, level: Level, title: CurriculumNode['title'] = { en: id }, order = 0) =>
  ({ kind: 'curriculum', id, version: 1, status: 'published', inCore: true, data: { id, parentId, level, title, order, sample: false } }) as Item;
const items = [item('school', null, 'curriculum'), item('kg1', 'school', 'grade', { en: 'KG1' }, 10), item('kg2', 'school', 'grade', { en: 'KG2' }, 20)];
const kg1 = treeOf(items).byId.get('kg1')!;

/** What comes out, as it is shown before it is saved. */
const result = (text: string, parent: Entry = kg1, all = items) => {
  const now = treeOf(all);
  const place = now.byId.get(parent.id)!;
  const plan = planEntries(readColumns(readRows(text), place, 'en'), place);
  return previewOf(all, plan, place).map(({ entry: { data, item }, depth }) => `${'  '.repeat(depth)}${item ? '= ' : ''}${data.level}: ${Object.values(data.title).join(' | ')}${data.notes ? ` (${Object.values(data.notes).join()})` : ''}`);
};

describe('the entries that come out', () => {
  it('are the same for a table with empty cells, a table that repeats them and a list', () => {
    const wanted = ['term: Term 1', '  unit: Animals', '    lesson: Cows', '    lesson: Ducks', '  unit: Numbers', '    lesson: One'];
    expect(result('Term 1\tAnimals\tCows\n\t\tDucks\n\tNumbers\tOne')).toEqual(wanted);
    expect(result('Term 1\tAnimals\tCows\nTerm 1\tAnimals\tDucks\nTerm 1\tNumbers\tOne')).toEqual(wanted);
    expect(result('Term 1\n  Animals\n    Cows\n    Ducks\n  Numbers\n    One')).toEqual(wanted);
  });
  it('are joined when a table comes back to a unit, but two lessons may have one name', () => {
    expect(result('Term 1\tAnimals\nTerm 2\tNumbers\nterm 1\tColours\nTerm 1\t')).toEqual(['term: Term 1', '  unit: Animals', '  unit: Colours', 'term: Term 2', '  unit: Numbers']);
    expect(result('Term 1\n\tReview\n\tNumbers\n\tReview')).toEqual(['term: Term 1', '  unit: Review', '  unit: Numbers', '  unit: Review']);
  });
  it('do not lose a level that was left out', () => {
    expect(result('Unit\tLesson\tObjective\nAnimals\t\tSee a cow\n\tDucks\tSee a duck')).toEqual(['unit: Animals', '  objective: See a cow', '  lesson: Ducks', '    objective: See a duck']);
  });
  it('have their names in all languages, and their notes', () => {
    expect(result('Lesson EN\tLesson FR\tLesson AR\tNotes\nCows\tVaches\tبقر\tOutside\n\t\tبط\t')).toEqual(['lesson: Cows | Vaches | بقر (Outside)', 'lesson: بط']);
    expect(result('Unit\tFrançais\tLesson\nAnimals\t\tCows\nAnimals\tAnimaux\tDucks')).toEqual(['unit: Animals | Animaux', '  lesson: Cows', '  lesson: Ducks']);
  });
  it('do not repeat what is saved already', () => {
    const all = [...items, item('animals', 'kg1', 'unit', { en: 'Animals' }), item('cows', 'animals', 'lesson', { en: 'Cows' })];
    expect(result('Animals\tCows\nAnimals\tDucks\nNumbers\tOne', kg1, all)).toEqual(['= unit: Animals', '  = lesson: Cows', '  lesson: Ducks', 'unit: Numbers', '  lesson: One']);
    expect(result('Animals\tCows', kg1, all)).toEqual(['= unit: Animals', '  = lesson: Cows']);
  });
  it('bring the names that saved ones do not have yet, and change no others', () => {
    const all = [...items, item('cows', 'kg1', 'term', { en: 'Cows', fr: 'Vaches' }, 11), item('ducks', 'kg1', 'term', { en: 'Ducks' }, 12)];
    const plan = planEntries(readColumns(readRows('cows\tDes vaches\tبقر\nDucks\tCanards\tبط'), kg1, 'en'), treeOf(all).byId.get('kg1')!);
    expect(plan.nodes).toEqual([]);
    const { change = [] } = adding(all, plan.nodes, plan.texts);
    expect(change.map(({ id, to }) => [id, (to(all.find((one) => one.id === id)!.data) as CurriculumNode).title])).toEqual([
      ['cows', { en: 'Cows', fr: 'Vaches', ar: 'بقر' }],
      ['ducks', { en: 'Ducks', fr: 'Canards', ar: 'بط' }],
    ]);
  });
  it('stand below the right entry, and none of them is a sample', () => {
    const { nodes } = planEntries(readColumns(readRows('Term 1\tAnimals'), kg1, 'en'), kg1);
    expect(nodes.map(({ parentId, level, sample }) => [parentId, level, sample])).toEqual([['kg1', 'term', false], [nodes[0].id, 'unit', false]]);
  });
});
