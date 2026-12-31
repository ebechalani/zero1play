import { describe, expect, it } from 'vitest';
import { curveThrough, freeSpots, layPage, partsOf, spotIn, type Obstacle, type Point } from './trail.ts';

const SCREENS = [
  { name: 'laptop', width: 1175, height: 547, before: 96, after: 96 },
  { name: 'tablet', width: 880, height: 547, before: 72, after: 72 },
  { name: 'tablet upright', width: 660, height: 774, before: 54, after: 54 },
  { name: 'phone', width: 336, height: 550, before: 27, after: 27 },
  { name: 'small phone', width: 275, height: 356, before: 22, after: 22 },
  { name: 'phone on its side', width: 508, height: 290, before: 112, after: 47 },
  { name: 'whiteboard', width: 1696, height: 830, before: 112, after: 112 },
];

/** Distance between the edge of a round button or stop and a point. */
const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

describe('layPage', () => {
  for (const { name, ...room } of SCREENS) {
    const { width, height, before, after } = room;
    const parts = (count: number, rtl = false) => Array.from({ length: partsOf(count, room).pages }, (_, page) => layPage(count, page, { ...room, rtl }));

    it(`keeps every stop inside and apart from the others on a ${name}`, () => {
      for (const count of [3, 7, 12, 64]) {
        for (const { points, size, dots } of parts(count)) {
          expect(size).toBeGreaterThanOrEqual(72);
          for (const { x, y } of points) {
            expect(x).toBeGreaterThanOrEqual(size * 0.4);
            expect(x).toBeLessThanOrEqual(width - size * 0.4);
            expect(y).toBeGreaterThanOrEqual(size * 0.45);
            // Two lines of words fit below it, above the dots.
            expect(y + size / 2 + 44).toBeLessThanOrEqual(height - (dots !== null ? 40 : 0));
          }
          points.slice(1).forEach((point, i) => expect(away(point, points[i])).toBeGreaterThan(size * 0.95));
        }
      }
    });

    it(`has a place for the arrows on a ${name} where they cover no game`, () => {
      for (const count of [8, 9, 10, 12, 17, 64]) {
        for (const rtl of [false, true]) {
          const all = parts(count, rtl);
          expect(all.map(({ back }) => back !== null)).toEqual(all.map((_, i) => i > 0));
          expect(all.map(({ on }) => on !== null)).toEqual(all.map((_, i) => i < all.length - 1));
          for (const { points, size, back, on } of all) {
            for (const arrow of [back, on]) {
              if (!arrow) continue;
              expect(arrow.x - 36).toBeGreaterThanOrEqual(7 - (rtl ? after : before));
              expect(arrow.x + 36).toBeLessThanOrEqual(width + (rtl ? before : after) - 7);
              expect(arrow.y - 36).toBeGreaterThanOrEqual(0);
              expect(arrow.y + 36).toBeLessThanOrEqual(height);
              for (const point of points) expect(away(arrow, point)).toBeGreaterThanOrEqual(36 + size * 0.465);
            }
          }
        }
      }
    });
  }

  it('has a dot for every part only where all of them fit side by side', () => {
    for (const { name, ...room } of SCREENS) {
      for (const count of [9, 17, 30, 64, 120]) {
        const { pages, dots, buttons } = layPage(count, 0, room);
        expect(dots !== null && pages * 64 > room.width, `${count} games on a ${name}`).toBe(false);
        // Nothing keeps a place free for dots that are not there.
        expect(buttons.length, `${count} games on a ${name}`).toBe(dots !== null ? 2 : 1);
      }
    }
    expect(layPage(64, 0, { width: 1175, height: 547, before: 96, after: 96 }).dots).toBe(1175 / 2);
    expect(layPage(64, 0, { width: 336, height: 550, before: 27, after: 27 }).dots).toBe(null);
  });

  it('hides no dot behind the companion', () => {
    // How far it reaches into the path of a laptop, of a tablet, and of a tablet that stands upright.
    const reaches = { laptop: 110, tablet: 125, 'tablet upright': 187 };
    for (const [name, friend] of Object.entries(reaches)) {
      const { name: _, ...room } = SCREENS.find((screen) => screen.name === name)!;
      for (let count = 1; count < 90; count++) {
        for (const rtl of [false, true]) {
          const { pages, dots } = layPage(count, 0, { ...room, rtl, friend });
          if (dots === null) continue;
          const fromStart = rtl ? room.width - dots : dots;
          expect(fromStart - pages * 32, `${count} games on a ${name}`).toBeGreaterThanOrEqual(friend);
          expect(fromStart + pages * 32, `${count} games on a ${name}`).toBeLessThanOrEqual(room.width);
        }
      }
    }
    // The 55 games of Number Kingdom on a tablet: eleven dots, a little beside the middle.
    expect(layPage(55, 0, { width: 880, height: 547, before: 72, after: 72, friend: 125 }).dots).toBe(125 + 11 * 32);
  });

  it('shows every game once', () => {
    for (const { name: _, ...room } of SCREENS) {
      for (const count of [...Array(20).keys(), 64]) {
        const { pages } = partsOf(count, room);
        const shown = Array.from({ length: pages }, (_, page) => layPage(count, page, room)).flatMap(({ first, points }) => points.map((_, i) => first + i));
        expect(shown).toEqual(Array.from({ length: count }, (_, i) => i));
      }
    }
  });

  it('walks the other way in Arabic', () => {
    const room = { width: 1000, height: 500, before: 80, after: 80 };
    const ltr = layPage(9, 0, room);
    const rtl = layPage(9, 0, { ...room, rtl: true });
    expect(rtl.points.map(({ x }) => 1000 - x)).toEqual(ltr.points.map(({ x }) => x));
    expect(rtl.points[0].x).toBeGreaterThan(rtl.points[4].x);
    expect(1000 - rtl.on!.x).toBeCloseTo(ltr.on!.x);
  });

  it('gives larger letters and buttons more room', () => {
    const room = { width: 880, height: 547, before: 72, after: 72 };
    expect(partsOf(5, room).pages).toBe(1);
    expect(partsOf(5, { ...room, scale: 1.5 }).pages).toBe(2);
    const { on } = layPage(5, 0, { ...room, scale: 1.5 });
    expect(on!.x + 54).toBeLessThanOrEqual(880 + 72 - 7);
  });

  it('shows one stop at a time when the letters are large and the phone is small', () => {
    const room = { width: 310, height: 216, before: 25, after: 25, scale: 1.5 };
    const { pages, points, size, back, on } = layPage(7, 3, room);
    expect([pages, points.length]).toEqual([7, 1]);
    for (const arrow of [back!, on!]) expect(away(arrow, points[0])).toBeGreaterThan(54 + size * 0.465);
  });

  it('copes with one stop, with none and with a part that is gone', () => {
    const room = { width: 1000, height: 500, before: 80, after: 80 };
    expect(layPage(1, 0, room).points).toHaveLength(1);
    expect(layPage(0, 0, room)).toMatchObject({ points: [], line: '', back: null, on: null, pages: 1 });
    expect(layPage(9, 7, room)).toMatchObject({ page: 1, pages: 2 });
  });
});

