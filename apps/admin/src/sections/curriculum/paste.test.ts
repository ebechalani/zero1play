import { describe, expect, it } from 'vitest';
import type { CurriculumNode } from '@zero1/core';
import { languageOf, readColumns, readRows, withColumn } from './paste.ts';
import { treeOf, type Entry, type Item, type Level } from './tree.ts';

const item = (id: string, parentId: string | null, level: Level, title: CurriculumNode['title'] = { en: id }, order = 0) =>
  ({ kind: 'curriculum', id, version: 1, status: 'published', inCore: true, data: { id, parentId, level, title, order, sample: false } }) as Item;
const items = [item('school', null, 'curriculum'), item('kg1', 'school', 'grade', { en: 'KG1' }, 10), item('kg2', 'school', 'grade', { en: 'KG2' }, 20)];
const tree = treeOf(items);
const kg1 = tree.byId.get('kg1')!;

describe('reading lines', () => {
  it('takes the cells of a spreadsheet as they are', () => {
    expect(readRows('Unit 1\tLesson 1\r\n\tLesson 2\tCount\r\n\r\n')).toEqual([['Unit 1', 'Lesson 1'], ['', 'Lesson 2', 'Count']]);
    expect(readRows('1.\tAnimals\tCows')).toEqual([['1.', 'Animals', 'Cows']]);
    expect(readRows(' \n\n')).toEqual([]);
  });
  it('understands indented lines, with tabs or with spaces', () => {
    expect(readRows('Unit 1\n\tLesson 1\n\t\tCount\n\tLesson 2\nUnit 2')).toEqual([['Unit 1'], ['', 'Lesson 1'], ['', '', 'Count'], ['', 'Lesson 2'], ['Unit 2']]);
    expect(readRows('  Unit 1\n     Lesson 1\n    Lesson 2\n  Unit 2')).toEqual([['Unit 1'], ['', 'Lesson 1'], ['', 'Lesson 2'], ['Unit 2']]);
    // Empty cells behind the last one are only the shape of what was marked.
    expect(readRows('Unit 1\t\t\n\tLesson 1\t')).toEqual([['Unit 1'], ['', 'Lesson 1']]);
  });
  it('understands dots and numbers without any indentation', () => {
    expect(readRows('Animals\n•\tCows\n• Ducks\nNumbers\n• One')).toEqual([['Animals'], ['', 'Cows'], ['', 'Ducks'], ['Numbers'], ['', 'One']]);
    expect(readRows('•\tAnimals\no\tCows\n§\tSee a cow\n•\tNumbers')).toEqual([['Animals'], ['', 'Cows'], ['', '', 'See a cow'], ['Numbers']]);
    expect(readRows('1. Animals\n1.1 Cows\n1.1.1 See a cow\n1.2 Ducks\n2. Numbers')).toEqual([['Animals'], ['', 'Cows'], ['', '', 'See a cow'], ['', 'Ducks'], ['Numbers']]);
    expect(readRows('1- الحيوانات\nأ- البقرة\n٢- الأعداد')).toEqual([['الحيوانات'], ['', 'البقرة'], ['الأعداد']]);
  });
  it('leaves words alone that only look like numbers', () => {
    expect(readRows('3 little pigs\nT-shirts\n1–5')).toEqual([['3 little pigs'], ['T-shirts'], ['1–5']]);
  });
});

