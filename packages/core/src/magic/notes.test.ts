import { describe, expect, it } from 'vitest';
import type { ResourceNote } from '../schema/index.ts';
import { pick } from './fixtures.ts';
import { applyNotes } from './notes.ts';

const [cow] = pick('cow');
const note = (changes: Partial<ResourceNote>): ResourceNote => ({ id: 'cow', attributes: {}, favorite: false, usedAt: null, ...changes });

describe('applyNotes', () => {
  it('overrides names language by language', () => {
    expect(applyNotes(cow, note({ name: { en: 'Daisy', fr: ' ' } })).name).toEqual({ ...cow.name, en: 'Daisy' });
  });
  it('fills gaps in the facts, but the library knows better where it has one', () => {
    expect(applyNotes(cow, note({ attributes: { habitat: 'sea', legs: 'four', diet: ' ' } })).attributes).toEqual({ habitat: 'farm', legs: 'four' });
  });
  it('never changes the shared resource', () => {
    const before = structuredClone(cow);
    applyNotes(cow, note({ name: { en: 'Daisy' }, attributes: { legs: 'four' } }));
    expect(cow).toEqual(before);
  });
  it('returns the very same resource when there is nothing to add', () => {
    expect(applyNotes(cow, undefined)).toBe(cow);
    expect(applyNotes(cow, note({ favorite: true, name: { en: 'Cow' }, attributes: { habitat: 'sea' } }))).toBe(cow);
  });
});
