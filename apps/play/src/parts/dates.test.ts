import { expect, it } from 'vitest';
import { dateText } from './dates.ts';

const FIRST = '2027-03-01T12:00:00';

it('says "1er" for the first of a month, in French only', () => {
  expect(dateText(FIRST, 'fr', { dateStyle: 'long' })).toBe('1er mars 2027');
  expect(dateText(FIRST, 'fr', { weekday: 'long', day: 'numeric', month: 'long' })).toBe('lundi 1er mars');
  expect(dateText('2027-03-11T12:00:00', 'fr', { dateStyle: 'long' })).toBe('11 mars 2027');
  expect(dateText('2027-03-21T01:00:00', 'fr', { dateStyle: 'long' })).toBe('21 mars 2027');
  expect(dateText(FIRST, 'en', { dateStyle: 'long' })).toBe('1 March 2027');
});

it('says nothing for a damaged date', () => {
  expect(dateText('yesterday', 'fr')).toBe('');
});
