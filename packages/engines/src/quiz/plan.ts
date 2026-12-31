// From a configuration to rounds. A round holds the words of a teacher, but only the numbers of our own questions and sentences.
import { forLevel, pickText, stripTashkeel, type Difficulty, type Lang, type PlanContext, type Resource, type Rng } from '@zero1/core';
import { allNamed, available, clamp, targetsFor, uniqueByName } from '../kit/pictures.ts';
import { placesOf, usualClasses, type WordClass } from './classes.ts';
import { questionsIn, type Question } from './lines.ts';
import type { QuizConfig } from './logic.ts';

/** The ready-made questions of a level stand in this order, so many for each topic. */
const TOPIC_SIZES = { animals: 4, nature: 4, body: 3, earth: 4, life: 3 };
export type Topic = keyof typeof TOPIC_SIZES;
export const TOPICS = Object.keys(TOPIC_SIZES) as [Topic, ...Topic[]];
export const ORDER_OF_TOPICS: readonly Topic[] = TOPICS.flatMap((topic) => Array<Topic>(TOPIC_SIZES[topic]).fill(topic));
/** All our own questions have so many answers. */
export const WORLD_ANSWERS = 4;

/** Milliseconds for which a word can be seen. */
export const PACES = { calm: 2200, slow: 1500, quick: 950, fast: 600 };
export type Pace = keyof typeof PACES;

export type OwnRound = { mode: 'own'; lang: Lang; question: string; answers: string[]; right: number };
/** `order` holds the numbers of the answers as they stand on the stage. 0 is the right one. */
export type WorldRound = { mode: 'world'; level: Difficulty; index: number; order: number[] };
export type GrammarRound = { mode: 'grammar'; lang: Lang; level: Difficulty; index: number; ask: WordClass };
export type SpotRound = { mode: 'spot'; wordIds: string[]; asks: { id: string; seen: boolean }[]; direction: QuizConfig['direction']; ms: number };
export type QuizRound = OwnRound | WorldRound | GrammarRound | SpotRound;

/** The teacher's questions in this language. Without any, those of another language: better a question in French than none. */
export function ownOf({ own }: Pick<QuizConfig, 'own'>, lang: Lang): { lang: Lang; questions: Question[] } {
  const all = ([lang, 'en', 'fr', 'ar'] as const).map((one) => ({ lang: one, questions: questionsIn(own[one]) }));
  return all.find(({ questions }) => questions.length > 0) ?? all[0];
}

/* ---------- Did you see it? ---------- */

/** Longer names cannot be read at a glance. */
const LONGEST = 16;
/** The youngest get short words, as long as there are enough of them. */
const SHORT = 5;
/** Fewer than this many words are no list. */
const FEWEST = 3;

const wordOf = (resource: Resource, lang: Lang) => stripTashkeel(pickText(resource.name, lang)).toLowerCase();
/** After "fire truck" nobody could say whether there was a "truck". */
const overlap = (a: string, b: string) => a.split(/\s+/).some((word) => word.length > 2 && b.split(/\s+/).includes(word));

export function wordsFor(config: Pick<QuizConfig, 'items'>, ctx: Pick<PlanContext, 'resource' | 'lang'>): Resource[] {
  return uniqueByName(allNamed(available(config.items, ctx), ctx.lang), ctx.lang).filter((resource) => wordOf(resource, ctx.lang).length <= LONGEST);
}

function spotRounds(config: QuizConfig, ctx: PlanContext, total: number): SpotRound[] {
  const { rng, lang, difficulty } = ctx;
  const { count, asks, pace } = forLevel(config.levels, difficulty);
  const all = wordsFor(config, ctx);
  if (all.length < FEWEST + 1) return [];
  const length = (resource: Resource) => wordOf(resource, lang).length;
  const sizes = all.map(length).sort((a, b) => a - b);
  const longest = difficulty === 1 ? Math.max(SHORT, sizes[Math.min(sizes.length, count + asks + 4) - 1]) : LONGEST;
  const pool = all.filter((resource) => length(resource) <= longest);
  // As many words that were there as words that were not, over the whole game.
  const questions = Math.min(asks, pool.length - FEWEST);
  const flags = rng.shuffle(Array.from({ length: total * questions }, (_, i) => i % 2 === 0));

  return Array.from({ length: total }, (_, index) => {
    const seen = flags.slice(index * questions, (index + 1) * questions);
    const absent = seen.filter((was) => !was).length;
    const shown = rng.sample(pool, clamp(count, FEWEST, pool.length - absent));
    const others = strangers(rng, pool, shown, lang, difficulty).slice(0, absent);
    const known = rng.sample(shown, questions - others.length);
    // The words come a little faster from round to round.
    const ms = Math.round((PACES[pace] * (1 - (0.2 * index) / Math.max(1, total - 1))) / 10) * 10;
    return {
      mode: 'spot', direction: config.direction, ms,
      wordIds: shown.map(({ id }) => id),
      asks: rng.shuffle([...known.map(({ id }) => ({ id, seen: true })), ...others.map(({ id }) => ({ id, seen: false }))]),
    };
  });
}

