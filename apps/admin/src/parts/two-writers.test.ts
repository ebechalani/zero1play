import { describe, expect, it } from 'vitest';
import { lostTexts, writeOver } from './two-writers.ts';

const SEEN = { en: 'Boats', fr: 'Bateaux' };

describe('two people who write in the same place', () => {
  it('keeps every language that this person has left alone', () => {
    const now = { en: 'Ships', fr: 'Bateaux', ar: 'سفن' };
    const mine = { en: 'Boats', fr: 'Les bateaux ' };
    expect(writeOver(now, SEEN, mine)).toEqual({ en: 'Ships', fr: 'Les bateaux', ar: 'سفن' });
    expect(lostTexts(now, SEEN, mine)).toEqual([]);
    expect(writeOver(undefined, undefined, { en: 'New' })).toEqual({ en: 'New' });
  });

  it('knows whose words go lost', () => {
    const now = { en: 'Ships', fr: 'Navires' };
    expect(lostTexts(now, SEEN, { en: 'Rowing boats', fr: '' })).toEqual(['Ships', 'Navires']);
    expect(writeOver(now, SEEN, { en: 'Rowing boats', fr: '' })).toEqual({ en: 'Rowing boats' });
    // The same idea at the same time, or nothing left of theirs: there is nothing to tell.
    expect(lostTexts({ en: 'Ships' }, SEEN, { en: 'Ships', fr: 'Barques' })).toEqual([]);
  });
});
