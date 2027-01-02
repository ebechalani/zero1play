import { createRng, EMPTY_CATALOG, type Difficulty } from '@zero1/core';
import { unvowelledWords } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { figure, faceOf, paintsOf, square } from './figures.ts';
import { formOf, keyOfBlock } from './forms.ts';
import { FIGURES, PICTURES, type FigureId, type PictureId } from './gallery.ts';
import { AREA, areaOf, cornersOf, polygonOf, SET, sharedArea, TINY, type Placed, type Point } from './geometry.ts';
import { planStage, roomToTurn, type Plan } from './layout.ts';
import { tangram, type TangramConfig, type TangramRound } from './logic.ts';
import { PICTURE } from './pictures.ts';
import { covers, matches, placed, puzzleOf, type Puzzle } from './puzzle.ts';
import { linesIn, solve } from './solve.ts';
import { NAMES } from './strings.ts';
import { advise, deal, flipped, isFull, isPossible, layDown, meantPlace, openPlaces, put, snap, turned, type Table, wayToEnd } from './table.ts';

const figures = Object.keys(FIGURES) as FigureId[];
const pictures = Object.keys(PICTURES) as PictureId[];
const seeds = Array.from({ length: 40 }, (_, i) => i + 1);

/** How long two pieces lie side by side. */
function contact(one: Point[], other: Point[]): number {
  let longest = 0;
  for (const [i, a] of one.entries()) {
    const b = one[(i + 1) % one.length];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    const along = ({ x, y }: Point) => ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / long;
    const beside = ({ x, y }: Point) => Math.abs((x - a.x) * (b.y - a.y) - (y - a.y) * (b.x - a.x)) / long < TINY;
    for (const [j, c] of other.entries()) {
      const d = other[(j + 1) % other.length];
      if (beside(c) && beside(d)) longest = Math.max(longest, Math.min(long, Math.max(along(c), along(d))) - Math.max(0, Math.min(along(c), along(d))));
    }
  }
  return longest;
}
/** A number on the lattice: halves of 1 and of the square root of 2. */
const isOnLattice = (value: number) =>
  Array.from({ length: 41 }, (_, b) => value - ((b - 20) / 2) * Math.SQRT2).some((rest) => Math.abs(rest * 2 - Math.round(rest * 2)) < 1e-9);

function expectWhole(pieces: Placed[]) {
  const polygons = pieces.map(polygonOf);
  expect(pieces.map(({ kind }) => kind)).toEqual(SET);
  expect(polygons.reduce((sum, polygon) => sum + areaOf(polygon), 0)).toBeCloseTo(8, 9);
  for (const [i, one] of polygons.entries()) for (const other of polygons.slice(0, i)) expect(sharedArea(one, other)).toBeLessThan(1e-9);
  expect(pieces.flatMap(cornersOf).every(({ x, y }) => isOnLattice(x) && isOnLattice(y))).toBe(true);
  // From the first piece, every other one can be reached over sides that lie together.
  const reached = new Set([0]);
  for (const from of reached) polygons.forEach((polygon, to) => contact(polygons[from], polygon) > 0.29 && reached.add(to));
  expect(reached.size).toBe(7);
}

