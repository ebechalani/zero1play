import { createRng, EMPTY_CATALOG, zResource, type Difficulty, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { CATALOG } from '@zero1/content';
import { unvowelledWords } from '@zero1/i18n/vowels.ts';
import { describe, expect, it } from 'vitest';
import { matchWords, type WordsConfig, type WordsRound } from './logic.ts';
import { PAPER, S } from './strings.ts';

const time = '2026-01-01T00:00:00.000Z';
const thing = (id: string, en: string, fr: string, ar: string, extra: Partial<Resource> = {}): Resource =>
  zResource.parse({
    id, version: 1, kind: 'object', name: { en, fr, ar }, category: 'transport',
    image: { hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 10 }, createdAt: time, updatedAt: time, ...extra,
  });
const STREET = [
  thing('car', 'car', 'voiture', 'سَيَّارَة'),
  thing('ambulance', 'ambulance', 'ambulance', 'سَيَّارَةُ إِسْعَاف'),
  thing('fire-truck', 'fire truck', 'camion de pompiers', 'سَيَّارَةُ إِطْفَاء'),
  thing('truck', 'truck', 'camion', 'شَاحِنَة'),
  thing('bus', 'bus', 'bus', 'حَافِلَة'),
  thing('boat', 'boat', 'bateau', 'قَارِب'),
];
/** Nothing here has anything to do with the others. */
const TOYS = ['ball', 'kite', 'drum', 'robot', 'doll', 'puzzle', 'yoyo'].map((name) => thing(name, name, name, name));
const context = (resources: Resource[], lang: Lang = 'en', difficulty: Difficulty = 1, seed = 1): PlanContext => ({
  lang, numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: (id) => resources.find((one) => one.id === id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const MODES = ['picture-to-word', 'word-to-picture', 'connect'] as const;
const LANGS = ['en', 'fr', 'ar'] as const;
const make = (resources: Resource[], mode: WordsConfig['mode'] = 'picture-to-word') => matchWords.createConfig({ resources, catalog: EMPTY_CATALOG, preset: { mode } });
const errorsOf = (config: WordsConfig, ctx: PlanContext) => matchWords.validate(config, ctx).filter(({ level }) => level === 'error');
/** What lies on the table together in a round. */
const together = (round: WordsRound) => (round.mode === 'connect' ? round.pictureIds : round.choiceIds);

describe('match-words: what a teacher is told', () => {
  it('is only called ready when there is something to choose from', () => {
    const twins = [thing('orange', 'orange', 'orange', 'بُرْتُقَالَة'), thing('paint', 'Orange', 'orange', 'بُرْتُقَالِيّ')];
    for (const mode of MODES) {
      for (const lang of LANGS) {
        const [config, ctx] = [make(twins, mode), context(twins, lang)];
        expect(errorsOf(config, ctx).length === 0, `${mode}, ${lang}`).toBe(matchWords.plan(config, ctx).length > 0);
      }
    }
  });

  it('says it when there are fewer pictures than choices', () => {
    const three = STREET.slice(3);
    const messages = (mode: WordsConfig['mode'], difficulty: Difficulty) => matchWords.validate(make(three, mode), context(three, 'en', difficulty)).map(({ level, message }) => `${level}: ${message.en}`);
    expect(messages('picture-to-word', 2)).toEqual([]);
    expect(messages('word-to-picture', 3)).toEqual([expect.stringMatching(/^warning: .*\b3\b.*\b4\b/)]);
    expect(messages('connect', 1)).toEqual([]);
    expect(messages('connect', 2)).toEqual([expect.stringMatching(/^warning: .*\b3\b.*\b4\b/)]);
  });

  it('has settings that do what they say', () => {
    for (const mode of MODES) {
      const shown = matchWords.settings.filter((spec) => spec.level && spec.id !== 'rounds' && (spec.visible?.(make(TOYS, mode)) ?? true));
      expect(shown, mode).toHaveLength(1);
      const [spec] = shown;
      if (spec.type !== 'number') throw new Error('not a number');
      for (let wanted = spec.min; wanted <= spec.max; wanted++) {
        const config = matchWords.schema.parse(spec.set(make(TOYS, mode), wanted, 2));
        expect(spec.get(config, 2)).toBe(wanted);
        for (const round of matchWords.plan(config, context(TOYS, 'en', 2))) expect(together(round), `${mode}, ${wanted}`).toHaveLength(wanted);
      }
    }
  });

  it('makes activities from templates that ask the same thing', () => {
    const { ideas } = matchWords.suggest({ resources: STREET, catalog: CATALOG, lang: 'en' });
    for (const idea of ideas) expect(CATALOG.templates.find(({ id }) => id === idea.templateId)?.preset, idea.id).toMatchObject({ mode: idea.config.mode });
  });
});

describe('match-words: fair questions', () => {
  /** A fire truck is a truck, and in Arabic an ambulance is a car as well. */
  const UNFAIR: Record<Lang, string[][]> = {
    en: [['truck', 'fire-truck']],
    fr: [['truck', 'fire-truck']],
    ar: [['car', 'ambulance'], ['car', 'fire-truck']],
  };
  it.each(LANGS)('has never two right answers, %s', (lang) => {
    for (const mode of MODES) {
      for (const difficulty of [1, 2] as const) {
        for (let seed = 1; seed <= 40; seed++) {
          for (const round of matchWords.plan(make(STREET, mode), context(STREET, lang, difficulty, seed))) {
            for (const pair of UNFAIR[lang]) {
              const isAsked = round.mode === 'connect' || pair.includes(round.targetId);
              expect(isAsked && pair.every((id) => together(round).includes(id)), `${mode}, level ${difficulty}, seed ${seed}: ${together(round).join()}`).toBe(false);
            }
          }
        }
      }
    }
  });
  it('would rather ask them than nothing', () => {
    const two = [STREET[0], STREET[1]];
    for (const mode of MODES) for (const round of matchWords.plan(make(two, mode), context(two, 'ar'))) expect(together(round)).toHaveLength(2);
  });
  it('still sets six and sixteen side by side, which have to be read to the end', () => {
    const numbers = [thing('n6', 'six', 'six', 'سِتَّة', { kind: 'number' }), thing('n16', 'sixteen', 'seize', 'سِتَّةَ عَشَر', { kind: 'number' })];
    const many = [...numbers, ...STREET];
    const rounds = Array.from({ length: 40 }, (_, seed) => matchWords.plan(make(many), context(many, 'ar', 2, seed + 1))).flat();
    expect(rounds.some((round) => round.mode !== 'connect' && round.targetId === 'n6' && round.choiceIds.includes('n16'))).toBe(true);
  });
});

describe('match-words: words for children', () => {
  const texts = [...MODES.map((mode) => matchWords.instructions(make(STREET, mode)).ar!), ...[...Object.values(S), ...Object.values(PAPER)].map(({ ar }) => ar)];
  it('carry all vowel marks', () => expect(texts.flatMap(unvowelledWords)).toEqual([]));
  it('tell one child what to do, like a school book', () => {
    // Only the comfort after a mistake says "let us", in all three languages and in every game.
    expect(texts.filter((text) => text !== S.lookAgain.ar && /(^|\s)لِن/.test(text))).toEqual([]);
  });
});
