import { describe, expect, it } from 'vitest';
import { createRng, zActivity, zResource, type Difficulty, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { trace, type TraceConfig } from './logic.ts';
import { signOf } from './sign.ts';
import { ARABIC, LETTERS } from './signs.ts';

const time = '2026-01-01T00:00:00.000Z';
const thing = (id: string, en: string, fr: string, ar: string): [string, Resource] => [
  id,
  zResource.parse({ id, version: 1, kind: 'object', name: { en, fr, ar }, category: 'things', image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0').slice(0, 64), mime: 'image/svg+xml', bytes: 1 }, createdAt: time, updatedAt: time }),
];
const LIBRARY = new Map([
  thing('egg', 'egg', 'œuf', 'بَيْضَة'), thing('elephant', 'elephant', 'éléphant', 'فِيل'), thing('fish', 'fish', 'poisson', 'سَمَكَة'), thing('sun', 'sun', 'soleil', 'شَمْس'),
  thing('bee', 'bee', 'abeille', 'نَحْلَة'), thing('flower', 'flower', 'fleur', 'زَهْرَة'), thing('snail', 'snail', 'escargot', 'حَلَزُون'), thing('boat', 'boat', 'bateau', 'قَارِب'), thing('lighthouse', 'lighthouse', 'phare', 'مَنَارَة'),
]);
const RULES = zActivity.shape.rules.parse(undefined);
const plan = (config: Record<string, unknown>, { lang = 'en', difficulty = 1, seed = 1, rules = {}, numerals = 'western' }: { lang?: Lang; difficulty?: Difficulty; seed?: number; rules?: object; numerals?: 'western' | 'arabic' } = {}) => {
  const ctx = { lang, difficulty, numerals, rng: createRng(seed), rules: { ...RULES, ...rules }, resource: (id: string) => LIBRARY.get(id) } as unknown as PlanContext;
  return trace.plan(trace.schema.parse(config) as TraceConfig, ctx);
};
const LEVELS: Difficulty[] = [1, 2, 3];
const signsOf = (...args: Parameters<typeof plan>) => plan(...args).map(({ sign }) => sign);

describe('rounds', () => {
  it('only holds signs that have strokes', () => {
    for (const mode of ['lines', 'shapes', 'letters', 'digits']) {
      for (const lang of ['en', 'fr', 'ar'] as const) {
        for (const difficulty of LEVELS) {
          const rounds = plan({ mode, letterCase: 'both', accents: true }, { lang, difficulty, rules: { rounds: 120 }, numerals: 'arabic' });
          expect(rounds).toHaveLength(120);
          for (const round of rounds) expect(signOf(round).tracks.length, `${round.alphabet} ${round.sign}`).toBeGreaterThan(0);
        }
      }
    }
  });
  it('follows the language and the numerals of the child', () => {
    expect(new Set(signsOf({ mode: 'letters' }, { rules: { rounds: 26 } }))).toEqual(new Set(LETTERS));
    expect(new Set(signsOf({ mode: 'letters' }, { lang: 'ar', rules: { rounds: 28 } }))).toEqual(new Set(ARABIC));
    expect(plan({ mode: 'digits' }, { lang: 'ar', numerals: 'arabic' })[0].alphabet).toBe('arabic-digits');
    expect(plan({ mode: 'digits' }, { lang: 'fr', numerals: 'arabic' })[0].alphabet).toBe('digits');
  });
  it('uses exactly the letters that a teacher has chosen', () => {
    expect(new Set(signsOf({ latin: ['b', 'd'] }, { rules: { rounds: 10 } }))).toEqual(new Set(['b', 'd']));
    expect(new Set(signsOf({ arabic: ['sin'] }, { lang: 'ar' }))).toEqual(new Set(['sin']));
    expect(new Set(signsOf({ latin: ['b'], letterCase: 'both' }))).toEqual(new Set(['b', 'B']));
  });
  it('writes Arabic letters as inside a word only at level 3', () => {
    for (const difficulty of LEVELS) expect(plan({}, { lang: 'ar', difficulty, rules: { rounds: 60 } }).some(({ form }) => form !== undefined)).toBe(difficulty === 3);
  });
  it('has accents only in French, and only as small letters', () => {
    const config = { accents: true, letterCase: 'both' };
    expect(signsOf(config, { lang: 'fr', rules: { rounds: 56 } })).toContain('ç');
    expect(signsOf(config, { lang: 'en', rules: { rounds: 52 } })).not.toContain('ç');
    expect(signsOf({ ...config, letterCase: 'capitals' }, { lang: 'fr', rules: { rounds: 26 } }).every((sign) => /^[A-Z]$/.test(sign))).toBe(true);
  });
  it('never asks twice for the same sign while there are others', () => {
    for (let seed = 0; seed < 40; seed++) {
      for (const difficulty of LEVELS) {
        const rounds = plan({ mode: 'letters' }, { seed, difficulty });
        expect(new Set(rounds.map(({ sign }) => sign)).size).toBe(rounds.length);
      }
    }
  });
});

describe('pictures', () => {
  it('begin with the letter that was written', () => {
    const items = ['egg', 'elephant', 'fish', 'sun'];
    const pictureFor = (lang: Lang, config: Record<string, unknown>) => plan({ items, ...config }, { lang, rules: { rounds: 1 } })[0].pictureIds;
    expect(pictureFor('en', { latin: ['s'] })).toEqual(['sun']);
    expect(pictureFor('fr', { latin: ['s'] })).toEqual(['sun']);
    expect(pictureFor('fr', { latin: ['p'] })).toEqual(['fish']);
    // An elephant begins with é in French, and an egg with œ.
    expect(pictureFor('fr', { latin: ['e'] })).toEqual([]);
    expect(pictureFor('en', { latin: ['e'], letterCase: 'capitals' })[0]).toMatch(/^e/);
    expect(pictureFor('ar', { arabic: ['shin'] })).toEqual(['sun']);
    expect(pictureFor('en', { latin: ['q'] })).toEqual([]);
  });
  it('stay with their partner on the ways, also when one of them is missing', () => {
    const items = ['bee', 'flower', 'snail', 'no-such-picture', 'boat', 'lighthouse'];
    const pairs = new Set(plan({ mode: 'lines', items }, { rules: { rounds: 12 } }).map(({ pictureIds }) => pictureIds.join(' ')));
    expect(pairs).toEqual(new Set(['bee flower', 'boat lighthouse']));
  });
});

describe('words', () => {
  it('fit what lies there: a groove, or an empty sheet with a model beside it', () => {
    const say = (mode: string, difficulty: Difficulty) => trace.instructions(trace.schema.parse({ mode }) as TraceConfig, difficulty).en ?? '';
    for (const mode of ['shapes', 'letters', 'digits']) expect([1, 2, 3].map((level) => say(mode, level as Difficulty).includes('yourself'))).toEqual([false, false, true]);
    expect(say('lines', 3)).toBe(say('lines', 1));
  });
  it('tell a teacher when a picture cannot appear', () => {
    const warnings = (config: Record<string, unknown>, lang: Lang = 'en') => {
      const ctx = { lang, difficulty: 1, numerals: 'western', rng: createRng(1), rules: RULES, resource: (id: string) => LIBRARY.get(id) } as unknown as PlanContext;
      return trace.validate(trace.schema.parse(config) as TraceConfig, ctx).length;
    };
    expect(warnings({ items: ['sun'], latin: ['b'] })).toBe(1);
    expect(warnings({ items: ['sun', 'bee'], latin: ['b'] })).toBe(0);
    expect(warnings({ latin: ['b'] })).toBe(0);
    expect(warnings({ mode: 'lines', items: ['bee', 'flower', 'snail'] })).toBe(1);
  });
});