describe('the figures', () => {
  it('are many, and half of them are animals', () => {
    expect(figures.length).toBeGreaterThanOrEqual(24);
    expect(pictures.length).toBeGreaterThanOrEqual(14);
    expect(figures.filter((id) => FIGURES[id].theme === 'animals').length).toBeGreaterThanOrEqual(12);
  });
  it.each(figures)('%s: seven pieces lie side by side and none on another', (id) => {
    expectWhole(figure(id));
    expect(paintsOf(id)).toHaveLength(7);
    expect(faceOf(id).on).toBeLessThan(7);
  });
  it('look out of the picture with both eyes', () => {
    for (const id of figures) {
      const { on, x = 0, y = 0, size = 1, side } = faceOf(id);
      const pieces = figure(id);
      const middle = { x: pieces[on].x + x, y: pieces[on].y + y };
      const eyes = side ? [middle] : [-0.27, 0.27].map((aside) => ({ x: middle.x + aside * size, y: middle.y }));
      // A tiny square around each eye lies in the figure.
      for (const eye of eyes) {
        const around = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: eye.x + a * 0.05, y: eye.y + b * 0.05 }));
        expect([id, pieces.reduce((sum, piece) => sum + sharedArea(around, polygonOf(piece)), 0) > 0.0099]).toEqual([id, true]);
      }
    }
  });
  it('can be cut out of one square', () => {
    expectWhole(square());
    const corners = square().flatMap(cornersOf);
    expect(Math.min(...corners.map(({ x }) => x), ...corners.map(({ y }) => y))).toBeCloseTo(0, 9);
    expect(Math.max(...corners.map(({ x }) => x), ...corners.map(({ y }) => y))).toBeCloseTo(Math.sqrt(8), 9);
  });
  it('have names with all vowel marks', () => {
    expect(Object.values(NAMES).flatMap(({ ar }) => unvowelledWords(ar))).toEqual([]);
  });
});

describe('the simple pictures', () => {
  it.each(pictures)('%s has as many pieces as the list says, and equal pieces have one colour', (id) => {
    const { blocks, face } = PICTURE[id];
    expect(blocks).toHaveLength(PICTURES[id].ease);
    expect(face.on).toBeLessThan(blocks.length);
    const colours = new Map<string, string>();
    for (const block of blocks) {
      const key = keyOfBlock(block);
      expect(colours.get(key) ?? block.paint).toBe(block.paint);
      colours.set(key, block.paint);
    }
  });
  it('never offer a stranger that fits somewhere', () => {
    for (const id of pictures) {
      for (const seed of seeds) {
        const { parts, places } = puzzleOf({ mode: 'first', figure: id, coloured: false, strangers: 3, seed });
        const strangers = parts.filter((part) => part.id.startsWith('stranger'));
        expect(strangers).toHaveLength(3);
        for (const { piece, start } of strangers) expect(places.some((place) => matches(piece, start, place))).toBe(false);
      }
    }
  });
});

const plan = (preset: object, difficulty: Difficulty, seed: number, rules: object = {}): TangramRound[] =>
  tangram.plan(tangram.schema.parse(preset), {
    lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
    rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
  });

describe('the rounds', () => {
  it('get harder from level to level, and within one', () => {
    for (const seed of seeds) {
      const [easy, middle, hard] = ([1, 2, 3] as const).map((level) => plan({}, level, seed).map(puzzleOf));
      expect(easy.every(({ isFree, lines }) => !isFree && lines.length === 7)).toBe(true);
      expect(middle.map(({ isFree, lines }) => isFree && lines.length)).toEqual([4, 3, 2]);
      expect(hard.every(({ isFree, lines }) => isFree && lines.length === 0)).toBe(true);
      const simple = ([1, 2, 3] as const).map((level) => plan({ mode: 'first' }, level, seed).map(puzzleOf));
      expect(simple.map((round) => round.map(({ places }) => places.length))).toEqual(simple.map((round) => round.map(({ places }) => places.length).sort()));
      expect(Math.max(...simple[0].map(({ places }) => places.length))).toBeLessThanOrEqual(3);
      expect(Math.min(...simple[2].map(({ places }) => places.length))).toBeGreaterThanOrEqual(5);
    }
  });
  it('show no picture twice as long as there are others, and only of the chosen kind', () => {
    for (const mode of ['first', 'tangram'] as const) {
      const gallery = mode === 'first' ? PICTURES : FIGURES;
      const animals = Object.values(gallery).filter(({ theme }) => theme === 'animals').length;
      for (const seed of seeds) {
        const ids = plan({ mode, themes: ['animals'] }, 2, seed, { rounds: 20 }).map(({ figure }) => figure);
        expect(ids).toHaveLength(20);
        expect(new Set(ids).size).toBe(animals);
        expect(ids.every((id) => (gallery as Record<string, { theme: string }>)[id].theme === 'animals')).toBe(true);
      }
    }
  });
  it('keep their order when a teacher does not want them mixed', () => {
    const ids = [1, 2].map((seed) => plan({}, 1, seed, { shuffle: false }).map(({ figure }) => figure));
    expect(ids[0]).toEqual(ids[1]);
  });
});

