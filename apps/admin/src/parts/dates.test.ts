import { expect, it } from 'vitest';
import { momentText } from './dates.ts';

it('says "1er" for the first of a month, in French only', () => {
  expect(momentText('2027-03-01T01:01:00', 'fr')).toMatch(/^1er mars 2027.* 01:01$/);
  expect(momentText('2027-03-11T01:01:00', 'fr')).toMatch(/^11 mars 2027.* 01:01$/);
  expect(momentText('2027-03-01T01:01:00', 'en')).toMatch(/^1 Mar 2027.* 01:01$/);
});
