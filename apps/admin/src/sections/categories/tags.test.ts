import { describe, expect, it } from 'vitest';
import type { AdminItem, Tag } from '@zero1/core';
import { picture } from '../../test-kit.tsx';
import type { Change } from './changes.ts';
import { joinNames, renameOn, reword, sameName, tagUse, wordFor, wordsOf } from './tags.ts';

const weather: Tag = { id: 'tag-1', name: { en: 'weather', fr: 'météo', ar: 'طقس' } };
const rain: Tag = { id: 'tag-2', name: { en: 'rain', fr: 'pluie' } };
/** Shares a word with the tag before it. */
const forecast: Tag = { id: 'tag-3', name: { en: 'forecast', fr: 'météo' } };
const tags = [weather, rain, forecast];
const thing = (id: string, words: string[]) => ({ id, data: { ...picture(id).data, tags: words } }) as AdminItem<'resource'>;
const things = [thing('cloud', ['weather', 'sky']), thing('sun', ['Météo', 'weather']), thing('drop', ['rain', '7'])];
const after = (changes: Change[]) => Object.fromEntries(changes.map(({ id, to }) => [id, (to(things.find((one) => one.id === id)!.data) as AdminItem<'resource'>['data']).tags]));

describe('where tags are used', () => {
  const used = tagUse(tags, things.map(({ data }) => data));
  it('counts a thing once, in whatever language its words are', () => {
    expect(Object.fromEntries(used.things)).toEqual({ 'tag-1': ['cloud', 'sun'], 'tag-2': ['drop'], 'tag-3': [] });
  });
  it('finds words that nobody has translated, but not numbers', () => {
    expect([...used.strangers]).toEqual([['sky', ['cloud']]]);
  });
});

describe('changing tags', () => {
  it('writes the new word on every thing that lost its old one', () => {
    const old = wordsOf(tags, ['tag-1']);
    expect(after(renameOn(things, old, { en: 'climate', fr: 'météo', ar: 'طقس' }))).toEqual({ cloud: ['climate', 'sky'], sun: ['Météo', 'climate'] });
    expect(renameOn(things, old, { ...weather.name, ar: 'الطقس' })).toEqual([]);
  });
  it('joins tags without leaving a word twice', () => {
    expect(after(reword(things, wordsOf(tags, ['tag-1', 'tag-2']), 'weather'))).toEqual({ cloud: ['weather', 'sky'], sun: ['weather'], drop: ['weather', '7'] });
    expect(joinNames([rain.name, weather.name])).toEqual({ en: 'rain', fr: 'pluie', ar: 'طقس' });
  });
  it('takes a deleted tag off all things, but leaves a word that another tag has', () => {
    expect(after(reword(things, wordsOf(tags, ['tag-1']), null))).toEqual({ cloud: ['sky'], sun: [] });
    expect(reword(things, wordsOf(tags, ['tag-3']), null)).toEqual([]);
  });
  it('knows when a name is taken', () => {
    expect(sameName([weather, rain], 'tag-2', { fr: 'METEO' })).toBe(weather);
    expect(sameName([weather, rain], 'tag-2', { en: 'rain' })).toBeUndefined();
    expect(wordFor({ fr: 'pluie' })).toBe('pluie');
  });
});
