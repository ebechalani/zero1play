import { createRng, EMPTY_CATALOG, LANGS, slotsIn, type Difficulty } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { ALBUM, PICTURE_IDS } from './album.ts';
import { fieldsOf } from './fields.ts';
import { floodFill } from './fill.ts';
import { halvesFor } from './halves.ts';
import { planTable, type Room } from './layout.ts';
import { createSmoother, distance, type Point } from './line.ts';
import { MODES, paint as logic, PARTS, type PaintRound } from './logic.ts';
import { colorsFor } from './palette.ts';
import { PICTURES } from './pictures/index.ts';
import { keepWithin, pixelsFor } from './sheet.ts';
import { turned, turnsFor } from './symmetry.ts';
import { nextField, type Anchor } from './walk.ts';
import { holesFor, penAt, petalsOf, RING, shiftFor, wheelAt, wheelsFor, wholeWay, type Curve } from './wheels.ts';

const LEVELS: Difficulty[] = [1, 2, 3];
const roundsOf = (config: object, difficulty: Difficulty, { seed = 1, rounds = null }: { seed?: number; rounds?: number | null } = {}): PaintRound[] =>
  logic.plan(logic.schema.parse(config), {
    lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
    rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
  });

describe('the rounds', () => {
  it('are one of each kind, and more if a teacher asks', () => {
    for (const mode of MODES) {
      for (const difficulty of LEVELS) {
        expect(roundsOf({ mode }, difficulty)).toHaveLength(1);
        expect(roundsOf({ mode }, difficulty, { rounds: 4 })).toHaveLength(4);
        expect(roundsOf({ mode }, difficulty, { seed: 5 })).toEqual(roundsOf({ mode }, difficulty, { seed: 5 }));
      }
    }
  });
  it('have something to draw with, even without a single tool in the settings', () => {
    const [round] = roundsOf({ levels: { 1: { tools: ['eraser'] } } }, 1);
    expect(round).toMatchObject({ tools: ['paint', 'eraser'] });
  });
  it('offer teachers places for pictures only where they are used, and say when a scene would be missing', () => {
    const placesOf = (mode: string) => slotsIn(logic, logic.schema.parse({ mode })).map(({ id }) => id);
    expect(MODES.map(placesOf)).toEqual([['stamps', 'scenes'], [], ['stamps'], []]);
    const config = (mode: string, sceneIds: string[] = []) => logic.schema.parse({ mode, paper: 'scene', sceneIds });
    expect(MODES.map((mode) => logic.validate!(config(mode), { catalog: EMPTY_CATALOG, resource: () => undefined } as never).length)).toEqual([1, 0, 1, 1]);
    expect(logic.validate!(config('free', ['bg-farm']), { catalog: EMPTY_CATALOG, resource: () => undefined } as never)).toEqual([]);
  });
  it('get harder: more colours, more tools, more mirrors', () => {
    expect(LEVELS.map((level) => roundsOf({ mode: 'mirror' }, level)[0])).toMatchObject(PARTS.map((parts) => ({ parts })));
    const free = LEVELS.map((level) => roundsOf({}, level)[0]);
    expect(free.map(({ colors }) => colors.length)).toEqual([6, 10, 12]);
    expect(free).toMatchObject([{ parts: 1 }, { parts: 1 }, { parts: 1 }]);
  });
  it('bring pictures of their level, each once before any comes twice', () => {
    for (const level of LEVELS) {
      const own = PICTURE_IDS.filter((id) => ALBUM[id].level === level);
      const rounds = roundsOf({ mode: 'color-in' }, level, { rounds: own.length }).map((round) => (round.mode === 'color-in' ? round.picture : ''));
      expect(rounds.toSorted()).toEqual(own.toSorted());
    }
    expect(roundsOf({ mode: 'color-in', pictures: ['cedar'] }, 1)).toMatchObject([{ picture: 'cedar', pictures: ['cedar'] }]);
  });
  it('are only printed when paper makes sense', () => {
    expect(MODES.filter((mode) => logic.printable!(logic.schema.parse({ mode })))).toEqual(['color-in', 'mirror']);
  });
  it('start with bright colours', () => {
    expect(colorsFor(6)).not.toContain('white');
    expect(new Set(colorsFor(12)).size).toBe(12);
  });
});

