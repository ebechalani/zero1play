import { expect, it } from 'vitest';
import { shortWhenText, whenText } from './when.ts';

it('says when something happened as people do', () => {
  const now = new Date(2026, 11, 27, 9, 30);
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 5).toISOString();
  expect([at(27, 0), at(26, 23), at(24, 8)].map((time) => shortWhenText(time, 'en', now))).toEqual(['00:05', 'Yesterday', '24 Dec']);
  expect([at(27, 0), at(26, 23), at(24, 8)].map((time) => whenText(time, 'en', now))).toEqual(['Today, 00:05', 'Yesterday, 23:05', '24 Dec 2026, 08:05']);
  expect(whenText(at(26, 23), 'ar', now)).toMatch(/^أمس، /);
});
