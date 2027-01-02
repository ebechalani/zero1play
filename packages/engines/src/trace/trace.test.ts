// The strokes of all signs, and how a finger is judged that follows them or writes them freely.
import { createRng } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { solutionOf } from './solution.ts';
import { canGrab, follow, grab, hasArrived, hasLost } from './follow.ts';
import { isWritten, type Ink } from './judge.ts';
import { lineOf, rivalsOf, signOf, type Sign, type SignName } from './sign.ts';
import { ACCENTS, ARABIC, DIGITS, FORMS, formsOf, LETTERS, LINES, SHAPES } from './signs.ts';
import { boxOf, distance, evenly, isDot, pointAt, softened, type Point, type Track } from './track.ts';
import { toleranceOf } from './size.ts';

/** These tests play whole games or compare everything with everything. A busy computer may need long for that. */
const LONG = { timeout: 90_000 };

const named = (alphabet: SignName['alphabet'], signs: readonly string[]): SignName[] => signs.map((sign) => ({ alphabet, sign }));
const ALPHABETS: Record<string, SignName[]> = {
  small: named('small', [...LETTERS, ...ACCENTS]),
  capitals: named('capitals', LETTERS.map((letter) => letter.toUpperCase())),
  arabic: named('arabic', ARABIC),
  ...Object.fromEntries(FORMS.map((form) => [form, ARABIC.filter((sign) => formsOf(sign).includes(form)).map((sign): SignName => ({ alphabet: 'arabic', sign, form }))])),
  digits: named('digits', DIGITS),
  'arabic digits': named('arabic-digits', DIGITS),
  shapes: named('shapes', SHAPES),
};
const nameOf = ({ sign, form }: SignName) => (form ? `${sign} ${form}` : sign);
const SIGNS = Object.values(ALPHABETS).flat().map((name) => [`${name.alphabet} ${nameOf(name)}`, signOf(name), rivalsOf(name)] as const);
const WAYS = LINES.flatMap((line) => [{ width: 160, height: 100 }, { width: 100, height: 115 }].flatMap((room) => [false, true].map((rtl) => [`${line} ${room.width}${rtl ? ' from the right' : ''}`, lineOf(line, room, rtl)] as const)));

/** Leads a finger over these places, as a touch screen reports it: every few units. */
function lead(track: Track, tolerance: number, places: readonly Point[]): number {
  if (!canGrab(track, 0, places[0], tolerance)) return 0;
  let hold = grab(0);
  for (let i = 1; i < places.length && !hasLost(hold, tolerance); i++) hold = follow(track, hold, places[i - 1], places[i], tolerance);
  return hold.at;
}
const every = (points: readonly Point[], nth: number) => points.filter((_, i) => i % nth === 0 || i === points.length - 1);
/** A hand that trembles, but never by more than this. */
const shaky = (points: readonly Point[], by: number, seed = 1) => {
  const rng = createRng(seed);
  return points.map(({ x, y }) => ({ x: x + (rng.next() * 2 - 1) * by, y: y + (rng.next() * 2 - 1) * by }));
};
const strokes = (sign: Sign) => sign.tracks.filter((track) => !isDot(track));
const LEVELS = [1, 2] as const;

describe('the strokes', () => {
  it('exist for every sign, in points at equal distances', () => {
    for (const [name, sign] of [...SIGNS, ...WAYS]) {
      expect(sign.tracks.length, name).toBeGreaterThan(0);
      for (const { points, step } of strokes(sign)) {
        expect(points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)), name).toBe(true);
        points.slice(1).forEach((point, i) => expect(distance(points[i], point), name).toBeLessThanOrEqual(step + 0.001));
      }
    }
  });
  it('stay between the lines of the book', () => {
    for (const [name, { box }] of SIGNS) {
      expect(box.top, name).toBeGreaterThanOrEqual(-8);
      expect(box.top + box.height, name).toBeLessThanOrEqual(168);
      expect(Math.max(box.width, box.height), name).toBeLessThanOrEqual(185);
    }
  });
  it('have the dots of the Arabic letters', () => {
    const DOTS = { ba: 1, ta: 2, tha: 3, jim: 1, kha: 1, dhal: 1, zay: 1, shin: 3, dad: 1, zah: 1, ghayn: 1, fa: 1, qaf: 2, nun: 1, ya: 2 } as Record<string, number>;
    for (const letter of ARABIC) {
      for (const form of [undefined, ...formsOf(letter)]) {
        const { tracks } = signOf({ alphabet: 'arabic', sign: letter, form });
        expect(tracks.filter(isDot).length, `${letter} ${form}`).toBe(DOTS[letter] ?? 0);
        expect(isDot(tracks[0]), letter).toBe(false);
      }
    }
  });
  it('of a form differ from the letter alone', () => {
    for (const letter of ARABIC) for (const form of formsOf(letter)) expect(signOf({ alphabet: 'arabic', sign: letter, form })).not.toEqual(signOf({ alphabet: 'arabic', sign: letter }));
  });
});