describe('a line', () => {
  it('has no gaps, however fast the finger is', () => {
    const smoother = createSmoother(3);
    const seen: Point[] = [{ x: 0, y: 0 }, { x: 180, y: 40 }, { x: 200, y: 260 }, { x: 20, y: 300 }];
    const line = [...seen.flatMap((point) => smoother.add(point)), ...smoother.end()];
    for (let i = 1; i < line.length; i++) expect(distance(line[i - 1], line[i])).toBeLessThanOrEqual(3);
    expect(distance(line[0], seen[0])).toBe(0);
    expect(distance(line.at(-1)!, seen.at(-1)!)).toBeLessThan(0.01);
  });
  it('is a dot when the finger does not move', () => {
    const smoother = createSmoother(3);
    expect(smoother.add({ x: 5, y: 5 })).toEqual([{ x: 5, y: 5 }]);
    expect(smoother.end()).toEqual([]);
  });
  it('appears in every part of the mirror once', () => {
    const middle = { x: 100, y: 100 };
    for (const parts of PARTS) {
      const places = turnsFor(parts).map((turn) => turned(turn, { x: 130, y: 110 }, middle));
      expect(new Set(places.map(({ x, y }) => `${x} ${y}`)).size).toBe(parts);
      for (const place of places) expect(distance(place, middle)).toBeCloseTo(Math.hypot(30, 10));
    }
    expect(turned(turnsFor(2)[1], { x: 130, y: 110 }, middle)).toEqual({ x: 70, y: 110 });
  });
});

describe('the sheet', () => {
  it('is filled up to a line and not beyond', () => {
    const [width, height] = [20, 10];
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) data.set([0, 0, 0, 255], (y * width + 10) * 4);
    const box = floodFill({ data, width, height } as Parameters<typeof floodFill>[0], 3, 3, [255, 0, 0]);
    expect(box).toMatchObject({ x: 0, y: 0, height });
    expect(Array.from(data.slice(0, 4))).toEqual([255, 0, 0, 255]);
    expect(Array.from(data.slice(15 * 4, 16 * 4))).toEqual([0, 0, 0, 0]);
  });
  it('keeps the memory of a school tablet free', () => {
    const { width, height } = pixelsFor(1900, 1000, 3);
    expect(width * height).toBeLessThanOrEqual(2_250_000);
    expect(width / height).toBeCloseTo(1.9, 1);
    expect(pixelsFor(300, 200, 1)).toEqual({ width: 300, height: 200 });
    const steps = Array.from({ length: 9 }, (_, id) => ({ id, bytes: 10 }));
    expect(keepWithin(steps, 35).kept.map(({ id }) => id)).toEqual([6, 7, 8]);
    expect(keepWithin([{ bytes: 99 }], 35).kept).toHaveLength(1);
  });
});

describe('the table', () => {
  const SIZES = [[340, 380], [560, 250], [374, 500], [625, 260], [700, 560], [970, 590], [1500, 900]];
  const NEEDS = [{ tray: 6, tools: 3, buttons: 4 }, { tray: 10, tools: 4, buttons: 5 }, { tray: 12, tools: 8, buttons: 5 }, { tray: 12, tools: 8, buttons: 6, aspect: 1 }, { tray: 12, tools: 4, buttons: 4, aspect: 1.2 }, { tray: 6, tools: 0, buttons: 4, aspect: 1 }];
  const apart = (a: Room, b: Room) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
  it('never takes the sheet away, however narrow the stage is for a moment', () => {
    for (const [width, height] of [[1, 1], [344, 60], [456, 130], [60, 700], [2000, 40]]) {
      for (const needs of NEEDS) expect(planTable(width, height, needs).sheet.width).toBeGreaterThan(100);
    }
  });
  it('has room for everything on every screen', () => {
    for (const [width, height] of SIZES) {
      for (const needs of NEEDS) {
        const plan = planTable(width, height, needs);
        const rooms = [plan.sheet, plan.tray, plan.buttons, ...(plan.tools ? [plan.tools] : [])];
        expect(rooms).toHaveLength(needs.tools > 0 ? 4 : 3);
        rooms.forEach((room, i) => {
          expect(room.x).toBeGreaterThanOrEqual(-1);
          expect(room.y).toBeGreaterThanOrEqual(-1);
          expect(room.x + room.width).toBeLessThanOrEqual(width + 1);
          expect(room.y + room.height).toBeLessThanOrEqual(height + 1);
          for (const other of rooms.slice(i + 1)) expect(apart(room, other)).toBe(true);
        });
        for (const shelf of [plan.tray, plan.tools, plan.buttons]) if (shelf) expect(Math.min(shelf.along, shelf.across)).toBeGreaterThanOrEqual(44);
        expect(Math.min(plan.sheet.width, plan.sheet.height)).toBeGreaterThan(150);
      }
    }
  });
});