/** Words that were not shown. Later on they begin like one that was, so it takes a good look. */
function strangers(rng: Rng, pool: Resource[], shown: Resource[], lang: Lang, difficulty: Difficulty): Resource[] {
  const words = shown.map((resource) => wordOf(resource, lang));
  const free = rng.shuffle(pool.filter((resource) => !shown.includes(resource) && !words.some((word) => overlap(word, wordOf(resource, lang)))));
  if (difficulty === 1) return free;
  const isLike = (resource: Resource) => Number(words.some((word) => word[0] === wordOf(resource, lang)[0]));
  return free.sort((a, b) => isLike(b) - isLike(a));
}

/* ---------- Word detectives ---------- */

function grammarRounds(config: QuizConfig, { rng, lang, difficulty, rules }: PlanContext, total: number): GrammarRound[] {
  const mix = <T>(items: readonly T[]) => (rules.shuffle ? rng.shuffle(items) : [...items]);
  const findable = config.classes.filter((ask) => placesOf(ask, lang, difficulty).length > 0);
  const kinds = mix(findable.length > 0 ? findable : usualClasses(lang, difficulty));
  const used = new Map<string, number>();
  // Classes that only few sentences have choose first. Otherwise others would take those sentences away.
  const asks = Array.from({ length: total }, (_, i) => kinds[i % kinds.length]).sort((a, b) => placesOf(a, lang, difficulty).length - placesOf(b, lang, difficulty).length);
  const rounds = asks.map((ask) => {
    const places = mix(placesOf(ask, lang, difficulty));
    const times = ({ level, index }: { level: number; index: number }) => used.get(`${level}-${index}`) ?? 0;
    // Every sentence comes once before one comes again.
    const place = places.reduce((best, one) => (times(one) < times(best) ? one : best));
    used.set(`${place.level}-${place.index}`, times(place) + 1);
    return { ask, place };
  });
  // Short sentences with little to find come first.
  if (rules.shuffle) rounds.sort((a, b) => a.place.words + a.place.targets - b.place.words - b.place.targets);
  return rounds.map(({ ask, place: { level, index } }) => ({ mode: 'grammar', lang, level, index, ask }));
}

/* ---------- Questions ---------- */

function worldRounds(config: QuizConfig, { rng, difficulty, rules }: PlanContext, total: number): WorldRound[] {
  const { answers } = forLevel(config.levels, difficulty);
  const chosen = ORDER_OF_TOPICS.flatMap((topic, index) => (config.topics.length === 0 || config.topics.includes(topic) ? index : []));
  return targetsFor(rng, chosen, total, rules.shuffle).map((index, i) => {
    // The first questions have one answer less to think about.
    const count = clamp(answers - Number(i < total / 3 && answers > 3), 2, WORLD_ANSWERS);
    return { mode: 'world', level: difficulty, index, order: rng.shuffle([0, ...rng.sample([1, 2, 3], count - 1)]) };
  });
}

function ownRounds(config: QuizConfig, { rng, difficulty, rules, lang: wanted }: PlanContext): OwnRound[] {
  const { answers: most, rounds } = forLevel(config.levels, difficulty);
  const { lang, questions } = ownOf(config, wanted);
  return targetsFor(rng, questions, rules.rounds ?? Math.min(questions.length, rounds), rules.shuffle).map(({ question, answers: [right, ...wrong] }) => {
    const answers = rng.shuffle([right, ...rng.sample(wrong, most - 1)]);
    return { mode: 'own', lang, question, answers, right: answers.indexOf(right) };
  });
}

export function plan(config: QuizConfig, ctx: PlanContext): QuizRound[] {
  const total = ctx.rules.rounds ?? forLevel(config.levels, ctx.difficulty).rounds;
  switch (config.mode) {
    case 'own':
      return ownRounds(config, ctx);
    case 'world':
      return worldRounds(config, ctx, total);
    case 'grammar':
      return grammarRounds(config, ctx, total);
    case 'spot':
      return spotRounds(config, ctx, total);
  }
}