describe('the line of a quick finger', () => {
  it('becomes rounder, and keeps its ends and its place', () => {
    const corner = [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 40 }];
    const soft = softened(corner);
    expect([soft[0], soft.at(-1)]).toEqual([corner[0], corner[2]]);
    expect(soft.length).toBeGreaterThan(corner.length);
    for (const point of soft) expect(Math.min(...evenly(corner).points.map((other) => distance(point, other)))).toBeLessThan(4);
    expect(softened(corner.slice(0, 1))).toEqual(corner.slice(0, 1));
  });
});

describe.each(LEVELS)('following a stroke at level %i', (level) => {
  const all = [...SIGNS, ...WAYS].flatMap(([name, sign]) => strokes(sign).map((track, i) => [`${name}, stroke ${i + 1}`, track, toleranceOf(sign, level)] as const));

  it('a perfect line arrives, slowly or in a hurry', () => {
    for (const [name, track, tolerance] of all) {
      for (const nth of [1, 5]) expect(hasArrived(track, lead(track, tolerance, every(track.points, nth)), tolerance), `${name}, every ${nth}`).toBe(true);
    }
  });
  it('a trembling hand arrives as well', () => {
    for (const [name, track, tolerance] of all) expect(hasArrived(track, lead(track, tolerance, [track.points[0], ...shaky(every(track.points, 3), tolerance * 0.4), track.points.at(-1)!]), tolerance), name).toBe(true);
  });
  it('the way back does not, except where a stroke comes back to its own beginning', () => {
    for (const [name, track, tolerance] of all) {
      if (distance(track.points[0], track.points.at(-1)!) < tolerance * 2.5) continue;
      expect(hasArrived(track, lead(track, tolerance, [...track.points].reverse()), tolerance), name).toBe(false);
    }
  });
  it('tapping along it moves nothing', () => {
    for (const [name, track, tolerance] of all) {
      let at = 0;
      for (const point of every(track.points, 6)) at = follow(track, grab(at), point, point, tolerance).at;
      expect(at, name).toBe(0);
    }
  });
  it('a quick scribble over the whole sign does not finish it', () => {
    let finished = 0;
    for (const [, sign] of SIGNS) {
      const tolerance = toleranceOf(sign, level);
      const { left, top } = sign.box;
      const [width, height] = [Math.max(60, sign.box.width), Math.max(60, sign.box.height)];
      const zigzag = Array.from({ length: 13 }, (_, i) => ({ x: left + (i % 2) * width, y: top + (height * i) / 12 }));
      const places = zigzag.slice(1).flatMap((to, i) => Array.from({ length: 12 }, (_, k) => ({ x: zigzag[i].x + ((to.x - zigzag[i].x) * k) / 12, y: zigzag[i].y + ((to.y - zigzag[i].y) * k) / 12 })));
      if (strokes(sign).every((track) => hasArrived(track, lead(track, tolerance, [track.points[0], ...places]), tolerance))) finished++;
    }
    expect(finished / SIGNS.length).toBeLessThan(0.1);
  });
  it('says when the finger is beside the way, and lets it go on where it was', () => {
    const track = signOf({ alphabet: 'small', sign: 'l' }).tracks[0];
    const tolerance = 14;
    const [start, middle] = [track.points[0], pointAt(track, 30)];
    const hold = follow(track, grab(0), start, middle, tolerance);
    const away = { x: middle.x + 60, y: middle.y };
    const lost = follow(track, hold, middle, away, tolerance);
    expect(lost.footing).toBe('off');
    expect(lost.at).toBeGreaterThanOrEqual(hold.at);
    expect(follow(track, lost, away, middle, tolerance).footing).toBe('on');
    expect(follow(track, lost, middle, start, tolerance)).toMatchObject({ at: lost.at, footing: 'on' });
  });
});

