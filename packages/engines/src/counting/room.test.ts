import { describe, expect, it } from 'vitest';
import { apart, arrange, type Box, type Layout, type Spot } from './arrange.ts';
import { basketShape, BUTTON_BELOW, layTable, lettersFor, NAME, planChoosing, planCollecting, roomFor } from './room.ts';

/** What the player leaves for a stage: phones upright and lying, tablets, laptops, whiteboards. */
const STAGES = [[344, 359], [374, 576], [634, 314], [771, 492], [762, 664], [1029, 664], [1548, 971]] as const;
/** How things lie, and how they may lie later: thrown things arrange themselves in groups when that helps. */
const LAYOUTS: [Layout, ...Layout[][]][] = [['scattered', ['scattered'], ['rows', 'dice']], ['rows', ['rows']], ['dice', ['dice']]];

const overlap = (a: Box, b: Box) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 0.5 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 0.5;
const isIn = (box: Box, width: number, height: number) => box.x >= -0.5 && box.y >= -0.5 && box.x + box.width <= width + 0.5 && box.y + box.height <= height + 0.5;
/** Everything lies on the table, and nothing on another thing. */
function expectTidy({ spots, fields }: { spots: Spot[]; fields: Box[] }, size: number, { width, height }: { width: number; height: number }) {
  const toEdge = Math.min(...spots.map(({ x, y }) => Math.min(x, y, width - x, height - y)));
  const toNext = Math.min(...spots.flatMap((spot, i) => spots.slice(i + 1).map((other) => apart(spot, other))));
  expect(toEdge - size / 2).toBeGreaterThan(-0.5);
  expect(toNext - size).toBeGreaterThan(-0.5);
  expect(fields.every((field, i) => isIn(field, width, height) && !fields.slice(0, i).some((other) => overlap(field, other)))).toBe(true);
}

describe('counting: things on a table', () => {
  it('lie still for the same seed, and look different with another one', () => {
    const at = (seed: number) => arrange({ count: 7, room: { width: 600, height: 400 }, layout: 'scattered', seed, max: 200, dir: 'ltr' });
    expect(at(3)).toEqual(at(3));
    expect(at(3)).not.toEqual(at(4));
  });
  it('are mirrored for readers from right to left', () => {
    const at = (dir: 'ltr' | 'rtl') => arrange({ count: 4, room: { width: 600, height: 100 }, layout: 'rows', seed: 1, max: 80, dir }).spots;
    expect(at('rtl').map(({ x }) => x)).toEqual(at('ltr').map(({ x }) => 600 - x));
    expect(at('rtl')[0].x).toBeGreaterThan(at('rtl')[3].x);
  });
  it('all have a place, even in a window that is tiny for a moment', () => {
    for (const layout of ['scattered', 'rows', 'dice'] as const) for (const [width, height] of [[0, 0], [200, 3], [13, 13], [40, 300]]) {
      const { spots } = arrange({ count: 30, room: { width, height, radius: 6 }, layout, seed: 1, max: 80, dir: 'rtl' });
      expect(spots).toHaveLength(30);
      expect(spots.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
    }
  });
  it('need no table when there are none', () => {
    expect(arrange({ count: 0, room: { width: 600, height: 400 }, layout: 'scattered', seed: 1, max: 80, dir: 'ltr' }).spots).toEqual([]);
  });
});

describe('counting: room for things and numbers', () => {
  /** Usual, tight, and with names. */
  const WISHES = [
    { scale: 1, choices: 4, showWords: false },
    { scale: 1.6, choices: 6, showWords: true },
    { scale: 1, choices: 2, showWords: true },
  ];
  it.each([[[0]], [[1]], [[2]], [[5]], [[9]], [[20]], [[32]], [[1, 1]], [[1, 9]], [[10, 10]], [[29, 1]], [[15, 15]]])('has a place for %j things in every window', (groups) => {
    for (const [width, height] of STAGES) for (const { choices, ...wish } of WISHES) for (const [layout, ...ways] of LAYOUTS) {
      const hasSum = groups.length > 1 || groups[0] > 9;
      const letters = lettersFor({ width, height }, wish);
      const plan = planChoosing({ width, height, scale: wish.scale, dir: 'ltr', parts: groups, layout, choices, digits: hasSum ? 4 : 0, hasAgain: groups.length === 1 && hasSum, letters })!;
      const { trays, shelf } = plan;
      for (const box of [...trays, shelf]) expect(isIn(box, width, height)).toBe(true);
      for (const tray of trays) expect(overlap(tray, shelf)).toBe(false);
      // Also the part of the name that stands above the tray.
      expect(trays[0].y).toBeGreaterThanOrEqual(letters * NAME.above);
      if (trays.length > 1) expect(overlap(trays[0], trays[1])).toBe(false);
      expect(shelf.tiles.width).toBeGreaterThanOrEqual(44);
      for (const layouts of ways) {
        const table = layTable(plan, { parts: groups, layouts, seed: 5, dir: 'ltr' });
        trays.forEach(({ shape }, i) => expectTidy(table.trays[i], table.size, shape.inside));
      }
    }
  });
  const sizeOf = ([width, height]: (typeof STAGES)[number], count: number, layout: Layout) => {
    const plan = planChoosing({ width, height, scale: 1, dir: 'ltr', parts: [count], layout, choices: 4, digits: 0, hasAgain: false, letters: 0 })!;
    return layTable(plan, { parts: [count], layouts: [layout], seed: 5, dir: 'ltr' }).size;
  };
  it('keeps up to twenty things big enough for the fingers of a child on a phone', () => {
    for (const stage of STAGES) {
      expect(sizeOf(stage, 20, 'scattered')).toBeGreaterThan(38);
      expect(sizeOf(stage, 20, 'rows')).toBeGreaterThan(38);
      expect(sizeOf(stage, 20, 'dice')).toBeGreaterThan(34);
    }
  });
  it('does not make one thing smaller only because five would fit into its place', () => {
    for (const stage of STAGES) for (const layout of ['rows', 'dice'] as const) expect(sizeOf(stage, 1, layout)).toBeGreaterThan(sizeOf(stage, 1, 'scattered') * 0.9);
  });
});

describe('counting: room for a basket', () => {
  it('has a place for everything, in the basket and beside it', () => {
    const WISHES = [
      { scale: 1, dir: 'ltr', showWords: false },
      { scale: 1.6, dir: 'ltr', showWords: true },
      { scale: 1, dir: 'rtl', showWords: true },
    ] as const;
    for (const [width, height] of STAGES) for (const { scale, dir, showWords } of WISHES) for (const [answer, supply] of [[1, 3], [5, 8], [10, 14], [20, 23], [30, 34]]) {
      const { basket, table, maxThing } = planCollecting({ width, height, scale, dir, answer, supply, letters: lettersFor({ width, height }, { showWords, scale }) })!;
      // The button hangs a little over the lower edge of the basket.
      expect(isIn({ ...basket, height: basket.height + BUTTON_BELOW }, width, height) && isIn(table, width, height) && !overlap(basket, table)).toBe(true);
      const room = table.shape.inside;
      const things = arrange({ count: supply, room, layout: 'scattered', seed: 5, max: maxThing, dir });
      expectTidy(things, things.size, room);
      const { inside } = basketShape(basket);
      const collected = arrange({ count: roomFor(supply), room: inside, layout: 'rows', seed: 5, max: maxThing, dir });
      expectTidy(collected, collected.size, inside);
    }
  });
});
