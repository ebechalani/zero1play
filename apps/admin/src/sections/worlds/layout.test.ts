import { describe, expect, it } from 'vitest';
import { freePlace, layoutOf, onPicture, onScreen, pagesOn, SCREENS, shownAt, troubleWith, whatIsAt } from './layout.ts';

const PICTURE = { width: 1600, height: 900 };
const { computer, tablet, phone } = SCREENS;

describe('the screen of a world', () => {
  it('has the measures of the app itself', () => {
    // Taken from the running app.
    expect(layoutOf(computer, 6, 0, false)).toMatchObject({ head: 90, path: { left: expect.closeTo(95.6, 1), top: 90, width: 1175, height: 547 } });
    expect(layoutOf(computer, 6, 0, false).friend).toEqual({ left: 40, top: expect.closeTo(552.6, 1), width: expect.closeTo(165.9, 1), height: expect.closeTo(207.4, 1) });
    expect(layoutOf(phone, 6, 0, false)).toMatchObject({ head: 148, path: { left: expect.closeTo(27.3, 1), top: 148, width: 335, height: 553 } });
  });
  it('spreads many games over several pages', () => {
    expect(pagesOn(computer, 7)).toBe(1);
    expect(pagesOn(computer, 8)).toBe(2);
    expect(pagesOn(phone, 6)).toBe(2);
    expect(layoutOf(phone, 7, 2, false)).toMatchObject({ page: 2, pages: 3, points: [expect.anything()], back: expect.anything(), on: null });
    expect(pagesOn(tablet, 0)).toBe(1);
  });
  it('puts the companion on the other side in Arabic', () => {
    const { friend } = layoutOf(computer, 6, 0, true);
    expect(friend.left + friend.width).toBeCloseTo(1326);
  });
});

describe('a spot of the background', () => {
  it('is found again from its place on the screen', () => {
    for (const screen of [computer, tablet, phone]) {
      const layout = layoutOf(screen, 6, 0, false);
      const spot = { x: 0.48, y: 0.61 };
      expect(onPicture(layout, PICTURE, onScreen(layout, PICTURE, spot))).toEqual(spot);
    }
  });
  it('never leaves the part of the picture that can be seen', () => {
    const layout = layoutOf(phone, 6, 0, false);
    const { x } = onPicture(layout, PICTURE, { x: -500, y: 400 });
    expect(onScreen(layout, PICTURE, { x, y: 0.5 }).x).toBeCloseTo(0, 0);
  });
});

describe('what is in the way', () => {
  const layout = layoutOf(computer, 6, 0, false);
  const at = (x: number, y: number) => onPicture(layout, PICTURE, { x, y });
  it('tells a game, the companion, the words and another discovery from each other', () => {
    expect(whatIsAt(layout, PICTURE, at(layout.points[2].x, layout.points[2].y), [])).toBe('game');
    expect(whatIsAt(layout, PICTURE, at(700, 750), [])).toBe('words');
    expect(whatIsAt(layout, PICTURE, at(20, 300), [])).toBe('cut');
    expect(whatIsAt(layoutOf(computer, 0, 0, false), PICTURE, at(150, 600), [])).toBe('companion');
    expect(whatIsAt(layoutOf(computer, 0, 0, false), PICTURE, at(700, 300), [at(720, 320)])).toBe('near');
  });
  it('tells the arrow to more games, and the dots below them', () => {
    const phonePage = layoutOf(phone, 7, 0, false);
    const spot = ({ x, y }: { x: number; y: number }) => onPicture(phonePage, PICTURE, { x, y });
    expect(whatIsAt(phonePage, PICTURE, spot({ x: 70, y: phonePage.path.top + phonePage.on!.y }), [])).toBe('button');
    expect(whatIsAt(phonePage, PICTURE, spot({ x: 195, y: 655 }), [])).toBe('button');
  });
  it('agrees with where the app shows it', () => {
    for (let x = 0; x <= 1; x += 0.05) {
      for (let y = 0; y <= 1; y += 0.05) {
        const spot = { x, y };
        const wanted = onScreen(layout, PICTURE, spot);
        const [shown] = shownAt(layout, PICTURE, [spot]);
        const step = Math.hypot(shown.x - wanted.x, shown.y - wanted.y);
        if (whatIsAt(layout, PICTURE, spot, []) === null) expect(step).toBeLessThan(45);
        else expect(step).toBeGreaterThan(10);
      }
    }
  });
});

describe('a free place', () => {
  it('is free on computers and tablets, however many games there are', () => {
    const others = [{ x: 0.5, y: 0.2 }];
    for (let games = 0; games < 10; games++) {
      const spot = freePlace({ x: 0.52, y: 0.2 }, others, games, PICTURE);
      expect(troubleWith([...others, spot], 1, games, PICTURE, ['computer', 'tablet'])).toEqual({});
    }
  });
  it('is close by when there is room', () => {
    const from = { x: 0.52, y: 0.2 };
    const spot = freePlace(from, [{ x: 0.5, y: 0.2 }], 2, PICTURE);
    expect(Math.hypot(spot.x - from.x, spot.y - from.y)).toBeLessThan(0.15);
  });
  it('is the same as in the app, to the pixel', () => {
    // Number Kingdom on a phone, taken from the running app.
    const finds = [{ x: 0.08, y: 0.48 }, { x: 0.71, y: 0.78 }, { x: 0.88, y: 0.45 }, { x: 0.3, y: 0.86 }];
    const shown = shownAt(layoutOf(phone, 7, 0, false), PICTURE, finds).map(({ x, y }) => [Math.round(x), Math.round(y)]);
    expect(shown).toEqual([[67, 485], [322, 466], [322, 380], [124, 604]]);
  });
  it('is a different one for each of twelve discoveries in a world full of games', () => {
    const spots: { x: number; y: number }[] = [];
    for (let i = 0; i < 12; i++) spots.push(freePlace({ x: 0.5, y: 0.5 }, spots, 9, PICTURE));
    expect(new Set(spots.map(({ x, y }) => `${x} ${y}`)).size).toBe(12);
  });
});
