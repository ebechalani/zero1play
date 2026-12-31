import { createRng, EMPTY_CATALOG, type Difficulty, type Lang, type PlanContext } from '@zero1/core';
import { fillText } from '@zero1/core';
import { ordersIn, unvowelledWords, type Locale } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { GRIDS, isMore, isSame, looksFor, LOOKS, simplest, splitTenths } from './amounts.ts';
import { fractions, type FractionsConfig, type FractionsRound } from './logic.ts';
import { resultOf, rightCards, wantedParts, wholesOf, type MakeRound, type NameRound, type SameRound, type SumRound, type TenthsRound } from './rounds.ts';
import { partsOf } from './shapes.ts';
import { rowsOf, stepsOf, tenthsIn } from './steps.ts';
import { fractionWords, isNamed, tenthsWords, writeTenths } from './words.ts';

const SEEDS = Array.from({ length: 80 }, (_, i) => i * 7919 + 1);
const LEVELS = [1, 2, 3] as const;

function plan<R extends FractionsRound>(config: unknown, difficulty: Difficulty, seed: number, rounds: number | null = null): R[] {
  return fractions.plan(fractions.schema.parse(config), {
    lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
    rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
  } satisfies PlanContext) as R[];
}
const every = <R extends FractionsRound>(config: unknown, look: (round: R, level: FractionsConfig['levels'][1], difficulty: Difficulty) => void) => {
  for (const level of LEVELS) for (const seed of SEEDS) for (const round of plan<R>(config, level, seed)) look(round, fractions.schema.parse(config).levels[level], level);
};

describe('colour a fraction', () => {
  it('asks for whole parts that are there, and never for none or for exactly everything', () => {
    every<MakeRound>({ mode: 'make' }, (round, level) => {
      const wanted = wantedParts(round);
      expect(Number.isInteger(wanted)).toBe(true);
      expect(wanted).toBeGreaterThan(0);
      expect(round.parts).toBeLessThanOrEqual(level.parts);
      expect(wanted % round.parts).not.toBe(0);
      expect(wholesOf(wanted, round.parts)).toBeLessThanOrEqual(level.above ? 2 : 1);
      expect(isNamed(round.ask)).toBe(true);
      expect(looksFor([round.look], round.parts)).toEqual([round.look]);
    });
  });
  it('level 1 has halves, thirds and quarters, and level 3 other names and more than one whole', () => {
    for (const seed of SEEDS) {
      expect(new Set(plan<MakeRound>({}, 1, seed).map(({ ask }) => ask.below)).size).toBe(3);
      const hard = plan<MakeRound>({}, 3, seed);
      expect(hard.some(({ ask, parts }) => ask.below < parts)).toBe(true);
      expect(hard.some(({ ask }) => ask.above > ask.below)).toBe(true);
    }
  });
  it('goes on without other names where halves and thirds have none', () => {
    for (const mode of ['make', 'name']) for (const parts of [2, 3]) {
      const rounds = plan({ mode, levels: { 3: { rounds: 6, parts, above: true, finer: true, cards: 6, isBare: true, wholes: 5 } } }, 3, 7);
      expect(rounds).toHaveLength(6);
    }
  });
  it('never shows the same toy or the same task twice in a row, and gives as many rounds as a teacher wants', () => {
    for (const level of LEVELS) for (const seed of SEEDS) {
      const rounds = plan<MakeRound>({}, level, seed);
      rounds.slice(1).forEach((round, i) => expect(round.look).not.toBe(rounds[i].look));
      expect(new Set(rounds.map(({ ask, parts }) => `${ask.above}/${ask.below}/${parts}`)).size).toBe(rounds.length);
      expect(plan({}, level, seed, 20)).toHaveLength(20);
    }
  });
});

describe('name a fraction', () => {
  it('colours parts that exist, each of them once, and fills one whole before the next', () => {
    every<NameRound>({ mode: 'name' }, ({ shown, parts }, level) => {
      expect(new Set(shown).size).toBe(shown.length);
      expect(shown.length % parts).not.toBe(0);
      expect(Math.max(...shown)).toBeLessThan(parts * (level.above ? 2 : 1));
      if (shown.length > parts) expect(shown.slice(0, parts)).toEqual(Array.from({ length: parts }, (_, i) => i));
      expect(isNamed({ above: shown.length, below: parts })).toBe(true);
    });
  });
});

