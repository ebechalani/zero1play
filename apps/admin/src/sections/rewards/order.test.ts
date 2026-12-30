import { expect, it } from 'vitest';
import { moved } from '@zero1/studio/SortableList.tsx';
import { placeInWhole } from './order.ts';

const whole = ['a', 'B', 'c', 'D', 'e', 'F'];
const shown = ['B', 'D', 'F'];
const after = (from: number, to: number) => {
  const place = placeInWhole(whole, shown, from, to);
  return moved(whole, place.from, place.to).join('');
};

it('moves something in the whole list as it was moved in a part of it', () => {
  expect(after(0, 1)).toBe('acDBeF');
  expect(after(0, 2)).toBe('acDeFB');
  expect(after(2, 0)).toBe('aFBcDe');
  expect(after(2, 1)).toBe('aBFcDe');
  expect(after(1, 0)).toBe('aDBceF');
});
