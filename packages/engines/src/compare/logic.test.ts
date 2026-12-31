import { createRng, EMPTY_CATALOG, type Difficulty, type Lang, type PlanContext } from '@zero1/core';
import { unvowelledWords } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { doorOf, type EvenRound } from './crowds.ts';
import type { MoreRound } from './groups.ts';
import { arrangeCrowd, arrangeGroups, pairUp, roomForDoors, roomForGroups, roomForSign, type Arrangement } from './layout.ts';
import { lineAround, marksOf } from './line.ts';
import { compare, type CompareConfig } from './logic.ts';
import { hundredths, relationOf, resultOf, type SignRound, type Value } from './sides.ts';
import { numberWord, smooth } from './words.ts';

const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1);
const PICTURES = ['cow', 'duck', 'bee', 'pear', 'ball'];
const context = (difficulty: Difficulty, seed: number, rounds: number | null = null): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => ({ id }) as never,
  rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const configOf = (preset: object): CompareConfig => compare.schema.parse({ items: PICTURES, ...preset });
const plan = <Round>(preset: object, level: Difficulty, seed: number, rounds: number | null = null) => compare.plan(configOf(preset), context(level, seed, rounds)) as Round[];
const share = <T>(list: readonly T[], fits: (each: T) => boolean) => list.filter(fits).length / list.length;
const everywhere = (level: object) => ({ levels: { 1: level, 2: level, 3: level } });

describe('more or fewer', () => {
  const all = LEVELS.flatMap((level) => SEEDS.flatMap((seed) => plan<MoreRound>({ mode: 'more' }, level, seed).map((round) => ({ level, round }))));

  it('has one right answer, and it follows from the numbers alone', () => {
    for (const { round } of all) {
      const { left, right, ask, answer, hasSame } = round;
      const difference = left.count - right.count;
      expect(answer).toBe(difference === 0 ? 'same' : (difference > 0) === (ask === 'more') ? 'left' : 'right');
      if (answer === 'same') expect(hasSame).toBe(true);
    }
  });
  it('stays inside the level, and level 3 has more than ten in tens', () => {
    for (const { level, round } of all) {
      for (const { count } of [round.left, round.right]) {
        expect(count).toBeGreaterThanOrEqual([1, 3, 11][level - 1]);
        expect(count).toBeLessThanOrEqual([5, 10, 30][level - 1]);
      }
      expect(round.isInTens).toBe(level === 3);
    }
  });
  it('cannot be solved by looking at how big the things are, or where the answer was', () => {
    const unequal = all.map(({ round }) => round).filter(({ left, right }) => left.count !== right.count && left.look !== right.look);
    const bigIsMore = share(unequal, ({ left, right }) => (left.look === 'big') === (left.count > right.count));
    expect(bigIsMore).toBeGreaterThan(0.44);
    expect(bigIsMore).toBeLessThan(0.56);
    const isLeft = share(unequal, ({ answer }) => answer === 'left');
    expect(isLeft).toBeGreaterThan(0.44);
    expect(isLeft).toBeLessThan(0.56);
  });
  it('is a draw now and then where that is allowed, and never at first', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        const rounds = plan<MoreRound>({ mode: 'more' }, level, seed);
        expect(rounds[0].answer).not.toBe('same');
        expect(rounds.filter(({ answer }) => answer === 'same')).toHaveLength(level === 1 ? 0 : 2);
      }
    }
  });
  it('asks for more, for fewer, and for both in turn', () => {
    expect(new Set(all.filter(({ level }) => level === 1).map(({ round }) => round.ask))).toEqual(new Set(['more']));
    expect(new Set(all.filter(({ level }) => level === 2).map(({ round }) => round.ask))).toEqual(new Set(['less']));
    expect(share(all.filter(({ level }) => level === 3), ({ round }) => round.ask === 'more')).toBe(0.5);
  });
  it('shows two different things when there are two pictures, and balls without any', () => {
    for (const { round } of all) expect(round.left.pictureId).not.toBe(round.right.pictureId);
    expect(plan<MoreRound>({ items: [] }, 1, 1)[0].left.pictureId).toBeNull();
  });
  it('gets along with every setting', () => {
    for (let most = 4; most <= 30; most++) {
      for (const rounds of [1, 2, 20]) {
        for (const { left, right } of plan<MoreRound>(everywhere({ most, ask: 'both', same: true }), 1, most, rounds)) {
          expect(Math.min(left.count, right.count)).toBeGreaterThan(0);
          expect(Math.max(left.count, right.count)).toBeLessThanOrEqual(most);
        }
      }
    }
  });
});

