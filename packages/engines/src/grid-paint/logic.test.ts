import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { ordersIn, unvowelledWords } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { designOf, imageOf, needsSigns, type Design } from './design.ts';
import { planRoom, type Box } from './layout.ts';
import { gridPaint, type GridPaintRound, type Mode } from './logic.ts';
import { TO_COPY, TO_LAY, TO_MIRROR, TO_REFLECT } from './motifs.ts';
import { MOSAICS } from './mosaics.ts';
import { NAMES } from './names.ts';
import { between, differences, imagesOf, isRowRight, placesToShow, questionsOf, startingCells } from './painting.ts';
import { PAINTS, sameForm, sameKind } from './paints.ts';
import { MOST_KINDS } from './patterns.ts';
import { LEFT_HALVES, PICTURES, UPPER_HALVES } from './pictures.ts';
import { COLOUR_NAMES, DIFFERENT, S, tileName } from './strings.ts';

const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const context = (difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const plan = (config: object, difficulty: Difficulty, seed: number, rules = {}) => gridPaint.plan(gridPaint.schema.parse(config), context(difficulty, seed, rules));
const every = function* (mode: Mode, more: object = {}): Generator<{ round: GridPaintRound; design: Design; level: Difficulty }> {
  for (const level of LEVELS) for (const seed of SEEDS) for (const round of plan({ mode, ...more }, level, seed)) yield { round, design: designOf(round), level };
};

it('warns a teacher whose pictures turn into patterns in a lying mirror, and only then', () => {
  const warned = (levels: object, motifs = 'pictures', mode = 'mirror') => gridPaint.validate!(gridPaint.schema.parse({ mode, motifs, levels }), context(1, 1)).length > 0;
  for (const size of ['small', 'medium', 'large']) {
    for (const colours of [2, 3, 4]) {
      const levels = { 2: { size, colours, lying: true, rounds: 6 } };
      const isPattern = SEEDS.some((seed) => plan({ mode: 'mirror', motifs: 'pictures', levels }, 2, seed).some(({ motif }) => motif === null));
      expect(warned(levels), `${size}, ${colours} colours`).toBe(isPattern);
    }
  }
  expect([warned({}), warned({ 1: { lying: true } }, 'mixed'), warned({ 1: { lying: true } }, 'pictures', 'copy')]).toEqual([false, false, false]);
});

describe('pictures', () => {
  const drawn = Object.entries({ ...PICTURES, ...LEFT_HALVES, ...UPPER_HALVES });
  it('are at least thirty, and every row of one is equally long', () => {
    expect(drawn.length).toBeGreaterThanOrEqual(30);
    expect(drawn.filter(([, { rows }]) => new Set(rows.map((row) => row.length)).size !== 1).map(([id]) => id)).toEqual([]);
    expect(drawn.filter(([, { rows }]) => !/^[.roygtbpkwi]+$/.test(rows.join(''))).map(([id]) => id)).toEqual([]);
    expect(Object.keys(PAINTS)).toHaveLength(10);
  });
  it('stand in the short list under the number of their colours and the right size', () => {
    const coloursOf = (rows: string[]) => new Set(rows.join('').replaceAll('.', '')).size;
    const check = (byColours: string[][], find: (id: string) => { rows: string[] } | undefined, most: number, factor = 1) =>
      byColours.forEach((ids, i) => ids.forEach((id) => {
        const picture = find(id);
        expect(picture, id).toBeDefined();
        expect(coloursOf(picture!.rows), id).toBe(i + 1);
        expect(picture!.rows[0]!.length * factor, id).toBeLessThanOrEqual(most);
        expect(picture!.rows.length, id).toBeLessThanOrEqual(most);
      }));
    for (const [size, most] of [['small', 4], ['medium', 5], ['large', 8]] as const) {
      check(TO_COPY[size].map((ids) => ids.filter((id) => PICTURES[id])), (id) => PICTURES[id], most);
      check(TO_COPY[size].map((ids) => ids.filter((id) => !PICTURES[id])), (id) => LEFT_HALVES[id], most, 2);
    }
    for (const [size, most] of [['small', 4], ['medium', 6], ['large', 8]] as const) check(TO_MIRROR[size], (id) => LEFT_HALVES[id], most, 2);
    check(TO_REFLECT, (id) => UPPER_HALVES[id], 8);
  });
  it('are all used, and all have a name', () => {
    const used = new Set([TO_COPY, TO_MIRROR].flatMap((lists) => Object.values(lists).flat(2)).concat(TO_REFLECT.flat()));
    expect(drawn.map(([id]) => id).filter((id) => !used.has(id))).toEqual([]);
    expect(Object.keys(MOSAICS).sort()).toEqual(Object.values(TO_LAY).flat().sort());
    for (const { name } of [...drawn.map(([, picture]) => picture), ...Object.values(MOSAICS)]) expect(NAMES[name], name).toBeDefined();
    const names = new Set<string>([...drawn.map(([, picture]) => picture.name), ...Object.values(MOSAICS).map(({ name }) => name)]);
    expect(Object.keys(NAMES).filter((name) => !names.has(name))).toEqual([]);
  });
});

describe('every round', () => {
  it.each(['copy', 'mirror', 'mosaic'] as const)('%s: can be painted with what lies ready, and has something to paint', (mode) => {
    for (const motifs of ['mixed', 'patterns']) {
      for (const { round, design } of every(mode, { motifs })) {
        const { cols, rows, kinds, target, given } = design;
        const what = JSON.stringify(round);
        expect(target, what).toHaveLength(cols * rows);
        for (const kind of target) expect(kind >= 0 && kind <= kinds.length, what).toBe(true);
        expect(kinds.filter((kind, i) => kinds.some((other, j) => i !== j && sameKind(kind, other))), what).toEqual([]);
        const start = startingCells(design);
        expect(differences(design, start).length, what).toBeGreaterThanOrEqual(mode === 'mosaic' ? 3 : 2);
        expect(questionsOf(design).length, what).toBeGreaterThan(0);
        expect(questionsOf(design).length, what).toBeLessThanOrEqual(8);
        // Painting where the hints point leads to the end.
        for (let turn = 0; differences(design, start).length > 0; turn++) {
          expect(turn, what).toBeLessThan(64);
          for (const i of placesToShow(design, start)) {
            expect(given[i], what).toBe(false);
            start[i] = target[i]!;
          }
        }
        expect(questionsOf(design).every((row) => isRowRight(design, start, row)), what).toBe(true);
      }
    }
  });
  it('copy: grows from 3 x 3 to 8 x 8 squares and from 2 to 4 colours', () => {
    for (const { round, design: { cols, rows, kinds, target }, level } of every('copy')) {
      const [least, most] = { 1: [3, 4], 2: [4, 5], 3: [5, 8] }[level] as [number, number];
      expect(Math.min(cols, rows), JSON.stringify(round)).toBeGreaterThanOrEqual(level === 1 ? 3 : least);
      expect(Math.max(cols, rows), JSON.stringify(round)).toBeLessThanOrEqual(most);
      expect(kinds, JSON.stringify(round)).toHaveLength(level + 1);
      // A sheet in one colour alone is no pattern.
      expect(new Set(target).size, JSON.stringify(round)).toBeGreaterThan(1);
    }
  });
  it('mirror: both halves are mirror images, and exactly one is there', () => {
    const seen = new Set<string>();
    for (const motifs of ['mixed', 'patterns']) {
      for (const { round, design } of every('mirror', { motifs })) {
        const { target, given, cols, rows } = design;
        seen.add(`${round.given}`);
        target.forEach((kind, i) => {
          expect(target[imageOf(i, design)]).toBe(kind);
          expect(given[imageOf(i, design)]).toBe(!given[i]);
        });
        const side = { left: given[0], right: given[cols - 1], top: given[0], bottom: given[cols * (rows - 1)] }[round.given!];
        expect(side).toBe(true);
        expect(design.axis).toBe(round.given === 'left' || round.given === 'right' ? 'upright' : 'lying');
      }
    }
    expect([...seen].sort()).toEqual(['bottom', 'left', 'right', 'top']);
  });
  it('mirror: only stands upright below level 3', () => {
    for (const { round, level } of every('mirror')) if (level < 3) expect(['left', 'right']).toContain(round.given);
  });
  it('mosaic: grows from 4 to 16 places, and the tray never holds too much', () => {
    for (const { round, design: { cols, rows, kinds, target }, level } of every('mosaic')) {
      const [least, most] = ([[4, 6], [9, 9], [12, 16]] as const)[level - 1]!;
      expect(cols * rows).toBeGreaterThanOrEqual(least);
      expect(cols * rows).toBeLessThanOrEqual(most);
      expect(kinds.length, JSON.stringify(round)).toBeLessThanOrEqual(MOST_KINDS[round.size]);
      // Only on the big board some tiles fit nowhere.
      if (level < 3) expect(new Set(target.filter(Boolean)).size, JSON.stringify(round)).toBe(kinds.length);
    }
  });
  it('mosaic: on the smallest board nobody has to tell four turns of one tile apart by their form alone', () => {
    for (const { round, design: { kinds } } of every('mosaic', { motifs: 'patterns', levels: { 2: { size: 'small' }, 3: { size: 'small' } } })) {
      expect(new Set(kinds.map(({ paint }) => paint)).size, JSON.stringify(round)).toBe(2);
    }
  });
  it('copy: a big pattern does not ask for a new colour at every single square', () => {
    for (const { round, design: { cols, target } } of every('copy', { motifs: 'patterns', levels: { 1: { size: 'large' }, 2: { size: 'large' } } })) {
      // Neighbours in a row can be painted with one stroke.
      const strokes = target.filter((kind, i) => kind !== 0 && (i % cols === 0 || target[i - 1] !== kind)).length;
      expect(strokes, JSON.stringify(round)).toBeLessThanOrEqual(40);
    }
  });
  it('nobody needs to tell colours apart: the same form in two colours has signs', () => {
    for (const { design: { kinds } } of every('mosaic')) {
      const twins = kinds.some((kind, i) => kinds.some((other, j) => i !== j && sameForm(kind, other)));
      if (twins) expect(needsSigns(kinds)).toBe(true);
    }
    for (const { design: { kinds } } of every('copy')) expect(needsSigns(kinds)).toBe(true);
  });
  it('does not repeat a picture as long as there are others, and follows the teacher', () => {
    for (const mode of ['copy', 'mirror', 'mosaic'] as const) {
      for (const seed of SEEDS) {
        const pictures = plan({ mode, motifs: 'pictures' }, 1, seed).map(({ motif }) => motif);
        expect(new Set(pictures).size).toBe(pictures.length);
        expect(pictures).not.toContain(null);
        expect(plan({ mode, motifs: 'patterns' }, 2, seed).every(({ motif }) => motif === null)).toBe(true);
        expect(plan({ mode }, 3, seed, { rounds: 20 })).toHaveLength(20);
      }
    }
    expect(plan({ motifs: 'pictures' }, 1, 1, { shuffle: false })).toMatchObject(plan({ motifs: 'pictures' }, 1, 1, { shuffle: false }).map(({ motif }) => ({ motif })));
  });
  it('two patterns in a row are different', () => {
    for (const mode of ['copy', 'mirror', 'mosaic'] as const) {
      let same = 0;
      for (const seed of SEEDS) {
        const [a, b] = plan({ mode, motifs: 'patterns' }, 3, seed).map((round) => JSON.stringify(designOf(round)));
        if (a === b) same += 1;
      }
      expect(same).toBe(0);
    }
  });
});

it('says everything to children in Arabic with all vowel marks, and gives no orders', () => {
  const tiles = (['square', 'circle', 'triangle', 'corner', 'half'] as const).flatMap((shape) => ([0, 1, 2, 3] as const).map((turn) => tileName({ shape, turn, paint: 'coral' }).ar));
  const texts = [...[S, NAMES, COLOUR_NAMES].flatMap((phrases) => Object.values(phrases).map(({ ar }) => ar)), ...Object.values(DIFFERENT.forms.ar), ...tiles];
  expect(texts.flatMap((text) => [...unvowelledWords(text), ...ordersIn(text)])).toEqual([]);
});

describe('painting', () => {
  it('a quick finger leaves no square out', () => {
    expect(between(0, 4, 5)).toEqual([1, 2, 3, 4]);
    expect(between(0, 12, 5)).toEqual([6, 12]);
    expect(between(12, 0, 5)).toEqual([6, 0]);
    expect(between(7, 7, 5)).toEqual([]);
    for (let to = 0; to < 64; to++) {
      const way = [27, ...between(27, to, 8)];
      for (let i = 1; i < way.length; i++) {
        expect(Math.abs((way[i]! % 8) - (way[i - 1]! % 8))).toBeLessThanOrEqual(1);
        expect(Math.abs(Math.floor(way[i]! / 8) - Math.floor(way[i - 1]! / 8))).toBeLessThanOrEqual(1);
      }
      expect(way.at(-1)).toBe(to);
    }
  });
  it('mirrors paint along on both sides', () => {
    expect(imagesOf(0, 4, 4, 0)).toEqual([0]);
    expect(imagesOf(0, 4, 4, 1)).toEqual([0, 3]);
    expect(imagesOf(5, 4, 4, 2)).toEqual([5, 6, 9, 10]);
  });
});

describe('room', () => {
  const stages = [[340, 380], [360, 420], [390, 600], [560, 250], [700, 300], [760, 560], [1000, 600], [1500, 900]] as const;
  const overlap = (a: Box, b: Box) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
  it.each(stages)('everything fits on %i x %i, and nothing lies on something else', (width, height) => {
    const wishes = [
      ...[[3, 3], [4, 4], [5, 5], [8, 7], [8, 8]].map(([cols, rows]) => ({ cols: cols!, rows: rows!, hasModel: true, buttons: 6 })),
      { cols: 4, rows: 4, hasModel: true, buttons: 10 },
      { cols: 8, rows: 8, hasModel: false, buttons: 6, mirror: { across: true, down: false } },
      { cols: 8, rows: 8, hasModel: false, buttons: 6, mirror: { across: false, down: true } },
      { cols: 8, rows: 6, hasModel: false, buttons: 8, mirror: { across: true, down: true } },
      { cols: 4, rows: 3, hasModel: false, buttons: 1 },
    ];
    for (const wish of wishes) {
      for (const scale of [1, 1.6]) {
        for (const isRtl of [false, true]) {
          const room = planRoom({ width, height, scale, isRtl, ...wish });
          const boxes = [room.sheet, room.pots, ...(room.model ? [room.model] : [])];
          for (const box of boxes) {
            expect(box.x, JSON.stringify(wish)).toBeGreaterThanOrEqual(0);
            expect(box.y, JSON.stringify(wish)).toBeGreaterThanOrEqual(0);
            expect(box.x + box.width, JSON.stringify(wish)).toBeLessThanOrEqual(width);
            expect(box.y + box.height, JSON.stringify(wish)).toBeLessThanOrEqual(height);
          }
          for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(overlap(a, b), JSON.stringify({ wish, room })).toBe(false);
          expect(room.button).toBeGreaterThanOrEqual(48);
          // Eight squares side by side, and a finger still finds each of them.
          expect(room.cell, JSON.stringify(wish)).toBeGreaterThan(20);
        }
      }
    }
  });
});
