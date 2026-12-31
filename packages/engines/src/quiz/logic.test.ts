import { createRng, LANGS, zResource, type Difficulty, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { ordersIn, unvowelledWords } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { askOf, wordsOf } from './ask.ts';
import { CLASSES, placesOf, SIGN_OF, usualClasses } from './classes.ts';
import { problemsIn, questionsIn, readLine } from './lines.ts';
import { quiz, zQuizConfig, type QuizRound } from './logic.ts';
import { ORDER_OF_TOPICS, TOPICS, WORLD_ANSWERS, type GrammarRound, type OwnRound, type SpotRound, type WorldRound } from './plan.ts';
import { SENTENCES } from './sentences.ts';
import { CLASS_WORDS } from './strings.ts';
import { WORLD } from './world/index.ts';

const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const time = '2026-01-01T00:00:00.000Z';
const NAMES = ['cow', 'hen', 'goat', 'fish', 'whale', 'crab', 'milk', 'egg', 'truck', 'fire truck', 'elephant', 'strawberry', 'banana', 'bee', 'bear', 'horse', 'house', 'hat', 'cat', 'key', 'a very long name that nobody reads'];
const pictures = new Map<string, Resource>(
  NAMES.map((name, i) => {
    const id = name.replaceAll(' ', '-');
    return [id, zResource.parse({ id, version: 1, kind: 'object', name: { en: name, fr: `le ${name}`, ar: name }, category: 'things', image: { hash: String(i).padStart(64, '0'), mime: 'image/svg+xml', bytes: 10 }, createdAt: time, updatedAt: time })];
  }),
);
const context = (seed: number, difficulty: Difficulty = 1, lang: Lang = 'en', rules: Partial<PlanContext['rules']> = {}): PlanContext => ({
  lang, difficulty, numerals: 'western', rng: createRng(seed), catalog: {} as never, resource: (id) => pictures.get(id),
  rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...rules },
});
const play = <Round extends QuizRound>(config: Record<string, unknown>, ctx: PlanContext) => quiz.plan(zQuizConfig.parse(config), ctx) as Round[];

describe('the line of a teacher', () => {
  it('is a question, "=", the right answer and others', () => {
    expect(readLine('What is the capital of Lebanon? = Beirut / Paris / Cairo')).toEqual({ question: 'What is the capital of Lebanon?', answers: ['Beirut', 'Paris', 'Cairo'] });
    expect(readLine('7 + 5 = ? = 12/11/13')).toEqual({ question: '7 + 5 = ?', answers: ['12', '11', '13'] });
    expect(readLine('What is half? = 1/2 / 1/4 / 3/4')).toEqual({ question: 'What is half?', answers: ['1/2', '1/4', '3/4'] });
  });
  it('says what is missing, with its number', () => {
    const lines = ['Hello', '= a / b', 'One? = yes', 'Good? = yes / no', 'Many? = a / b / c / d / e / f / g', 'Twice? = Yes / no / yes'];
    expect(lines.map((line) => (typeof readLine(line) === 'string' ? readLine(line) : 'good'))).toEqual(['equals', 'question', 'answers', 'good', 'many', 'twice']);
    expect(questionsIn(lines)).toHaveLength(1);
    expect(problemsIn(lines).map(({ en }) => /Line (\d)/.exec(en!)![1])).toEqual(['1', '2', '3', '5', '6']);
  });
  it('is checked when a game is made, and only a game without any question cannot be played', () => {
    const levels = (own: object, lang: Lang) => quiz.validate(zQuizConfig.parse({ mode: 'own', own }), context(1, 1, lang)).map(({ level }) => level);
    expect(levels({}, 'en')).toEqual(['error']);
    expect(levels({ en: ['Good? = yes / no'] }, 'en')).toEqual([]);
    expect(levels({ en: ['Good? = yes / no', 'Bad'] }, 'en')).toEqual(['warning']);
    expect(levels({ en: ['Good? = yes / no'] }, 'ar')).toEqual(['warning']);
    expect(play<OwnRound>({ mode: 'own', own: { en: ['Good? = yes / no'] } }, context(1, 1, 'ar'))[0].lang).toBe('en');
  });
});

