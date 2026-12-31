import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { inner, planCounter } from './layout.ts';
import { shop, type LayRound, type PickRound, type ShopRound } from './logic.ts';
import { fewestOf, isNote, MONEY, sumOf, SYSTEMS, writeNumber, writePrice, writeValue, type Digits, type Money } from './money.ts';
import { fewestAmong, isNeverStuck, MOST_PIECES, wayTo } from './ways.ts';

const time = '2026-01-01T00:00:00.000Z';
const RESOURCES = Array.from({ length: 8 }, (_, i) =>
  zResource.parse({
    id: `good-${i}`, version: 1, kind: 'object', name: { en: `good ${i}` }, category: i % 2 ? 'toys' : 'fruits',
    image: { hash: String(i).repeat(64), mime: 'image/svg+xml', bytes: 10 }, createdAt: time, updatedAt: time,
  }),
);
const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

function plan(config: object, difficulty: Difficulty, seed: number, rules: Partial<PlanContext['rules']> = {}): ShopRound[] {
  return shop.plan(shop.schema.parse({ items: RESOURCES.map(({ id }) => id), ...config }), {
    lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => RESOURCES.find((resource) => resource.id === id),
    rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
  });
}
/** The same setting at all three levels. */
const everywhere = (settings: object) => ({ levels: { 1: settings, 2: settings, 3: settings } });
/** The levels as they are, and every money, with and without cents, from small amounts to large ones. */
const WISHES: object[] = [
  {},
  ...MONEY.flatMap((money) => [true, false].flatMap((cents) => [5, 35, 100].flatMap((max) => [5, 12].map((pieces) => everywhere({ money, cents, max, pieces, rounds: 5 }))))),
];
const everyRound = <R extends ShopRound>(mode: string, look: (round: R, difficulty: Difficulty, config: object) => void, seeds = SEEDS.slice(0, 5)) => {
  for (const wish of WISHES) for (const difficulty of LEVELS) for (const seed of seeds) for (const round of plan({ ...wish, mode }, difficulty, seed)) look(round as R, difficulty, wish);
};

describe('paying', () => {
  it('every price can be paid with what lies there, in whole steps of the money', () => {
    everyRound<LayRound>('pay', ({ goods, goal, pieces, money, fewest }) => {
      expect(goods).toHaveLength(1);
      expect(goods[0].price).toBe(goal);
      expect(Number.isInteger(goal) && goal > 0).toBe(true);
      expect(pieces.length).toBeLessThanOrEqual(MOST_PIECES);
      expect(pieces.every((value) => SYSTEMS[money].values.includes(value))).toBe(true);
      const way = fewestAmong(pieces, goal);
      expect(way, `${goal} with ${pieces}`).not.toBeNull();
      if (fewest !== null) expect(way).toHaveLength(fewest);
    });
  });
  it('stays below the largest amount and grows from round to round', () => {
    for (const seed of SEEDS) {
      for (const difficulty of LEVELS) {
        const { max } = shop.schema.parse({}).levels[difficulty];
        const prices = plan({}, difficulty, seed).map(({ money, goods }) => goods[0].price / SYSTEMS[money].unit);
        expect(Math.max(...prices)).toBeLessThanOrEqual(max);
        expect(prices[0]).toBeLessThanOrEqual(max / 2);
        // There are not many small prices with a fair purse.
        expect(new Set(prices).size).toBeGreaterThanOrEqual(prices.length - 1);
      }
    }
  });
  it('has no blind alley at the first level: any piece that still fits is a good one', () => {
    for (const seed of SEEDS) for (const round of plan({}, 1, seed) as LayRound[]) expect(isNeverStuck(round.pieces, round.goal), `${round.goal} with ${round.pieces}`).toBe(true);
  });
  it('can be done in more than one way at the third level, so that few coins are worth a thought', () => {
    const rounds = SEEDS.flatMap((seed) => plan({}, 3, seed) as LayRound[]);
    const several = rounds.filter(({ pieces, goal, fewest }) => {
      for (let mask = 1; mask < 2 ** pieces.length; mask++) {
        const chosen = pieces.filter((_, i) => mask & (1 << i));
        if (chosen.length > fewest! && sumOf(chosen) === goal) return true;
      }
      return false;
    });
    expect(several.length / rounds.length).toBeGreaterThan(0.9);
  });
  it('is never done with one or two pieces at the third level', () => {
    for (const mode of ['pay', 'change']) {
      for (const seed of SEEDS) for (const { fewest } of plan({ mode }, 3, seed) as LayRound[]) expect(fewest, `${mode} ${seed}`).toBeGreaterThanOrEqual(3);
    }
  });
  it('uses cents only where somebody wants them, and never makes one that is no coin', () => {
    everyRound<LayRound>('pay', ({ goal, money }, difficulty, wish) => {
      const { cents } = shop.schema.parse(wish).levels[difficulty];
      const { steps, unit } = SYSTEMS[money];
      expect(goal % (cents && steps ? steps[difficulty] : unit)).toBe(0);
    });
  });
});