describe('compare fractions', () => {
  it('has exactly one pair, or exactly one that is the most', () => {
    every<SameRound>({ mode: 'same' }, (round, level) => {
      const { cards, ask } = round;
      const right = rightCards(round);
      if (ask === 'same') {
        expect(cards).toHaveLength(level.cards);
        const pairs = cards.flatMap((one, i) => cards.slice(i + 1).filter((other) => isSame(one, other)));
        expect(pairs).toHaveLength(1);
        expect(isSame(cards[right[0]], cards[right[1]])).toBe(true);
        expect(cards[right[0]].below).not.toBe(cards[right[1]].below);
      } else {
        expect(cards.length).toBeGreaterThanOrEqual(2);
        cards.forEach((card, i) => i !== right[0] && expect(isMore(cards[right[0]], card)).toBe(true));
      }
      expect(round.look).not.toBe('flower');
      for (const { below } of cards) expect(looksFor([round.look], below)).toEqual([round.look]);
    });
  });
  it('can ask only one of the questions, and always finds enough cards', () => {
    for (const cards of [3, 6]) for (const parts of [2, 6, 7, 12]) for (const seed of SEEDS) {
      const levels = { 1: { cards, parts } };
      expect(plan<SameRound>({ mode: 'same', asks: ['same'], levels }, 1, seed).every((round) => round.ask === 'same' && round.cards.length === cards)).toBe(true);
    }
  });
});

describe('tenths', () => {
  it('stay below one at first, and inside the limit later', () => {
    every<TenthsRound>({ mode: 'tenths' }, ({ tenths }, { wholes }) => {
      if (wholes === 1) expect(tenths).toBeLessThan(10);
      else expect(tenths > 10 && tenths < wholes * 10 && tenths % 10 > 0).toBe(true);
    });
    for (const seed of SEEDS) for (const level of LEVELS) expect(new Set(plan<TenthsRound>({ mode: 'tenths' }, level, seed).map(({ way }) => way)).size).toBe(2);
  });
  it('asks at level 3 for a number in tenths, such as 14/10, and has a name for it', () => {
    for (const seed of SEEDS) {
      const inTenths = plan<TenthsRound>({ mode: 'tenths' }, 3, seed).filter(({ asFraction }) => asFraction);
      expect(inTenths).toHaveLength(1);
      for (const { way, tenths, room } of inTenths) {
        expect(way).toBe('lay');
        expect(isNamed({ above: tenths, below: 10 })).toBe(true);
        expect(tenths).toBeLessThanOrEqual(room * 10);
      }
    }
  });
  it.each(['tenths-plus', 'tenths-minus', 'tenths-both'])('%s: sums are right, never below zero and never too large', (mode) => {
    for (const wholes of [1, 2, 3, 4, 5]) for (const seed of SEEDS) {
      const rounds = plan<SumRound>({ mode, levels: { 2: { wholes } } }, 2, seed);
      expect(rounds).toHaveLength(6);
      for (const round of rounds) {
        const result = resultOf(round);
        expect(Number.isInteger(result) && result > 0).toBe(true);
        expect(Math.max(round.a, result)).toBeLessThanOrEqual(wholes * 10);
        expect(round.b).toBeGreaterThan(0);
        // Something happens: slices become a whole bar, or a bar is cut.
        if (wholes > 1) expect(round.sign === 'plus' ? splitTenths(round.a).slices + splitTenths(round.b).slices >= 10 : splitTenths(round.a).slices < splitTenths(round.b).slices).toBe(true);
      }
      if (mode === 'tenths-both') expect(rounds.filter(({ sign }) => sign === 'plus')).toHaveLength(3);
    }
  });
});

describe('shapes', () => {
  it('lie inside the drawing, and all parts have the same size', () => {
    for (const look of LOOKS) for (let parts = 2; parts <= 12; parts++) {
      if (looksFor([look], parts)[0] !== look) continue;
      const shapes = partsOf(look, parts);
      expect(shapes).toHaveLength(parts);
      expect(new Set(shapes.map(({ room }) => room.toFixed(3))).size).toBe(1);
      expect(shapes.map(({ d }) => d).join()).not.toMatch(/NaN|undefined/);
      for (const { x, y } of shapes) expect(x > 0 && x < 200 && y > 0 && y < 200).toBe(true);
    }
    for (const [parts, [cols, rows]] of Object.entries(GRIDS)) expect(cols * rows).toBe(Number(parts));
  });
  it('simplifies', () => expect([simplest({ above: 6, below: 8 }), simplest({ above: 5, below: 12 })]).toEqual([{ above: 3, below: 4 }, { above: 5, below: 12 }]));
});