describe('writing freely', () => {
  const perfect = (sign: Sign): Ink => sign.tracks.map(({ points }) => points);
  /** As a child writes: bigger, elsewhere, a little crooked, trembling, with bends where none should be. */
  const childish = (sign: Sign, seed: number): Ink => {
    const lean = (createRng(seed).next() - 0.5) * 0.16;
    const bend = Math.max(sign.box.width, sign.box.height) * 0.035;
    return perfect(sign).map((line, i) =>
      shaky(line, 2, seed + i).map(({ x, y }) => ({ x: 300 + (x + lean * y + bend * Math.sin(y / 20 + seed)) * 1.6, y: 40 + (y + lean * 0.5 * x + bend * Math.sin(x / 20 + seed)) * 1.45 })),
    );
  };

  it('accepts every sign that is written well, in any size', LONG, () => {
    for (const [name, sign, rivals] of SIGNS) {
      expect(isWritten(perfect(sign), sign.tracks, rivals), name).toBe(true);
      for (const seed of [1, 2, 3]) expect(isWritten(childish(sign, seed), sign.tracks, rivals), `${name}, child ${seed}`).toBe(true);
    }
  });
  it('accepts strokes in another order, backwards, or in one go', () => {
    for (const [name, sign] of SIGNS) expect(isWritten(perfect(sign).map((line) => [...line].reverse()).reverse(), sign.tracks), name).toBe(true);
  });
  it('accepts no scribble, no taps, no paper that is painted all over, and nothing at all', () => {
    for (const [name, sign] of SIGNS) {
      const { left, top, width, height } = boxOf(sign.tracks.flatMap(({ points }) => points));
      const rng = createRng(name.length);
      const scribble = Array.from({ length: 40 }, () => ({ x: left - 5 + rng.next() * (width + 10), y: top - 5 + rng.next() * (height + 10) }));
      const painted = Array.from({ length: 30 }, (_, i) => ({ x: left + (i % 2) * Math.max(60, width), y: top + (i * Math.max(60, height)) / 29 }));
      expect(isWritten([scribble], sign.tracks), name).toBe(false);
      expect(isWritten([painted], sign.tracks), name).toBe(false);
      expect(isWritten([], sign.tracks), name).toBe(false);
      if (strokes(sign).length > 0) expect(isWritten(sign.tracks.map(({ points }) => [points[0]]), sign.tracks), name).toBe(false);
    }
  });
  it('does not take a sign for another one', LONG, () => {
    // Both are a loop on the line, and one has a tooth behind it.
    const ALIKE = ['initial: sad initial for mim initial', 'initial: mim initial for sad initial'];
    const mixed: string[] = [];
    for (const [alphabet, names] of Object.entries(ALPHABETS)) {
      for (const one of names) for (const other of names) {
        const pair = `${alphabet}: ${nameOf(one)} for ${nameOf(other)}`;
        if (one !== other && !ALIKE.includes(pair) && isWritten(perfect(signOf(one)), signOf(other).tracks, rivalsOf(other))) mixed.push(pair);
      }
    }
    expect(mixed).toEqual([]);
  });
});

describe('the shown solution', () => {
  const star = signOf({ alphabet: 'shapes', sign: 'house' }).tracks;
  it('is over before the player goes on, also when everything is slow', () => {
    for (const isCalm of [false, true]) expect(solutionOf(star, 0, 0, 10, isCalm)(6000)).toEqual({ stroke: star.length, at: 0 });
  });
  it('leaves time to say the name, also at half speed', () => {
    for (const [name, { tracks }] of SIGNS) for (const isCalm of [false, true]) expect(solutionOf(tracks, 0, 0, 60, isCalm)(5000), name).toEqual({ stroke: tracks.length, at: 0 });
  });
  it('goes on from where the child is, and never back', () => {
    for (const isCalm of [false, true]) {
      const show = solutionOf(star, 1, 7, 120, isCalm);
      expect(show(0)).toEqual({ stroke: 1, at: 7 });
      const seen = Array.from({ length: 70 }, (_, i) => show(i * 100)).map(({ stroke, at }) => stroke * 1000 + at);
      expect(seen).toEqual(seen.toSorted((a, b) => a - b));
      expect(new Set(seen).size).toBeGreaterThan(4);
    }
  });
});