describe('the pictures to colour in', () => {
  const FIELDS: Record<Difficulty, [number, number]> = { 1: [6, 12], 2: [14, 24], 3: [28, 40] };
  it('have as many fields as their level can take', () => {
    expect(PICTURE_IDS.length).toBeGreaterThanOrEqual(16);
    for (const id of PICTURE_IDS) {
      const [least, most] = FIELDS[ALBUM[id].level];
      const count = fieldsOf(PICTURES[id]).length;
      expect(count, id).toBeGreaterThanOrEqual(least);
      expect(count, id).toBeLessThanOrEqual(most);
    }
  });
  it('are drawn with closed fields and finite numbers', () => {
    for (const id of PICTURE_IDS) {
      for (const { kind, d } of PICTURES[id].parts) {
        expect(d, id).toMatch(/^M[-\d.\sMLCQAZaqclmz,]+$/);
        if (kind === 'field') expect(d.endsWith('Z'), id).toBe(true);
      }
    }
  });
  it('can be walked through completely with each pair of arrows', () => {
    const rng = createRng(3);
    for (let count = 6; count <= 40; count += 2) {
      const anchors = new Map(Array.from({ length: count }, (_, i): [number, Anchor] => [i, { x: rng.int(0, 400), y: rng.int(0, 400), seen: 9 }]));
      const reached = new Set([0]);
      const open = [0];
      while (open.length > 0) {
        const from = open.pop()!;
        for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
          const next = nextField(anchors, from, key);
          if (!reached.has(next)) open.push(next);
          reached.add(next);
        }
      }
      expect(reached.size).toBe(count);
    }
  });
});

describe('the wheels', () => {
  const curveOf = (wheel: number, hole = 0.8, shift = 0): Curve => ({ wheel, hole, shift, strokes: [] });
  it('come back to where they began, and not before', () => {
    for (const wheel of wheelsFor(8)) {
      const [start, end] = [penAt(curveOf(wheel), 0), penAt(curveOf(wheel), wholeWay(wheel))];
      expect(distance(start, end)).toBeLessThan(1e-9);
      const petals = petalsOf(wheel);
      expect(petals).toBeGreaterThanOrEqual(3);
      // At every petal the pen is as far outside as at the beginning.
      for (let i = 1; i < petals; i++) {
        const tip = penAt(curveOf(wheel), (wholeWay(wheel) * i) / petals);
        expect(Math.hypot(tip.x, tip.y)).toBeCloseTo(Math.hypot(start.x, start.y));
        expect(distance(tip, start)).toBeGreaterThan(0.05);
      }
    }
  });
  it('hold on to the ring with their teeth', () => {
    for (const wheel of wheelsFor(8)) {
      for (const shift of [0, 5]) {
        for (const angle of [0, 0.7, 2.9]) {
          const { x, y, turn } = wheelAt(curveOf(wheel, 0.8, shift), angle);
          const touch = Math.atan2(y, x);
          // Seen from the ring and from the wheel, the same part of a tooth.
          const [ofRing, ofWheel] = [touch * RING, (touch - turn) * wheel];
          expect(Math.cos(ofRing - ofWheel)).toBeCloseTo(1);
        }
      }
    }
  });
  it('set the same flower down a little further', () => {
    const done = [{ ...curveOf(27), strokes: [{ color: 'red' as const, from: 0, to: 1 }] }];
    expect(shiftFor([], 27, 0.8)).toBe(0);
    expect(shiftFor(done, 27, 0.8)).toBeGreaterThan(0);
    expect(shiftFor(done, 27, 0.5)).toBe(0);
  });
  it('are more and have more holes on higher levels', () => {
    expect(LEVELS.map((level) => holesFor(level).length)).toEqual([2, 3, 5]);
    expect(wheelsFor(3)).toEqual([16, 27, 48]);
  });
});

describe('the half pictures', () => {
  it('stay on their squares and touch the mirror', () => {
    for (const level of LEVELS) {
      for (const { width, height, lines } of halvesFor(level)) {
        const points = lines.flat();
        expect(points.every(([x, y]) => x >= 0 && x <= width && y >= 0 && y <= height)).toBe(true);
        expect(points.filter(([x]) => x === 0).length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

it('every name exists in all languages', () => {
  for (const { name } of Object.values(ALBUM)) for (const lang of LANGS) expect(name[lang]).toBeTruthy();
});