describe('the sign', () => {
  const values = ({ left, right }: SignRound) => [left, right];
  const isSound = ({ value, sum }: Value) => {
    expect(Number.isInteger(value) && value >= 0).toBe(true);
    if (!sum) return;
    expect(resultOf(sum)).toBe(value);
    expect(Math.min(sum.a, sum.b)).toBeGreaterThan(0);
    expect(Math.max(sum.a, value)).toBeLessThanOrEqual(50);
    if (sum.sign === 'times') expect(Math.max(sum.a, sum.b)).toBeLessThanOrEqual(10);
  };

  it.each(LEVELS)('is right, and each of the three comes about equally often, at level %i', (level) => {
    const rounds = SEEDS.flatMap((seed) => plan<SignRound>({ mode: 'sign' }, level, seed));
    for (const round of rounds) {
      expect(relationOf(round.left, round.right)).toBe(round.answer);
      values(round).forEach(isSound);
      for (const { value } of values(round)) expect(value).toBeLessThanOrEqual([10, 100, 1000][level - 1]);
      expect(round.hasDots).toBe(level === 1);
    }
    for (const sign of ['less', 'equal', 'greater']) {
      const often = share(rounds, ({ answer }) => answer === sign);
      expect(often).toBeGreaterThan(0.28);
      expect(often).toBeLessThan(0.39);
    }
  });
  it('compares numbers first and then sums, on one side and on both, and never the same sum twice', () => {
    for (const seed of SEEDS) {
      const rounds = plan<SignRound>({ mode: 'sign' }, 3, seed);
      expect(rounds.map((round) => values(round).filter(({ sum }) => sum).length)).toEqual([0, 0, 0, 0, 1, 1, 2, 2]);
      for (const { left, right } of rounds) if (left.sum && right.sum) expect(left.sum).not.toEqual(right.sum);
    }
  });
  it.each([['plus'], ['minus'], ['times']])('makes sums with %s alone', (sign) => {
    for (const seed of SEEDS) {
      for (const round of plan<SignRound>({ mode: 'sign', signs: [sign], ...everywhere({ kinds: ['sums'] }) }, 1, seed)) {
        values(round).forEach(isSound);
        expect(relationOf(round.left, round.right)).toBe(round.answer);
        for (const { sum } of values(round)) if (sum) expect(sum.sign).toBe(sign);
      }
    }
  });
  it('compares decimal numbers, of which the longer one is not always the bigger one', () => {
    const rounds = SEEDS.flatMap((seed) => plan<SignRound>({ mode: 'sign', ...everywhere({ kinds: ['decimals'] }) }, 3, seed));
    for (const round of rounds) {
      expect(relationOf(round.left, round.right)).toBe(round.answer);
      for (const value of values(round)) expect(hundredths(value)).toBeGreaterThan(0);
      if (round.answer === 'equal') expect(round.left.per).not.toBe(round.right.per);
    }
    const mixed = rounds.filter(({ left, right, answer }) => left.per !== right.per && answer !== 'equal');
    const longIsMore = share(mixed, ({ left, answer }) => (left.per === 100) === (answer === 'greater'));
    expect(longIsMore).toBeGreaterThan(0.25);
    expect(longIsMore).toBeLessThan(0.6);
  });
});