/* ---------- Playing without a screen ---------- */

const free = (id: FigureId, lines: number[] = []): Puzzle => puzzleOf({ mode: 'tangram', figure: id, lines, turns: [0, 0, 0, 0, 0, 0, 0], flipped: false });
const lay = (puzzle: Puzzle, table: Table, pieces: { id: string; x: number; y: number; turn: number; flip: boolean }[], reach = 0.5) =>
  pieces.reduce((before, { id, ...pose }) => layDown(puzzle, before, id, pose, reach), table);
const own = (puzzle: Puzzle) => puzzle.places.map(({ x, y, turn, flip }, i) => ({ id: `piece-${i}`, x, y, turn, flip }));

describe('laying pieces', () => {
  it.each(figures)('%s: a trembling hand finishes it in any order', (id) => {
    const rng = createRng(id.length * 7);
    for (let i = 0; i < 4; i++) {
      const puzzle = free(id);
      const shaking = rng.shuffle(own(puzzle)).map((spot) => ({ ...spot, x: spot.x + rng.next() * 0.3 - 0.15, y: spot.y + rng.next() * 0.3 - 0.15 }));
      const table = lay(puzzle, deal(puzzle), shaking);
      expect(isFull(puzzle, table)).toBe(true);
    }
  });
  it('accepts a figure that was filled in another way', () => {
    let others = 0;
    for (const id of figures) {
      const puzzle = free(id);
      const polygons = puzzle.places.map((place) => polygonOf(placed(place.piece, place)));
      const answer = solve(polygons, [], [...SET].reverse())!;
      const waiting = [...puzzle.parts];
      const spots = answer.map(({ kind, ...pose }) => ({ ...pose, id: waiting.splice(waiting.findIndex(({ piece }) => piece.kind === kind), 1)[0].id }));
      if (spots.some(({ id: part, ...pose }) => !puzzle.places.some((place) => covers(puzzle.parts.find((one) => one.id === part)!.piece, pose, place)))) others += 1;
      expect(isFull(puzzle, lay(puzzle, deal(puzzle), spots))).toBe(true);
    }
    expect(others).toBeGreaterThan(5);
  });
  it('is not finished with a piece too few, or with two on top of each other', () => {
    const puzzle = free('heart');
    const spots = own(puzzle);
    expect(isFull(puzzle, lay(puzzle, deal(puzzle), spots.slice(1)))).toBe(false);
    const twice = put(lay(puzzle, deal(puzzle), spots.slice(1)), 'piece-0', { ...spots[1], on: 'board' });
    expect(isFull(puzzle, twice)).toBe(false);
  });
  it('lets a piece lie where it does not fit', () => {
    const puzzle = free('fox');
    const table = layDown(puzzle, deal(puzzle), 'piece-0', { x: 9, y: 9, turn: 0, flip: false }, 0.5);
    expect(table['piece-0']).toMatchObject({ on: 'board', x: 9, y: 9 });
    expect(snap(puzzle, table, 'piece-0', { x: 0, y: 1, turn: 1, flip: false }, 0.3)).toBeNull();
  });
  it('comes back to the start after eight turns or two flips', () => {
    const puzzle = free('cat');
    const spot = { ...own(puzzle)[6], on: 'board' as const };
    expect(Array.from({ length: 8 }).reduce<typeof spot>((before) => turned(before, 1) as typeof spot, spot)).toEqual(spot);
    expect(flipped(flipped(spot))).toEqual(spot);
    // A mirror: what was on the left is on the right.
    const xs = (pose: typeof spot) => cornersOf(placed({ kind: 'slant' }, pose)).map(({ x }) => +(x - spot.x).toFixed(6)).sort((a, b) => a - b);
    expect(xs(flipped(spot) as typeof spot)).toEqual(xs(spot).map((x) => -x || 0).sort((a, b) => a - b));
  });
  it('leads to the end when somebody only follows the hints', () => {
    for (const id of figures) {
      const puzzle = free(id);
      let table = deal(puzzle);
      for (let i = 0; i < 7; i++) {
        const advice = advise(puzzle, table)!;
        expect(advice.away).toEqual([]);
        table = put(table, advice.id, { ...advice.spot, on: 'figure' });
      }
      expect(isFull(puzzle, table)).toBe(true);
      expect(advise(puzzle, table)).toBeNull();
    }
  });
  it('helps out of a dead end, and says which piece is in the way', () => {
    const rng = createRng(3);
    let ends = 0;
    for (const id of figures) {
      const puzzle = free(id);
      let table = deal(puzzle);
      // Lays three pieces anywhere in the figure, in some corner.
      for (const part of rng.sample(puzzle.parts, 3)) {
        for (let i = 0; i < 30 && table[part.id].on !== 'figure'; i++) {
          const goal = rng.pick(puzzle.places);
          const spot = snap(puzzle, table, part.id, { x: goal.x, y: goal.y, turn: rng.int(0, 7), flip: false }, 0.8);
          if (spot) table = put(table, part.id, { ...spot, on: 'figure' });
        }
      }
      const possible = isPossible(puzzle, table);
      const first = advise(puzzle, table)!;
      expect(first.away.length === 0 || !possible).toBe(true);
      if (!possible) ends += 1;
      for (let i = 0; i < 14 && !isFull(puzzle, table); i++) {
        const { id: next, spot, away } = advise(puzzle, table)!;
        for (const piece of away) table = put(table, piece, { on: 'tray' });
        table = put(table, next, { ...spot, on: 'figure' });
      }
      expect(isFull(puzzle, table)).toBe(true);
    }
    expect(ends).toBeGreaterThan(3);
  });
});

