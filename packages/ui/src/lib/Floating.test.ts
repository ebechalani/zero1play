import { describe, expect, it } from 'vitest';
import { placeNear } from './Floating.tsx';

const screen = { width: 1000, height: 600 };
const box = { width: 200, height: 100 };
const at = (left: number, top: number) => ({ left, top, width: 100, height: 40 });

describe('placeNear', () => {
  it('sits on the wished side, aligned with the reading direction', () => {
    expect(placeNear(at(400, 200), box, screen, { side: 'bottom', align: 'start' }, false)).toMatchObject({ x: 400, y: 248, edge: 'bottom' });
    expect(placeNear(at(400, 200), box, screen, { side: 'bottom', align: 'start' }, true)).toMatchObject({ x: 300, y: 248 });
    expect(placeNear(at(400, 200), box, screen, { side: 'end', align: 'center' }, false)).toMatchObject({ x: 508, y: 170, edge: 'right' });
    expect(placeNear(at(400, 200), box, screen, { side: 'end', align: 'center' }, true)).toMatchObject({ x: 192, edge: 'left' });
  });
  it('moves to the other side when there is no room', () => {
    expect(placeNear(at(400, 540), box, screen, { side: 'bottom', align: 'center' }, false)).toMatchObject({ y: 432, edge: 'top' });
  });
  it('stays on the screen', () => {
    expect(placeNear(at(950, 200), box, screen, { side: 'bottom', align: 'start' }, false).x).toBe(792);
    expect(placeNear(at(-30, 200), box, screen, { side: 'top', align: 'end' }, false).x).toBe(8);
  });
  it('limits the height of a long list to the room there is', () => {
    const long = { width: 200, height: 2000 };
    expect(placeNear(at(400, 200), long, screen, { side: 'bottom', align: 'start' }, false)).toMatchObject({ y: 248, edge: 'bottom', maxHeight: 344 });
  });
});
