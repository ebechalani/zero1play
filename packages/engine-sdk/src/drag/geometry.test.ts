import { describe, expect, it } from 'vitest';
import { boxAround, centreOf, findTarget, neighbour, restingPoint, type Box, type Spot } from './geometry.ts';

const box = (x: number, y: number, width = 100, height = width): Box => ({ x, y, width, height });
const piece = (x: number, y: number, size = 100) => boxAround({ x, y }, { width: size, height: size });

describe('findTarget', () => {
  const targets: Spot[] = [{ id: 'left', box: box(0, 0) }, { id: 'right', box: box(120, 0) }];
  const find = (x: number, y: number, current: string | null = null) => findTarget(piece(x, y), { x, y }, targets, current);

  it('finds the target below the piece', () => {
    expect(find(50, 50)).toBe('left');
    expect(find(170, 60)).toBe('right');
  });
  it('is generous at the edges, but not everywhere', () => {
    expect(find(50, 130)).toBe('left');
    expect(find(50, 200)).toBeNull();
    expect(find(260, 50)).toBeNull();
  });
  it('believes the piece when the finger holds it at its edge', () => {
    // The piece covers the left target. The finger is already between the two.
    expect(findTarget(piece(62, 50), { x: 112, y: 50 }, targets)).toBe('left');
  });
  it('believes the finger when the piece is too big to tell', () => {
    expect(findTarget(piece(110, 50, 400), { x: 170, y: 50 }, targets)).toBe('right');
  });
  it('does not flicker between two targets', () => {
    expect(find(109, 50, 'left')).toBe('left');
    expect(find(111, 50, 'left')).toBe('left');
    expect(find(111, 50, 'right')).toBe('right');
    expect(find(135, 50, 'left')).toBe('right');
  });
});

describe('findTarget with a place inside a place', () => {
  /** A long program with a loop in it, and the body of the loop. */
  const program = { id: 'program', box: box(0, 0, 800, 160) };
  const loop = { id: 'loop', box: box(200, 20, 300, 120) };
  const inner = { id: 'inner', box: box(300, 40, 100, 80) };

  it('prefers the innermost one that is pointed at, in every order', () => {
    for (const targets of [[program, loop, inner], [inner, loop, program], [loop, program, inner]]) {
      expect(findTarget(piece(350, 80), { x: 350, y: 80 }, targets)).toBe('inner');
      expect(findTarget(piece(350, 80), { x: 350, y: 80 }, targets, 'program')).toBe('inner');
      expect(findTarget(piece(240, 80, 60), { x: 240, y: 80 }, targets, 'program')).toBe('loop');
    }
  });
  it('gives the outer one what is only close to the inner one', () => {
    expect(findTarget(piece(175, 80), { x: 175, y: 80 }, [program, loop])).toBe('program');
  });
});

describe('restingPoint', () => {
  it('is the middle of a small target', () => {
    expect(restingPoint(piece(20, 20), box(0, 0, 120))).toEqual({ x: 60, y: 60 });
  });
  it('keeps the piece where it is inside a big one, and moves it in at the edge', () => {
    expect(restingPoint(piece(150, 200), box(0, 0, 400))).toEqual({ x: 150, y: 200 });
    expect(restingPoint(piece(10, 390), box(0, 0, 400))).toEqual({ x: 50, y: 350 });
  });
});

describe('neighbour', () => {
  /** Three in a row, two below them. */
  const spots: Spot[] = [['a', 0, 0], ['b', 120, 0], ['c', 240, 0], ['d', 60, 120], ['e', 180, 120]].map(([id, x, y]) => ({ id: id as string, box: box(x as number, y as number) }));
  const from = (id: string, key: Parameters<typeof neighbour>[2]) => neighbour(spots.find((spot) => spot.id === id)!.box, spots.filter((spot) => spot.id !== id), key);

  it('goes where the arrow points on the screen', () => {
    expect(from('a', 'ArrowRight')).toBe('b');
    expect(from('c', 'ArrowLeft')).toBe('b');
    expect(from('a', 'ArrowDown')).toBe('d');
    expect(from('e', 'ArrowUp')).toBe('b');
  });
  it('stops at the end', () => {
    expect(from('a', 'ArrowLeft')).toBeNull();
    expect(from('c', 'ArrowRight')).toBeNull();
    expect(from('b', 'ArrowUp')).toBeNull();
  });
  it('ignores small differences in height', () => {
    expect(neighbour(box(0, 0), [{ id: 'next', box: box(120, 6) }], 'ArrowDown')).toBeNull();
  });
});

it('centres boxes', () => {
  expect(centreOf(boxAround({ x: 5, y: 7 }, { width: 4, height: 2 }))).toEqual({ x: 5, y: 7 });
});