describe('even or odd', () => {
  it('sends about half of the numbers through each door, and none twice', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        for (const { numbers, hasThings, pictureIds } of plan<EvenRound>({ mode: 'even' }, level, seed)) {
          expect(numbers).toHaveLength([4, 6, 8][level - 1]);
          expect(new Set(numbers).size).toBe(numbers.length);
          expect(numbers.filter((number) => doorOf(number) === 'even')).toHaveLength(numbers.length / 2);
          for (const number of numbers) {
            expect(number).toBeGreaterThan(0);
            expect(number).toBeLessThan([11, 100, 1000][level - 1]);
          }
          expect(hasThings).toBe(level === 1);
          expect(pictureIds).toHaveLength(numbers.length);
        }
      }
    }
  });
  it('gets along with every setting', () => {
    for (const max of [10, 20, 100, 1000]) {
      for (let numbers = 2; numbers <= 8; numbers++) {
        for (const round of plan<EvenRound>({ mode: 'even', ...everywhere({ max, numbers }) }, 1, numbers, 20)) {
          expect(new Set(round.numbers).size).toBe(numbers);
          expect(Math.max(...round.numbers)).toBeLessThanOrEqual(max);
        }
      }
    }
  });
});

describe('numbers in words', () => {
  const say = (lang: Lang, ...numbers: number[]) => numbers.map((number) => numberWord(number, lang));

  it('speaks English and French', () => {
    expect(say('en', 0, 12, 40, 47, 100, 105, 374, 1000)).toEqual(['zero', 'twelve', 'forty', 'forty-seven', 'one hundred', 'one hundred and five', 'three hundred and seventy-four', 'one thousand']);
    expect(say('fr', 21, 70, 71, 77, 80, 81, 91, 99)).toEqual(['vingt et un', 'soixante-dix', 'soixante et onze', 'soixante-dix-sept', 'quatre-vingts', 'quatre-vingt-un', 'quatre-vingt-onze', 'quatre-vingt-dix-neuf']);
    expect(say('fr', 100, 101, 200, 201, 280, 999, 1000)).toEqual(['cent', 'cent un', 'deux cents', 'deux cent un', 'deux cent quatre-vingts', 'neuf cent quatre-vingt-dix-neuf', 'mille']);
  });
  it('gives Arabic numbers the ending that their place in the sentence asks for', () => {
    const than = (a: number, b: number) => smooth(`${numberWord(a, 'ar', 'subject', false)} أَكْبَرُ مِنْ ${numberWord(b, 'ar', 'after-min')}`).normalize('NFC');
    expect(than(5, 3)).toBe('خَمْسَةٌ أَكْبَرُ مِنْ ثَلَاثَة'.normalize('NFC'));
    expect(than(12, 2)).toBe('اِثْنَا عَشَرَ أَكْبَرُ مِنِ اثْنَيْن'.normalize('NFC'));
    expect(than(47, 20)).toBe('سَبْعَةٌ وَأَرْبَعُونَ أَكْبَرُ مِنْ عِشْرِين'.normalize('NFC'));
    expect(than(222, 101)).toBe('مِئَتَانِ وَاثْنَانِ وَعِشْرُونَ أَكْبَرُ مِنْ مِئَةٍ وَوَاحِد'.normalize('NFC'));
    expect(than(1000, 800)).toBe('أَلْفٌ أَكْبَرُ مِنْ ثَمَانِمِئَة'.normalize('NFC'));
    expect(numberWord(21, 'ar', 'object').normalize('NFC')).toBe('وَاحِدًا وَعِشْرِين'.normalize('NFC'));
  });
  it('has all vowel marks in every Arabic number', () => {
    for (let n = 0; n <= 1000; n++)
      for (const role of ['subject', 'after-min', 'object'] as const)
        for (const isLast of [true, false]) expect(unvowelledWords(numberWord(n, 'ar', role, isLast)), String(n)).toEqual([]);
  });
});