describe('pieces with places of their own', () => {
  it('finds the place that is meant, and only a piece of the same form fits', () => {
    for (const id of pictures) {
      const puzzle = puzzleOf({ mode: 'first', figure: id, coloured: true, strangers: 2, seed: 5 });
      let table = deal(puzzle);
      for (const part of puzzle.parts) {
        const place = openPlaces(puzzle, table).find((place) => matches(part.piece, part.start, place));
        if (!place) {
          const any = puzzle.places[0];
          expect(meantPlace(puzzle, table, part.id, any)?.isRight ?? false).toBe(false);
          continue;
        }
        const meant = meantPlace(puzzle, table, part.id, { x: place.x + 0.3, y: place.y - 0.3 })!;
        expect(meant.isRight).toBe(true);
        table = put(table, part.id, { x: meant.place.x, y: meant.place.y, on: 'figure' });
      }
      expect(isFull(puzzle, table)).toBe(true);
      expect(meantPlace(puzzle, deal(puzzle), puzzle.parts[0].id, { x: 20, y: 0 })).toBeNull();
    }
  });
  it('draws no form with a broken number', () => {
    const forms = [...pictures.flatMap((id) => PICTURE[id].blocks.map((block) => formOf({ block }, { turn: 0, flip: false }))), ...SET.flatMap((kind) => [0, 1, 2, 3, 4, 5, 6, 7].map((turn) => formOf({ kind }, { turn, flip: turn % 2 === 1 })))];
    expect(forms.filter(({ path }) => /NaN|Infinity/.test(path))).toEqual([]);
  });
  it('knows the area of every kind', () => {
    for (const kind of SET) expect(areaOf(polygonOf({ kind, x: 3, y: 4, turn: 3, flip: true }))).toBeCloseTo(AREA[kind], 9);
  });
});

it('says what is asked for on each level', () => {
  const said = (preset: object) => ([1, 2, 3] as const).map((level) => tangram.instructions(tangram.schema.parse(preset), level).en ?? '');
  expect(new Set(said({})).size).toBe(2);
  expect(said({ mode: 'first' }).map((sentence) => sentence.includes('left over'))).toEqual([false, false, true]);
});