describe('what the columns hold', () => {
  const read = (text: string, parent: Entry = kg1, lang: 'en' | 'fr' | 'ar' = 'en') => {
    const { columns, lang: main, rows } = readColumns(readRows(text), parent, lang);
    return { columns, lang: main, rows: rows.length };
  };
  it('are the next levels, one after the other', () => {
    expect(read('Term 1\tAnimals\tCows')).toEqual({ columns: ['term', 'unit', 'lesson'], lang: 'en', rows: 1 });
    expect(read('KG3', tree.roots[0]).columns).toEqual(['grade']);
    // Below a grade that has units already come more units.
    const all = [...items, item('animals', 'kg1', 'unit')];
    expect(readColumns([['Numbers', 'One']], treeOf(all).byId.get('kg1')!, 'en').columns).toEqual(['unit', 'lesson']);
  });
  it('are what the headings say, in any language', () => {
    expect(read('Unit\tLesson\tLearning objectives\nAnimals\tCows\tSee a cow')).toEqual({ columns: ['unit', 'lesson', 'objective'], lang: 'en', rows: 1 });
    expect(read('Unité\tSemaine\tLeçons\tRemarques\nAnimaux\t3\tVache\tDehors')).toEqual({ columns: ['unit', '', 'lesson', 'notes'], lang: 'en', rows: 1 });
    expect(read('الصف الدراسي\tالوحدة\tالدرس\tأهداف التعلم\nالروضة\tالحيوانات\tالبقرة\tيرى بقرة')).toEqual({ columns: ['', 'unit', 'lesson', 'objective'], lang: 'ar', rows: 1 });
  });
  it('can be one entry in several languages', () => {
    expect(read('Lesson (FR)\tLesson (AR)\tObjective FR\tObjective AR\nVache\tبقرة\tVoir une vache\tيرى بقرة')).toEqual({ columns: ['lesson', 'ar', 'objective', 'ar'], lang: 'fr', rows: 1 });
    // Single words are the same in English and in French. Then the headings tell.
    expect(read('Unit\tUnité\tLesson\tLeçon\nAnimals\tAnimaux\tCow\tVache', kg1, 'fr')).toEqual({ columns: ['unit', 'fr', 'lesson', 'fr'], lang: 'en', rows: 1 });
    expect(read('الوحدة\tUnit\tUnité\nالحيوانات\tAnimals\tAnimaux')).toEqual({ columns: ['unit', 'en', 'fr'], lang: 'ar', rows: 1 });
    expect(read('Unit\tLesson\nLes animaux\tLa vache et le veau')).toEqual({ columns: ['unit', 'lesson'], lang: 'fr', rows: 1 });
    // Nobody has to use the language of the list: here somebody works in French.
    expect(read('Term\tLesson\tLesson (FR)\tNotes\nTerm 1\tCows and calves\tVaches\tBring pictures', kg1, 'fr')).toEqual({ columns: ['term', 'lesson', 'fr', 'notes'], lang: 'en', rows: 1 });
    expect(read('Term 1\tAnimals\tThe cow and the calf', kg1, 'fr').lang).toBe('en');
    expect(read('Lesson\tLesson FR\nCows\tVaches', kg1, 'fr')).toEqual({ columns: ['lesson', 'fr'], lang: 'en', rows: 1 });
    expect(read('Lesson\tObjective\tObjective\nCows\tSee a cow\tDraw a cow').columns).toEqual(['lesson', 'objective', 'objective']);
    expect(read('English\tFrançais\tالعربية\nCow\tVache\tبقرة')).toEqual({ columns: ['term', 'fr', 'ar'], lang: 'en', rows: 1 });
    expect(read('Cow\tVache\tبقرة\nDuck\tCanard\tبطة', kg1, 'fr')).toEqual({ columns: ['term', 'fr', 'ar'], lang: 'en', rows: 2 });
    expect(read('Animals\tCows\tبقر\n\tDucks\tبط')).toEqual({ columns: ['term', 'unit', 'ar'], lang: 'en', rows: 2 });
  });
  it('do not count what only numbers the rows', () => {
    expect(read('1\tAnimals\n2\tNumbers').columns).toEqual(['', 'term']);
    expect(read('1\n2').columns).toEqual(['term']);
  });
  it('never take a name for a heading', () => {
    expect(read('Unit 1\tLesson 1\nUnit 2\tLesson 1').rows).toBe(2);
    expect(read('Lesson').rows).toBe(1);
  });
  it('move along when one of them is corrected', () => {
    expect(withColumn(['', 'term', 'unit', 'fr', 'lesson'], 1, 'unit')).toEqual(['', 'unit', 'lesson', 'fr', 'objective']);
    expect(withColumn(['term', 'unit'], 1, 'objective')).toEqual(['term', 'objective']);
    expect(withColumn(['objective', 'competency'], 0, 'competency')).toEqual(['competency', '']);
    expect(withColumn(['unit', 'lesson'], 0, '')).toEqual(['', 'lesson']);
  });
});

it('tells French from English, and Arabic from both', () => {
  expect(languageOf('Nommer les parties du corps', 'en')).toBe('fr');
  expect(languageOf('Name the parts of the body', 'fr')).toBe('en');
  expect(languageOf('Photos', 'fr')).toBe('fr');
  expect(languageOf('Photos', 'ar')).toBe('en');
  expect(languageOf('جسمي 1 KG', 'en')).toBe('ar');
});