describe('giving change', () => {
  it('is always something, and the till can give it', () => {
    everyRound<LayRound>('change', ({ goods, goal, paid, pieces, money, fewest }) => {
      expect(goal).toBeGreaterThan(0);
      expect(goods[0].price + goal).toBe(sumOf(paid));
      expect(new Set(pieces).size).toBe(pieces.length);
      expect(paid.every((value) => SYSTEMS[money].values.includes(value))).toBe(true);
      const way = fewestOf(pieces, goal)!;
      expect(way.length).toBeLessThanOrEqual(7);
      if (fewest !== null) expect(way).toHaveLength(fewest);
    });
  });
});

describe('a purse and a shelf', () => {
  it('exactly one thing is cheap enough', () => {
    everyRound<PickRound>('basket', ({ task, goods, paid, answer }) => {
      if (task !== 'one') return;
      expect(goods.flatMap(({ price }, i) => (price <= sumOf(paid) ? [i] : []))).toEqual([answer]);
      expect(goods.every(({ price }) => price > 0)).toBe(true);
      expect(new Set(goods.map(({ id }) => id)).size).toBe(goods.length);
      expect(new Set(goods.map(({ price }) => price)).size).toBe(goods.length);
    });
  });
  it('the sum is offered once, among others that are too large or too small', () => {
    everyRound<PickRound>('basket', ({ task, goods, sums, answer }) => {
      if (task !== 'total') return;
      expect(sumOf(goods.map(({ price }) => price))).toBe(answer);
      expect(goods.every(({ price }) => price > 0)).toBe(true);
      expect(sums.filter((sum) => sum === answer)).toHaveLength(1);
      expect(new Set(sums).size).toBe(sums.length);
      expect(sums.length).toBeGreaterThanOrEqual(2);
      expect(Math.min(...sums)).toBeGreaterThan(0);
    });
  });
  it('all the money can be spent, but never on one thing alone', () => {
    let count = 0;
    everyRound<LayRound>('basket', ({ task, goods, goal, paid }) => {
      if (task !== 'spend') return;
      count++;
      const prices = goods.map(({ price }) => price);
      expect(sumOf(paid)).toBe(goal);
      expect(prices).not.toContain(goal);
      expect(prices.every((price) => price > 0)).toBe(true);
      expect(fewestAmong(prices, goal)).not.toBeNull();
      expect(goods.length).toBeGreaterThanOrEqual(3);
      expect(new Set(goods.map(({ id }) => id)).size).toBe(goods.length);
    });
    expect(count).toBeGreaterThan(0);
  });
  it('asks only what a teacher has chosen, and uses at most a handful of coins', () => {
    for (const seed of SEEDS) {
      for (const round of plan({ mode: 'basket', levels: { 2: { tasks: ['spend', 'one'] } } }, 2, seed)) expect(['one', 'spend']).toContain(round.task);
      for (const difficulty of LEVELS) for (const round of plan({ mode: 'basket' }, difficulty, seed)) expect(round.paid.length).toBeLessThanOrEqual(8);
    }
  });
});

it('keeps the order of a teacher', () => {
  const ids = RESOURCES.map(({ id }) => id);
  expect(plan({}, 1, 3, { shuffle: false, rounds: 8 }).map(({ goods }) => goods[0].id)).toEqual(ids);
});

describe('help', () => {
  const lay = (values: number[], from = 0) => values.map((value, i) => ({ id: `${from + i}`, value }));
  /** Follows the advice and says what lies there in the end. */
  const follow = (laid: ReturnType<typeof lay>, supply: ReturnType<typeof lay>, goal: number, isEndless: boolean) => {
    const way = wayTo(laid, supply, goal, isEndless)!;
    return sumOf(laid.filter(({ id }) => !way.back.includes(id)).map(({ value }) => value)) + sumOf(way.add.map((id) => supply.find((piece) => piece.id === id)!.value));
  };
  it('leads to the amount from wherever the child is', () => {
    for (const mode of ['pay', 'change']) {
      for (const difficulty of LEVELS) {
        for (const seed of SEEDS.slice(0, 15)) {
          for (const { pieces, goal } of plan({ mode }, difficulty, seed) as LayRound[]) {
            const rng = createRng(seed);
            const isEndless = mode === 'change';
            const laid = isEndless ? lay(Array.from({ length: rng.int(0, 5) }, () => rng.pick(pieces)), 100) : lay(pieces).slice(0, rng.int(0, pieces.length));
            const supply = isEndless ? lay(pieces) : lay(pieces).slice(laid.length);
            expect(follow(laid, supply, goal, isEndless)).toBe(goal);
          }
        }
      }
    }
  });
  it('undoes nothing that can stay', () => {
    expect(wayTo(lay([2, 2]), lay([1, 5], 2), 5, false)).toEqual({ back: [], add: ['2'] });
    expect(wayTo(lay([2, 2]), lay([5], 2), 5, false)).toEqual({ back: ['0', '1'], add: ['2'] });
    expect(wayTo(lay([5, 5]), lay([1, 2, 5], 10), 7, true)).toEqual({ back: ['1'], add: ['11'] });
  });
});

