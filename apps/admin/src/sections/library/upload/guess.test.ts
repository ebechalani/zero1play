import { describe, expect, it } from 'vitest';
import { zCategory, zResource, type Resource } from '@zero1/core';
import { guessThing, nameFinder, readFileName } from './guess.ts';

const time = '2027-01-01T00:00:00.000Z';
const thing = (id: string, en: string, fr: string, ar: string, more: Partial<Resource> = {}): Resource =>
  zResource.parse({ id, version: 1, kind: 'object', name: { en, fr, ar }, category: 'food', createdAt: time, updatedAt: time, ...more });
const cow = thing('cow', 'cow', 'vache', 'بَقَرَة', { kind: 'animal', category: 'animals', subcategory: 'farm', plural: { en: 'cows', fr: 'vaches', ar: 'بَقَرَات' } });
const orange = thing('orange', 'orange', 'orange', 'بُرْتُقَالَة');
const names = nameFinder([cow, orange]);
const categories = [
  zCategory.parse({ id: 'food', name: { en: 'Food', fr: 'Aliments', ar: 'طَعَام' } }),
  zCategory.parse({ id: 'animals', name: { en: 'Animals', fr: 'Animaux', ar: 'حَيَوَانَات' }, subcategories: [{ id: 'sea', name: { en: 'Sea animals', fr: 'Animaux de la mer' } }] }),
];

describe('reading a file name', () => {
  it.each([
    ['cow_01.png', 'cow', null],
    ['red-apple.svg', 'red apple', null],
    ['RedApple@2x.webp', 'red apple', null],
    ['03 - Green Pear (2).PNG', 'green pear', null],
    ['cow01.jpg', 'cow', null],
    ['ice%20cream.png', 'ice cream', null],
    ['photos/farm/cow copy.png', 'cow', null],
    ['apple_512x512.png', 'apple', null],
    ['apollo 11 rocket.png', 'apollo 11 rocket', null],
    ['cow_fr.mp3', 'cow', 'fr'],
    ['vache-fr.wav', 'vache', 'fr'],
    ['cow-ar.m4a', 'cow', 'ar'],
    ['fr_vache_02.wav', 'vache', 'fr'],
    ['cow (French).mp3', 'cow', 'fr'],
    ['chat en boule.png', 'chat en boule', null],
    ['éléphant.png', 'éléphant', 'fr'],
    ['بقرة.png', 'بقرة', 'ar'],
    ['بقرة_1.png', 'بقرة', 'ar'],
    ['fr.png', 'fr', null],
  ])('%s', (file, words, lang) => expect(readFileName(file)).toMatchObject({ words, lang }));

  it.each(['IMG_2034.JPG', '0001.png', 'image (3).png', 'Screenshot 2027.png'])('knows nothing from %s', (file) => expect(readFileName(file).words).toBe(''));

  it('sees what kind of thing it is', () => {
    expect(readFileName('bg-farm.svg')).toMatchObject({ words: 'farm', kind: 'background' });
    expect(readFileName('flag_lebanon.png')).toMatchObject({ words: 'lebanon', kind: 'flag' });
    expect(readFileName('number-5.png')).toMatchObject({ words: '5', kind: 'number' });
    expect(readFileName('flag.png')).toMatchObject({ words: 'flag', kind: null });
  });

  it('tells a noise from a voice', () => {
    expect(readFileName('cow-sound.mp3')).toMatchObject({ words: 'cow', isNoise: true });
    expect(readFileName('bruit vache.mp3')).toMatchObject({ words: 'vache', isNoise: true });
    expect(readFileName('cow.mp3').isNoise).toBe(false);
  });
});

describe('finding the thing of a sound', () => {
  it('knows the name in every language, one or many, with and without its article', () => {
    expect(names.find('cow', null)).toMatchObject({ resource: { id: 'cow' }, lang: 'en' });
    expect(names.find('vache', null)).toMatchObject({ resource: { id: 'cow' }, lang: 'fr' });
    expect(names.find('la vache', null)?.lang).toBe('fr');
    expect(names.find('البقرة', null)).toMatchObject({ resource: { id: 'cow' }, lang: 'ar' });
    expect(names.find('cows', null)?.resource.id).toBe('cow');
    expect(names.find('horse', null)).toBeUndefined();
    expect(names.find('', null)).toBeUndefined();
  });
  it('prefers the wanted language, and what was just added', () => {
    expect(names.find('orange', 'fr')?.lang).toBe('fr');
    const both = nameFinder([cow, { ...cow, id: 'new-cow' }]);
    expect(both.find('cow', 'en')?.resource.id).toBe('cow');
    expect(both.find('cow', 'en', ({ id }) => id === 'new-cow')?.resource.id).toBe('new-cow');
  });
});

describe('guessing a new thing', () => {
  const guess = (name: string, folder = '') => guessThing({ name, folder }, 'en', names, categories, (category) => (category === 'animals' ? 'animal' : 'object'));
  it('is called like the one that is there already', () => {
    expect(guess('cow_02.png')).toEqual({ name: cow.name, kind: 'animal', category: 'animals', subcategory: 'farm' });
    expect(guess('vache.png').name).toEqual(cow.name);
  });
  it('lies near the thing in its name, but is not called like it', () => {
    expect(guess('big cow.png')).toEqual({ name: { en: 'big cow' }, kind: 'animal', category: 'animals', subcategory: 'farm' });
    expect(guess('orange juice.png')).toMatchObject({ name: { en: 'orange juice' }, category: 'food' });
    const french = guessThing({ name: 'vache orange.png', folder: '' }, 'fr', names, categories, () => 'object');
    expect(french).toMatchObject({ name: { fr: 'vache orange' }, category: 'animals' });
  });
  it('sees in which language a name is written, whatever somebody works in', () => {
    const inFrench = (name: string) => guessThing({ name, folder: '' }, 'fr', names, categories, () => 'object');
    expect(inFrench('big cow.png')).toMatchObject({ name: { en: 'big cow' }, category: 'animals' });
    expect(guess('grosse vache.png')).toMatchObject({ name: { fr: 'grosse vache' }, category: 'animals' });
    // Called the same in both languages, or known in none: the own language is the best guess.
    expect(inFrench('orange douce.png').name).toEqual({ fr: 'orange douce' });
    expect(inFrench('dragon rouge.png').name).toEqual({ fr: 'dragon rouge' });
    expect(inFrench('big cow-fr.png').name).toEqual({ fr: 'big cow' });
  });
  it('knows only what the file name says about something new', () => {
    expect(guess('red-tractor.png')).toEqual({ name: { en: 'red tractor' }, kind: 'object', category: null, subcategory: null });
    expect(guess('tracteur-fr.png').name).toEqual({ fr: 'tracteur' });
    expect(guess('IMG_2034.png').name).toEqual({});
  });
  it('listens to the folder', () => {
    expect(guess('shark.png', 'Animals')).toMatchObject({ kind: 'animal', category: 'animals', subcategory: null });
    expect(guess('shark.png', 'new/02_animaux de la mer')).toMatchObject({ kind: 'animal', category: 'animals', subcategory: 'sea' });
    expect(guess('cow.png', 'Food')).toMatchObject({ category: 'food', subcategory: null });
    expect(guess('shark.png', 'Downloads').category).toBeNull();
  });
  it('does not take a background for the animal of the same name', () => {
    expect(guess('bg-cow.png')).toMatchObject({ kind: 'background', category: null, name: { en: 'cow' } });
  });
});