describe('room for everything', () => {
  /** The smallest stages of phones, tablets, and a big board. */
  const STAGES = [[340, 380], [560, 250], [370, 600], [620, 300], [760, 640], [1100, 620], [1500, 900]];

  it.each(STAGES)('fits on a stage of %i x %i', (width, height) => {
    const groups = roomForGroups(width, height);
    const across = 2 * groups.side.width + groups.gap + (groups.isWide ? groups.middle.width + groups.gap : 0);
    expect(across).toBeLessThanOrEqual(width + 0.01);
    expect(groups.band + groups.gap + groups.side.height + (groups.isWide ? 0 : groups.gap + groups.middle.height)).toBeLessThanOrEqual(height + 0.01);

    const sign = roomForSign(width, height);
    expect(2 * sign.card.width + 2 * sign.gap + sign.mouth).toBeLessThanOrEqual(width + 0.01);
    expect(sign.band + sign.card.height + sign.button + 3 * sign.gap).toBeLessThanOrEqual(height + 0.01);
    expect(sign.card.width).toBeGreaterThan(100);
    expect(sign.button).toBeGreaterThanOrEqual(62);

    const doors = roomForDoors(width, height);
    expect(2 * doors.side.width + (doors.isWide ? doors.middle.width : 0)).toBeLessThanOrEqual(width);
    expect(doors.side.width).toBeGreaterThan(78);
    expect(doors.middle.height).toBeGreaterThan(90);
  });
  it('lays things out so that none touches another or sticks out', () => {
    const apart = ({ spots, size }: Pick<Arrangement, 'spots' | 'size'>, width: number, height: number) => {
      for (const [i, a] of spots.entries()) {
        expect(Math.min(a.x, a.y, width - a.x, height - a.y)).toBeGreaterThanOrEqual(size / 2 - 0.5);
        for (const b of spots.slice(i + 1)) expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThanOrEqual(size - 0.01);
      }
    };
    for (const [width, height] of [[120, 180], [330, 300], [420, 170]]) {
      for (const level of LEVELS) {
        for (const seed of SEEDS.slice(0, 30)) {
          for (const round of plan<MoreRound>({ mode: 'more' }, level, seed)) for (const group of arrangeGroups(round, width, height)) apart(group, width, height);
        }
      }
      for (let count = 1; count <= 20; count++) {
        const { size, anywhere, inPairs } = arrangeCrowd(count, width, height, count);
        apart({ size, spots: anywhere }, width, height);
        apart({ size, spots: inPairs }, width, height);
        expect(size).toBeGreaterThan(18);
      }
    }
  });
  it('gives everybody in the smaller group a partner of their own', () => {
    for (const seed of SEEDS) {
      for (const round of plan<MoreRound>({ mode: 'more' }, 2, seed)) {
        const [a, b] = arrangeGroups(round, 300, 300);
        const pairs = pairUp(a.spots, b.spots);
        expect(pairs).toHaveLength(Math.min(round.left.count, round.right.count));
        for (const side of [0, 1]) expect(new Set(pairs.map((pair) => pair[side])).size).toBe(pairs.length);
      }
    }
  });
  it('shows both numbers on a line with at most ten steps', () => {
    for (const kinds of [['numbers'], ['sums'], ['decimals']]) {
      for (const seed of SEEDS) {
        for (const { left, right } of plan<SignRound>({ mode: 'sign', ...everywhere({ kinds, max: 1000 }) }, 1, seed)) {
          const line = lineAround(left, right);
          for (const value of [left, right].map(hundredths)) {
            expect(value).toBeGreaterThanOrEqual(line.from);
            expect(value).toBeLessThanOrEqual(line.to);
          }
          expect(marksOf(line).length).toBeLessThanOrEqual(11);
          expect(marksOf(line).length).toBeGreaterThanOrEqual(3);
          expect(line.to).toBeLessThanOrEqual(Math.max(1000, 1.5 * Math.max(hundredths(left), hundredths(right)) + 200));
        }
      }
    }
  });
});
