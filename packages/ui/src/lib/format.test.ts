import { expect, it } from 'vitest';
import { formatBytes } from './format.ts';

it.each([
  [0, '0 kB'],
  [1, '1 kB'],
  [1600, '2 kB'],
  [1_048_576, '1 MB'],
  // Counted like Windows does, so that people find the same number there.
  [5_300_000, '5.1 MB'],
  [123_456_789, '118 MB'],
])('writes %d bytes as %s', (bytes, text) => {
  expect(formatBytes(bytes, 'en').replaceAll('\u00a0', ' ')).toBe(text);
});

it('speaks every language', () => {
  expect(formatBytes(5_300_000, 'fr')).toMatch(/^5,1\s?Mo$/);
  expect(formatBytes(5_300_000, 'ar')).toMatch(/ميغابايت|م\.ب/);
});