describe('own questions', () => {
  const own = { en: ['A? = 1 / 2 / 3 / 4 / 5 / 6', 'B? = x / y', 'C? = k / l / m'] };
  it('always offer the right answer, and as many others as the level wants', () => {
    for (const level of LEVELS) {
      for (const seed of SEEDS) {
        const rounds = play<OwnRound>({ mode: 'own', own }, context(seed, level));
        expect(rounds.map(({ question }) => question).sort()).toEqual(['A?', 'B?', 'C?']);
        for (const { question, answers, right } of rounds) {
          const written = questionsIn(own.en).find((one) => one.question === question)!.answers;
          expect(answers[right]).toBe(written[0]);
          expect(new Set(answers).size).toBe(answers.length);
          expect(answers).toHaveLength(Math.min(written.length, { 1: 3, 2: 4, 3: 6 }[level]));
        }
      }
    }
  });
  it('keep the order of the teacher when nothing is to be mixed', () => {
    expect(play<OwnRound>({ mode: 'own', own }, context(3, 1, 'en', { shuffle: false, rounds: 4 })).map(({ question }) => question)).toEqual(['A?', 'B?', 'C?', 'A?']);
  });
});

describe('questions about the world', () => {
  it('stand in the order of their topics, eighteen for each level', () => {
    for (const level of LEVELS) expect(WORLD[level].map(({ topic }) => topic)).toEqual(ORDER_OF_TOPICS);
  });
  it('have four different answers and one sentence more, in every language', () => {
    for (const level of LEVELS) {
      WORLD[level].forEach((entry, index) => {
        for (const lang of LANGS) {
          const ask = askOf({ mode: 'world', level, index, order: [0, 1, 2, 3] }, lang);
          expect(problemsIn([entry[lang][0]]), entry[lang][0]).toEqual([]);
          expect(new Set(ask.answers.map(({ text }) => text)).size, entry.en[0]).toBe(WORLD_ANSWERS);
          expect(ask.question.replace(/[؟?]$/, '')).not.toBe(ask.question);
          expect(ask.fact!.length).toBeGreaterThan(10);
          expect(ask.fact!.length).toBeLessThan(110);
        }
        expect(entry.answers?.length ?? 4).toBe(4);
        // At the first level nobody has to read.
        if (level === 1) expect(entry.answers).toBeDefined();
      });
    }
  });
  it('are written well', () => {
    const all = LEVELS.flatMap((level) => WORLD[level]);
    for (const { ar, en, fr } of all) {
      expect([...unvowelledWords(ar.join(' ')), ...ordersIn(ar.join(' '))], ar[0]).toEqual([]);
      expect([...en, ...fr].join(' ')).not.toMatch(/['`"]/);
      expect(fr.join(' '), fr[0]).not.toMatch(/[^\s  ][?!:;]/);
    }
    expect(new Set(all.map(({ en }) => en[0])).size).toBe(all.length);
  });
  it('come once each before one comes again, and only about the chosen topics', () => {
    for (const seed of SEEDS) {
      const rounds = play<WorldRound>({ mode: 'world' }, context(seed, 3, 'en', { rounds: 18 }));
      expect(new Set(rounds.map(({ index }) => index)).size).toBe(18);
      for (const { order } of rounds) {
        expect(order).toContain(0);
        expect(new Set(order).size).toBe(order.length);
        expect(order.length).toBeGreaterThanOrEqual(3);
      }
      const topic = TOPICS[seed % TOPICS.length];
      for (const { index, level } of play<WorldRound>({ mode: 'world', topics: [topic] }, context(seed, 2))) expect(WORLD[level][index].topic).toBe(topic);
    }
  });
});

describe('word classes', () => {
  it('the small table knows every word of every sentence', () => {
    for (const lang of LANGS) {
      for (const level of LEVELS) {
        expect(SENTENCES[lang][level]).toHaveLength(8);
        SENTENCES[lang][level].forEach((_, index) => {
          const words = wordsOf({ lang, level, index });
          for (const ask of CLASSES) {
            const targets = words.filter(({ kind }) => kind === ask).length;
            const place = placesOf(ask, lang, level).find((one) => one.level === level && one.index === index);
            if (lang === 'ar' && level === 3 && ask === 'noun') expect(place).toBeUndefined();
            else expect(place?.targets ?? 0, `${lang} ${level} ${index} ${ask}`).toBe(targets);
            if (place) expect(place.words).toBe(words.length);
          }
        });
      }
    }
  });
  it('gives the same word the same class everywhere', () => {
    for (const lang of LANGS) {
      const known = new Map<string, string | undefined>();
      for (const level of LEVELS) {
        SENTENCES[lang][level].forEach((_, index) => {
          for (const { text, kind } of wordsOf({ lang, level, index })) {
            const word = text.toLowerCase();
            if (known.has(word)) expect(kind, word).toBe(known.get(word));
            known.set(word, kind);
          }
        });
      }
    }
  });
  it('knows articles and pronouns by heart', () => {
    const ARTICLES = { en: ['the', 'a', 'an'], fr: ['le', 'la', 'les', 'un', 'une'], ar: [] };
    const PRONOUNS = { en: ['i', 'she', 'he', 'it', 'we', 'they'], fr: ['je', 'il', 'elle', 'nous', 'ils'], ar: ['هِيَ', 'هُوَ', 'نَحْنُ', 'أَنَا'] };
    for (const lang of LANGS) {
      for (const level of LEVELS) {
        SENTENCES[lang][level].forEach((_, index) => {
          for (const { text, kind } of wordsOf({ lang, level, index })) {
            expect((ARTICLES[lang] as string[]).includes(text.toLowerCase()), text).toBe(kind === 'article');
            expect((PRONOUNS[lang] as string[]).includes(text.toLowerCase()), text).toBe(kind === 'pronoun');
          }
        });
      }
    }
  });
  it('always leaves something to find, and something that is not looked for', () => {
    for (const lang of LANGS) {
      for (const level of LEVELS) {
        for (const seed of SEEDS) {
          const rounds = play<GrammarRound>({ mode: 'grammar' }, context(seed, level, lang));
          expect(new Set(rounds.map(({ ask }) => ask))).toEqual(new Set(usualClasses(lang, level)));
          expect(new Set(rounds.map(({ index }) => index)).size).toBe(rounds.length);
          for (const round of rounds) {
            const kinds = wordsOf(round).map(({ kind }) => kind);
            expect(kinds).toContain(round.ask);
            expect(kinds.some((kind) => kind !== round.ask)).toBe(true);
          }
        }
      }
    }
  });
  it('follows the classes that a teacher chooses, as far as a language has them', () => {
    for (const lang of LANGS) {
      for (const level of LEVELS) {
        for (const ask of CLASSES) {
          const rounds = play<GrammarRound>({ mode: 'grammar', classes: [ask] }, context(5, level, lang));
          expect(rounds.length).toBeGreaterThan(0);
          const has = lang === 'ar' ? !['article', 'adverb'].includes(ask) : ask !== 'particle';
          if (has) expect(new Set(rounds.map((round) => round.ask))).toEqual(new Set([ask]));
        }
      }
    }
    expect(new Set(Object.values(SIGN_OF)).size).toBe(CLASSES.length);
  });
  it('speaks well about them', () => {
    const texts = [...Object.values(CLASS_WORDS).flatMap((words) => Object.values(words)), ...LEVELS.flatMap((level) => SENTENCES.ar[level].map((ar) => ({ en: '', fr: '', ar: ar.replace(/\/[a-z]/g, '') })))];
    expect(texts.flatMap(({ ar }) => [...unvowelledWords(ar!), ...ordersIn(ar!)])).toEqual([]);
  });
});

describe('words seen for a moment', () => {
  const items = [...pictures.keys()];
  it('asks for words that were there and for words that were not, without any doubt', () => {
    for (const level of LEVELS) {
      let [seen, all] = [0, 0];
      for (const seed of SEEDS) {
        const rounds = play<SpotRound>({ mode: 'spot', items }, context(seed, level));
        expect(rounds.length).toBeGreaterThan(0);
        for (const { wordIds, asks, ms } of rounds) {
          expect(wordIds).toHaveLength({ 1: 4, 2: 7, 3: 10 }[level]);
          expect(new Set(wordIds).size).toBe(wordIds.length);
          expect(new Set(asks.map(({ id }) => id)).size).toBe(asks.length);
          expect(wordIds).not.toContain('a-very-long-name-that-nobody-reads');
          for (const ask of asks) {
            expect(wordIds.includes(ask.id)).toBe(ask.seen);
            if (ask.id === 'truck' && !ask.seen) expect(wordIds).not.toContain('fire-truck');
          }
          expect(ms).toBeGreaterThanOrEqual(400);
          seen += asks.filter((ask) => ask.seen).length;
          all += asks.length;
        }
        expect(rounds.at(-1)!.ms).toBeLessThan(rounds[0].ms);
      }
      expect(seen / all).toBeGreaterThan(0.4);
      expect(seen / all).toBeLessThan(0.75);
    }
  });
  it('makes the best of a few pictures', () => {
    for (const seed of SEEDS) {
      for (const { wordIds, asks } of play<SpotRound>({ mode: 'spot', items: items.slice(0, 6) }, context(seed, 3))) {
        expect(wordIds.length).toBeGreaterThanOrEqual(3);
        for (const { id, seen } of asks) expect(wordIds.includes(id)).toBe(seen);
      }
    }
  });
});