describe('curveThrough', () => {
  it('touches every point', () => {
    const path = curveThrough([{ x: 0, y: 0 }, { x: 10, y: 20 }, { x: 30, y: 5 }]);
    expect(path.startsWith('M0 0C')).toBe(true);
    expect(path).toContain('10 20');
    expect(path.endsWith('30 5')).toBe(true);
    expect(curveThrough([])).toBe('');
  });
});

describe('freeSpots', () => {
  it('leaves a spot alone when nothing is in the way', () => {
    expect(freeSpots([{ x: 300, y: 200 }], [{ x: 600, y: 200 }], 100, 800, 400, 30)).toEqual([{ x: 300, y: 200 }]);
  });
  it('does not hide anything behind the companion', () => {
    const companion = { left: 0, top: 280, right: 160, bottom: 460 };
    const [spot] = freeSpots([{ x: 90, y: 350 }], [], 100, 800, 400, 30, [companion]);
    expect(spot.x >= 190 || spot.y <= 250).toBe(true);
    expect(freeSpots([{ x: 300, y: 200 }], [], 100, 800, 400, 30, [companion])).toEqual([{ x: 300, y: 200 }]);
  });
  it('leaves the middle of a discovery free for a finger, also beside the large name of a stop', () => {
    const room = { width: 880, height: 500, before: 72, after: 72, scale: 1.5 };
    const { points, size, label, buttons, names } = layPage(3, 0, room);
    // Exactly behind the name of the second stop.
    const [spot] = freeSpots([{ x: points[1].x, y: points[1].y + size / 2 + 40 }], points, size * 0.62 + 44, 880, 500, 40, [...buttons, ...names]);
    for (const { x, y } of points) {
      const isBeside = Math.abs(spot.x - x) >= label / 2 + 11 || spot.y <= y + size / 2 - 11 || spot.y >= y + size / 2 + 72 + 11;
      expect(isBeside).toBe(true);
    }
  });
  it('moves away from stops, from the edge and from each other', () => {
    const taken = [{ x: 200, y: 200 }];
    const spots = freeSpots([{ x: 210, y: 205 }, { x: 205, y: 200 }, { x: -50, y: 900 }], taken, 100, 800, 400, 30);
    for (const spot of spots) {
      expect(Math.hypot(spot.x - 200, spot.y - 200)).toBeGreaterThanOrEqual(99);
      expect(spot.x).toBeGreaterThanOrEqual(30);
      expect(spot.y).toBeLessThanOrEqual(370);
    }
    expect(Math.hypot(spots[0].x - spots[1].x, spots[0].y - spots[1].y)).toBeGreaterThanOrEqual(59);
  });
  it('lets them come closer on the smallest phones, before one is lost behind a game', () => {
    const room = { width: 280, height: 330, before: 20, after: 20 };
    const { points, size, buttons, names } = layPage(7, 0, room);
    const wanted = [0.2, 0.4, 0.6, 0.8].map((y) => ({ x: 140, y: y * 330 }));
    const spots = freeSpots(wanted, points, size * 0.62 + 44, 280, 330, 40, [...buttons, ...names]);
    const isInside = ({ x, y }: Point) => ({ left, top, right, bottom }: Obstacle) => x > left && x < right && y > top && y < bottom;
    for (const [i, spot] of spots.entries()) {
      for (const point of points) expect(away(spot, point)).toBeGreaterThan(size / 2 + 8);
      expect([...buttons, ...names].some(isInside(spot))).toBe(false);
      for (const other of spots.slice(0, i)) expect(away(spot, other)).toBeGreaterThan(44);
    }
  });
  it('gives an answer even when there is no room', () => {
    expect(freeSpots([{ x: 50, y: 50 }], [{ x: 50, y: 50 }], 500, 100, 100, 20)).toEqual([{ x: 50, y: 50 }]);
  });
});

describe('spotIn', () => {
  it('follows a picture that is cropped at the sides', () => {
    const picture = { width: 1600, height: 900 };
    expect(spotIn({ width: 1600, height: 900 }, picture, { x: 0.25, y: 0.5 })).toEqual({ x: 400, y: 450 });
    expect(spotIn({ width: 900, height: 900 }, picture, { x: 0.5, y: 1 })).toEqual({ x: 450, y: 900 });
    expect(spotIn({ width: 900, height: 900 }, picture, { x: 0, y: 0 }).x).toBe(-350);
  });
});