describe('writing money', () => {
  const en: Digits = { lang: 'en', numerals: 'western' };
  const fr: Digits = { lang: 'fr', numerals: 'western' };
  const ar: Digits = { lang: 'ar', numerals: 'arabic' };
  /** Spaces that keep things together look like ordinary ones here. */
  const price = (money: Money, amount: number, digits: Digits) => writePrice(money, amount, digits).replace(/[\u00A0\u202F]/g, ' ');
  it('puts the sign where the language wants it', () => {
    expect([en, fr, ar].map((digits) => price('euro', 250, digits))).toEqual(['€2.50', '2,50 €', '٢٫٥٠ €']);
    expect([en, fr, ar].map((digits) => price('dollar', 1005, digits))).toEqual(['$10.05', '10,05 $', '١٠٫٠٥ $']);
    expect([en, fr, ar].map((digits) => price('lira', 50_000, digits))).toEqual(['50,000 L.L.', '50 000 L.L.', '٥٠٬٠٠٠ ل.ل.']);
    expect(price('euro', 700, fr)).toBe('7 €');
    expect(price('play', 7, en)).toBe('7');
    expect(price('lira', 7000, { lang: 'ar', numerals: 'western' })).toBe('7,000 ل.ل.');
    expect(writeNumber('lira', 100_000, en)).toBe('100,000');
  });
  it('writes cents and notes', () => {
    expect(writeValue('euro', 50, fr)).toEqual({ number: '50', sign: 'cent' });
    expect(writeValue('dollar', 25, en)).toEqual({ number: '25', sign: '¢' });
    expect(writeValue('euro', 2000, en)).toEqual({ number: '20', sign: '€' });
    expect([isNote('euro', 200), isNote('euro', 500), isNote('dollar', 100), isNote('play', 50), isNote('lira', 1000)]).toEqual([false, true, true, false, true]);
  });
  it('needs the fewest pieces when the largest come first', () => {
    // Compared with a search through all sums, for every money of the game.
    for (const { values } of Object.values(SYSTEMS)) {
      const small = values.map((value) => value / values[0]);
      const top = Math.min(400, small.at(-1)! * 2);
      const need = [0];
      for (let sum = 1; sum <= top; sum++) need[sum] = 1 + Math.min(...small.filter((value) => value <= sum).map((value) => need[sum - value]));
      for (let sum = 1; sum <= top; sum++) expect(fewestOf(small, sum), `${sum}`).toHaveLength(need[sum]);
    }
  });
});

describe('the counter', () => {
  const COINS = Array(7).fill(1);
  const NOTES = [1, 1.62, 1, 1.62, 1.62, 1, 1.62, 1, 1.62, 1.62, 1];
  const SCREENS = [[340, 380], [374, 600], [560, 250], [600, 330], [1000, 640], [800, 700], [1100, 700], [1500, 900]] as const;
  it('has large coins on every screen, and nothing hangs over an edge', () => {
    for (const [width, height] of SCREENS) for (const widths of [COINS, NOTES]) for (const isRtl of [false, true]) {
      const plan = planCounter({ width, height, scale: 1, widths, hasBell: widths === NOTES, isRtl });
      const about = `${width}x${height} with ${widths.length}`;
      expect(plan.packing.size, about).toBeGreaterThanOrEqual(widths === COINS ? 48 : 36);
      const inside = inner(plan.supply, plan.rim);
      plan.packing.spots.forEach(({ x, y }, i) => {
        expect(x, about).toBeGreaterThanOrEqual(-1);
        expect(y, about).toBeGreaterThanOrEqual(-1);
        expect(x + widths[i] * plan.packing.size, about).toBeLessThanOrEqual(inside.width + 1);
        expect(y + plan.packing.size, about).toBeLessThanOrEqual(inside.height + 1);
      });
      for (const { x, y, width: wide, height: high } of [plan.stall, plan.bar, plan.tray, plan.supply]) {
        expect(Math.min(x, y, wide, high), about).toBeGreaterThanOrEqual(0);
        expect(x + wide, about).toBeLessThanOrEqual(width + 1);
        expect(y + high, about).toBeLessThanOrEqual(height + 1);
      }
    }
  });
});
