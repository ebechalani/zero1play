import { expect, it } from 'vitest';
import { frameFor } from './frame.ts';

it('goes with the colour of the world', () => {
  const frames = Object.entries({ blue: '#2563EB', purple: '#8B5CF6', green: '#5BBF4A', turquoise: '#14B8A6', orange: '#F97316', yellow: '#FFC936', red: '#EF4444' }).map(([name, color]) => [name, frameFor(color)]);
  expect(Object.fromEntries(frames)).toEqual({ blue: 'blue', purple: 'blue', green: 'green', turquoise: 'green', orange: 'gold', yellow: 'gold', red: 'gold' });
  // A colour in any other notation is no reason to stop.
  expect(frameFor('tomato')).toBe('gold');
});