describe('words', () => {
  const say = (lang: Lang): Locale['t'] => (text, values) => fillText(typeof text === 'string' ? text : ((text as unknown as Record<Lang, string>)[lang] ?? ''), values);
  const words = (lang: Lang, above: number, below: number) => fractionWords(say(lang), { above, below });
  it.each([
    [1, 2, 'one half', 'un demi', 'نِصْف'],
    [3, 2, 'three halves', 'trois demis', 'ثَلَاثَةُ أَنْصَاف'],
    [1, 3, 'one third', 'un tiers', 'ثُلُث'],
    [2, 3, 'two thirds', 'deux tiers', 'ثُلُثَان'],
    [3, 4, 'three quarters', 'trois quarts', 'ثَلَاثَةُ أَرْبَاع'],
    [2, 5, 'two fifths', 'deux cinquièmes', 'خُمُسَان'],
    [5, 6, 'five sixths', 'cinq sixièmes', 'خَمْسَةُ أَسْدَاس'],
    [3, 7, 'three sevenths', 'trois septièmes', 'ثَلَاثَةُ أَسْبَاع'],
    [7, 8, 'seven eighths', 'sept huitièmes', 'سَبْعَةُ أَثْمَان'],
    [11, 8, 'eleven eighths', 'onze huitièmes', 'أَحَدَ عَشَرَ ثُمُنًا'],
    [4, 9, 'four ninths', 'quatre neuvièmes', 'أَرْبَعَةُ أَتْسَاع'],
    [9, 10, 'nine tenths', 'neuf dixièmes', 'تِسْعَةُ أَعْشَار'],
    [10, 11, 'ten elevenths', 'dix onzièmes', 'عَشَرَةُ أَجْزَاءٍ مِنْ أَحَدَ عَشَر'],
    [5, 12, 'five twelfths', 'cinq douzièmes', 'خَمْسَةُ أَجْزَاءٍ مِنِ اثْنَيْ عَشَر'],
    [11, 12, 'eleven twelfths', 'onze douzièmes', 'أَحَدَ عَشَرَ جُزْءًا مِنِ اثْنَيْ عَشَر'],
  ])('%i/%i', (above, below, en, fr, ar) => expect([words('en', above, below), words('fr', above, below), words('ar', above, below)]).toEqual([en, fr, ar]));
  it('exist for every fraction of the game, each with a name of its own and all vowel marks', () => {
    for (const lang of ['en', 'fr', 'ar'] as const) {
      const all = Array.from({ length: 11 }, (_, i) => i + 2).flatMap((below) => Array.from({ length: 15 }, (_, i) => words(lang, i + 1, below)));
      expect(new Set(all).size).toBe(all.length);
      expect(all.filter((name) => /undefined|\{|^\s|\s$/.test(name))).toEqual([]);
      if (lang === 'ar') expect(all.flatMap((name) => [...unvowelledWords(name), ...ordersIn(name)])).toEqual([]);
    }
  });
  it('read numbers with tenths', () => {
    expect([4, 14, 30, 25].map((tenths) => tenthsWords(say('en'), tenths))).toEqual(['zero point four', 'one point four', 'three', 'two point five']);
    expect([4, 14, 21].map((tenths) => tenthsWords(say('fr'), tenths))).toEqual(['zéro virgule quatre', 'un virgule quatre', 'deux virgule un']);
    expect([4, 14, 22, 31].map((tenths) => tenthsWords(say('ar'), tenths))).toEqual(['أَرْبَعَةُ أَعْشَار', 'وَاحِدٌ وَأَرْبَعَةُ أَعْشَار', 'اِثْنَانِ وَعُشُرَان', 'ثَلَاثَةٌ وَعُشُر']);
  });
  it('write numbers with the sign of the language', () => {
    const arabic = (value: number) => String(value).replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
    expect(writeTenths({ lang: 'en', numerals: 'western', n: String }, 14)).toBe('1.4');
    expect(writeTenths({ lang: 'fr', numerals: 'western', n: String }, 7)).toBe('0,7');
    expect(writeTenths({ lang: 'ar', numerals: 'arabic', n: arabic }, 14)).toBe('١٫٤');
    expect(writeTenths({ lang: 'en', numerals: 'western', n: String }, 30)).toBe('3.0');
  });
});

describe('the slices of a sum', () => {
  const sums = (['plus', 'minus'] as const).flatMap((sign) => Array.from({ length: 60 * 60 }, (_, i) => ({ sign, a: i % 60, b: Math.floor(i / 60) })))
    .filter(({ sign, a, b }) => b > 0 && a > 0 && (sign === 'plus' ? a + b <= 60 : b <= a));
  it('end with the answer, and nothing gets lost on the way', () => {
    for (const { sign, a, b } of sums) {
      const steps = stepsOf({ sign, a, b } as SumRound);
      const total = sign === 'plus' ? a + b : a;
      for (const { main, other } of steps) if (tenthsIn(main) + tenthsIn(other) !== total) throw new Error(`${a} ${sign} ${b} loses a slice`);
      expect(tenthsIn(steps.at(-1)!.main)).toBe(sign === 'plus' ? a + b : a - b);
      expect(tenthsIn(steps.at(-1)!.other)).toBe(sign === 'plus' ? 0 : b);
    }
  });
  it('never lie on more than ten places, and a bar always has ten', () => {
    for (const { sign, a, b } of sums) for (const { main, other } of stepsOf({ sign, a, b } as SumRound)) {
      if ([main, other].some(({ wholes, loose }) => loose.length > 10 || wholes.some((bar) => bar.length !== 10))) throw new Error(`${a} ${sign} ${b}`);
    }
  });
  it('fit on a phone in every round', () => {
    every<SumRound>({ mode: 'tenths-both' }, (round) => {
      const steps = stepsOf(round);
      expect(rowsOf(steps.map(({ main }) => main)) + rowsOf(steps.map(({ other }) => other))).toBeLessThanOrEqual(8);
    });
  });
});
