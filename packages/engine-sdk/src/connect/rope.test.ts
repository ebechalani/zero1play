import { describe, expect, it } from 'vitest';
import { knotOn, planColumns, ropePath } from './rope.ts';

const box = { x: 100, y: 100, width: 200, height: 80 };

describe('knotOn', () => {
  it('ties the rope to the side that faces the other end, in both reading directions', () => {
    expect(knotOn(box, { x: 900, y: 150 })).toEqual({ x: 300, y: 140, dx: 1, dy: 0 });
    expect(knotOn(box, { x: -900, y: 150 })).toEqual({ x: 100, y: 140, dx: -1, dy: 0 });
    expect(knotOn(box, { x: 220, y: 900 })).toEqual({ x: 200, y: 180, dx: 0, dy: 1 });
    expect(knotOn(box, { x: 220, y: -900 })).toEqual({ x: 200, y: 100, dx: 0, dy: -1 });
  });
  it('leaves a wide word through its long side when the other end is below its edge', () => {
    expect(knotOn(box, { x: 290, y: 240 })).toMatchObject({ dx: 0, dy: 1 });
  });
  it('has an answer when both are at the same place', () => {
    expect(knotOn(box, { x: 200, y: 140 })).toEqual({ x: 200, y: 180, dx: 0, dy: 1 });
  });
});

describe('planColumns', () => {
  it('fits every number of pairs into every stage, with room for the ropes', () => {
    for (const [width, height] of [[344, 370], [374, 560], [560, 300], [980, 640], [1500, 900]]) {
      for (let count = 2; count <= 6; count++) {
        const { columns: [a, b], between } = planColumns(width, height, [{ count, aspect: 1 }, { count, aspect: 2.4 }], 170);
        expect(a.height).toBe(b.height);
        expect(a.width + between + b.width).toBeLessThanOrEqual(width);
        expect(between).toBeGreaterThanOrEqual(Math.floor(width * 0.26) - 1);
        expect(a.height * count + a.gap * (count - 1)).toBeLessThanOrEqual(height);
        expect(a.height).toBeGreaterThanOrEqual(40);
      }
    }
  });
  it('makes room for the longer column when one side has words that belong nowhere', () => {
    const { columns: [a, b] } = planColumns(980, 640, [{ count: 3, aspect: 1 }, { count: 5, aspect: 2 }], 200);
    expect([a.rows, b.rows]).toEqual([3, 5]);
    expect(b.height * 5 + b.gap * 4).toBeLessThanOrEqual(640);
  });
});

describe('ropePath', () => {
  const [from, to] = [{ x: 0, y: 0, dx: 1, dy: 0 }, { x: 200, y: 0, dx: -1, dy: 0 }];
  const numbers = (path: string) => path.match(/-?[\d.]+/g)!.map(Number);

  it('starts and ends at the knots', () => {
    const points = numbers(ropePath(from, to));
    expect(points.slice(0, 2)).toEqual([0, 0]);
    expect(points.slice(-2)).toEqual([200, 0]);
  });
  it('hangs down, and not at all when it is tight', () => {
    expect(numbers(ropePath(from, to))[3]).toBeGreaterThan(10);
    expect(numbers(ropePath(from, to, 0))[3]).toBe(0);
  });
  it('is a point when there is no way to go', () => {
    expect(new Set(numbers(ropePath(from, { ...from, dx: 0 })))).toEqual(new Set([0]));
  });
});