it('warns a teacher whose choice brings other pictures than it says', () => {
  const warnings = (preset: object) => tangram.validate!(tangram.schema.parse(preset), { resource: () => undefined, catalog: EMPTY_CATALOG } as never).length;
  expect(warnings({})).toBe(0);
  expect(warnings({ themes: [] })).toBe(1);
  // No animal has only two pieces.
  expect(warnings({ mode: 'first', themes: ['animals'], levels: { 1: { pieces: 2 } } })).toBe(1);
  expect(warnings({ mode: 'first', levels: { 1: { pieces: 2 } } })).toBe(0);
});

it('shows the solution piece by piece, from what lies there already', () => {
  const puzzle = free('cat');
  const start = lay(puzzle, deal(puzzle), own(puzzle).slice(0, 3));
  const way = wayToEnd(puzzle, start);
  expect(way.map((table) => Object.values(table).filter(({ on }) => on === 'figure').length)).toEqual([4, 5, 6, 7]);
  expect(isFull(puzzle, way.at(-1)!)).toBe(true);
});

it('gives as many hints as somebody wants, except for the simple pictures', () => {
  const config = (mode: TangramConfig['mode']) => tangram.schema.parse({ mode });
  expect([tangram.help!(config('tangram')), tangram.help!(config('first'))]).toEqual(['tips', 'answer']);
});

describe('the stage', () => {
  const STAGES = [[340, 380], [560, 250], [380, 520], [760, 600], [1500, 900]];
  const sides = ({ board, tray }: Plan) => [board, tray];
  it.each(STAGES)('has room for every picture on %i × %i', (width, height) => {
    for (const round of [...plan({ mode: 'first' }, 3, 1, { rounds: 20 }), ...plan({}, 3, 1, { rounds: 20 }), ...plan({}, 1, 2, { rounds: 20 })]) {
      const puzzle = puzzleOf(round);
      const sizes = puzzle.parts.map(({ piece, start }) => (puzzle.isFree ? roomToTurn(piece.kind!) : formOf(piece, start).box));
      const plan = planStage({ width, height, scale: 1, figure: puzzle.box, sizes });
      for (const { left, top, width: wide, height: high } of sides(plan)) {
        expect(Math.min(left, top)).toBeGreaterThan(0);
        expect(left + wide).toBeLessThan(width);
        expect(top + high).toBeLessThan(height);
      }
      const { box } = puzzle;
      expect(plan.origin.x + box.left * plan.unit).toBeGreaterThan(plan.board.left);
      expect(plan.origin.y + (box.top + box.height) * plan.unit).toBeLessThan(plan.board.top + plan.board.height);
      plan.homes.forEach(({ x, y }, i) => {
        const [wide, high] = [sizes[i].width * plan.unit * plan.shrink, sizes[i].height * plan.unit * plan.shrink];
        expect(x - wide / 2).toBeGreaterThanOrEqual(plan.tray.left);
        expect(x + wide / 2).toBeLessThanOrEqual(plan.tray.left + plan.tray.width);
        expect(y - high / 2).toBeGreaterThanOrEqual(plan.tray.top);
        expect(y + high / 2).toBeLessThanOrEqual(plan.tray.top + plan.tray.height);
      });
      expect(plan.unit).toBeGreaterThan(Math.min(width, height) / 12);
    }
  });
  it('draws the side between two pieces once from each of them, and never the outline', () => {
    // The square for scissors is a square outside, and all lines inside of it together are as long as this.
    const polygons = square().map(polygonOf);
    const long = (lines: ReturnType<typeof linesIn>) => lines.reduce((sum, [a, b]) => sum + Math.hypot(b.x - a.x, b.y - a.y), 0);
    const around = polygons.reduce((sum, polygon) => sum + polygon.reduce((part, a, i) => part + Math.hypot(polygon[(i + 1) % polygon.length].x - a.x, polygon[(i + 1) % polygon.length].y - a.y), 0), 0);
    expect(long(linesIn(polygons, [0, 1, 2, 3, 4, 5, 6]))).toBeCloseTo(around - 4 * Math.sqrt(8), 6);
  });
});
