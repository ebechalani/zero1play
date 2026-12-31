// The rounds of the four games. Every question has one right answer, whatever the chance brings.
import { forLevel, type PlanContext, type Resource, type Rng } from '@zero1/core';
import { ALPHABET } from '@zero1/engine-sdk/pads/layouts.ts';
import { plainSign } from '@zero1/engine-sdk/pads/match.ts';
import { available, targetsFor, uniqueByName } from '../kit/pictures.ts';
import type { BalloonsRound, BuildRound, GuessRound, LettersConfig, LettersLevel, LettersMode, LettersRound, MissingRound } from './logic.ts';
import { isAlike, OTHER_WORDS } from './near.ts';
import { SOUNDS } from './sounds.ts';
import { areKin, fits, isGiven, lengthOf, lettersOf, wordOf, type Letter } from './words.ts';

export interface Entry {
  resource: Resource;
  word: string;
}
type Ctx = Pick<PlanContext, 'resource' | 'lang'>;

/** More signs do not fit on a phone. */
const MOST: Record<LettersMode, number> = { missing: 16, 'in-word': 16, guess: 12, build: 10 };

/** Whether this word can be played with. A word that is guessed or built has letters only. */
export function isGood(word: string, mode: LettersMode): boolean {
  const signs = lettersOf(word).map(({ sign }) => sign);
  const isWhole = mode === 'missing' || mode === 'in-word' || !signs.some(isGiven);
  return isWhole && signs.length <= MOST[mode] && lengthOf(word) >= 2;
}

/** The pictures whose names can be played with, each name once. */
export const entriesIn = (config: Pick<LettersConfig, 'items' | 'mode'>, ctx: Ctx): Entry[] =>
  uniqueByName(available(config.items, ctx), ctx.lang).flatMap((resource) => {
    const word = wordOf(resource, ctx.lang);
    return word !== null && isGood(word, config.mode) ? [{ resource, word }] : [];
  });

/** Words between two lengths. When there are too few of them, those that come closest play along. */
function ofLength(entries: Entry[], shortest: number, longest: number, atLeast: number): Entry[] {
  const away = ({ word }: Entry) => Math.max(0, shortest - lengthOf(word), lengthOf(word) - longest);
  const inside = entries.filter((entry) => away(entry) === 0);
  return inside.length >= atLeast ? inside : [...entries].sort((a, b) => away(a) - away(b)).slice(0, atLeast);
}

/** One word per round, the short ones first, so that it gets a little harder. */
function wordsFor({ rng, rules }: PlanContext, entries: Entry[], shortest: number, longest: number, rounds: number): Entry[] {
  const chosen = targetsFor(rng, ofLength(entries, shortest, longest, Math.min(rounds + 2, 8)), rounds, rules.shuffle);
  return rules.shuffle ? chosen.sort((a, b) => lengthOf(a.word) - lengthOf(b.word)) : chosen;
}

/* ---------- A letter is missing ---------- */

/** All words in one spelling, to find out whether a wrong letter would make one of them. */
const vocabulary = ({ lang }: Ctx, entries: Entry[]) => new Set([...OTHER_WORDS[lang].split(' '), ...entries.map(({ word }) => word)].map(plainSign));
const withLetter = (letters: Letter[], at: number, sign: string) => plainSign(letters.map((letter, i) => (i === at ? sign : letter.sign)).join(''));

/** Places for the gaps. Nobody is asked for a capital letter, nor for a letter in disguise while there are others. */
function gapsIn(rng: Rng, letters: Letter[], count: number, isFirst: boolean, alphabet: readonly string[]): number[] {
  const all = letters.flatMap(({ sign }, i) => (isGiven(sign) ? [] : [i]));
  const small = all.filter((i) => letters[i].sign === letters[i].sign.toLowerCase());
  const plain = small.filter((i) => alphabet.includes(letters[i].sign));
  const places = plain.length >= count ? plain : small.length >= count ? small : all;
  if (isFirst && places.includes(0)) return [0];
  // Two gaps side by side leave too little of the word. Some words have no better places.
  const neighbours = (gaps: number[]) => gaps.filter((a) => gaps.includes(a + 1)).length;
  let gaps = rng.sample(places, count);
  for (let i = 0; i < 40 && neighbours(gaps) > 0; i++) {
    const other = rng.sample(places, count);
    if (neighbours(other) < neighbours(gaps)) gaps = other;
  }
  return gaps.sort((a, b) => a - b);
}

/** The missing letters among others that fit into none of the gaps. */
function choicesFor(rng: Rng, letters: Letter[], gaps: number[], level: LettersLevel, words: Set<string>, ctx: PlanContext): string[] {
  const right = [...new Set(gaps.map((at) => letters[at].sign.toLowerCase()))];
  const isWrong = (sign: string) => right.every((other) => !areKin(sign, other)) && gaps.every((at) => !words.has(withLetter(letters, at, sign)));
  const wrong = rng.shuffle(ALPHABET[ctx.lang].filter(isWrong));
  const isNear = (sign: string) => right.some((other) => isAlike(sign, other, ctx.lang));
  // Clearly different letters first, and later those that children mix up.
  const near = ctx.difficulty === 1 ? wrong.filter((sign) => !isNear(sign)) : wrong.filter(isNear);
  const others = [...new Set([...near.slice(0, ctx.difficulty === 1 ? undefined : 2), ...wrong])].slice(0, Math.max(1, level.choices - right.length));
  return rng.shuffle([...right, ...others]);
}

/** Two gaps whose letters could change places and make another word, such as "ton" and "not", would have two solutions. */
const isFair = (letters: Letter[], gaps: number[], words: Set<string>) =>
  gaps.every((at) => gaps.every((other) => fits(letters[other].sign, letters[at].sign) || !words.has(withLetter(letters, at, letters[other].sign))));

function planMissing(config: LettersConfig, ctx: PlanContext, level: LettersLevel, rounds: number): MissingRound[] {
  const { rng, lang } = ctx;
  const entries = entriesIn(config, ctx);
  const words = vocabulary(ctx, entries);
  return wordsFor(ctx, entries, level.shortest, level.longest, rounds).map(({ resource, word }, round) => {
    const letters = lettersOf(word);
    const most = Math.max(1, Math.floor(lengthOf(word) / 2));
    // A game begins with one gap less than it ends with.
    const count = Math.min(most, Math.max(1, level.gaps - (round < rounds / 3 ? 1 : 0)));
    const isFirst = ctx.difficulty === 1 && count === 1 && round % 2 === 0;
    let gaps = gapsIn(rng, letters, count, isFirst, ALPHABET[lang]);
    for (let i = 0; i < 20 && !isFair(letters, gaps, words); i++) gaps = gapsIn(rng, letters, count, false, ALPHABET[lang]);
    if (!isFair(letters, gaps, words)) gaps = gaps.slice(0, 1);
    return { mode: 'missing', resourceId: resource.id, word, gaps, choices: level.keyboard ? null : choicesFor(rng, letters, gaps, level, words, ctx) };
  });
}

/* ---------- Guess the word ---------- */

const planGuess = (config: LettersConfig, ctx: PlanContext, level: LettersLevel, rounds: number): GuessRound[] =>
  wordsFor(ctx, entriesIn(config, ctx), level.shortest, level.longest, rounds).map(({ resource, word }) => ({ mode: 'guess', resourceId: resource.id, word, help: level.help }));

/* ---------- Build the word ---------- */

function planBuild(config: LettersConfig, ctx: PlanContext, level: LettersLevel, rounds: number): BuildRound[] {
  const { rng, lang } = ctx;
  return wordsFor(ctx, entriesIn(config, ctx), level.pieces - 1, level.pieces, rounds).map(({ resource, word }) => {
    const signs = lettersOf(word).map(({ sign }) => sign.toLowerCase());
    const strangers = rng.shuffle(ALPHABET[lang].filter((letter) => !signs.some((sign) => areKin(letter, sign)))).slice(0, level.extra);
    let tray = rng.shuffle([...signs, ...strangers]);
    // They must not lie in order already. A word such as "aa" cannot be mixed.
    for (let i = 0; i < 20 && tray.join('').startsWith(signs.join('')); i++) tray = rng.shuffle(tray);
    return { mode: 'build', resourceId: resource.id, word, tray, isOutlined: level.outline };
  });
}

/* ---------- Letters on balloons ---------- */

/** Where a sign is in a word. Empty when it is not there at all, null when one could argue about it. */
type Finder = (word: string) => number[] | null;

export function finderOf(sign: string, isFirst: boolean, lang: PlanContext['lang']): Finder {
  const sound = SOUNDS[lang].find((entry) => entry.sign === sign);
  if (sound) {
    return (word) => {
      const text = word.toLowerCase();
      if (sound.unsure?.test(text)) return null;
      const match = sound.is.exec(text);
      if (!match) return [];
      if (lang !== 'ar') return Array.from(sign, (_, i) => match.index + i);
      // The long letter is the last one that was found. What stands before it are the letter that carries the vowel, and marks.
      return [lettersOf(text.slice(0, match.index + match[0].length)).length - 1];
    };
  }
  return (word) => {
    const signs = lettersOf(word).map(({ sign: letter }) => letter.toLowerCase());
    if ([...sign].length > 1) {
      const start = signs.join('').indexOf(sign);
      return start < 0 ? [] : Array.from(sign, (_, i) => start + i);
    }
    const at = signs.flatMap((letter, i) => (letter === sign ? [i] : []));
    if (isFirst && at[0] === 0) return [0];
    if (signs.some((letter) => letter !== sign && areKin(letter, sign))) return null;
    // It is there, but not at the beginning.
    return isFirst && at.length > 0 ? null : at;
  };
}

interface Question {
  sign: string;
  ask: LettersLevel['ask'];
  right: { entry: Entry; at: number[] }[];
  others: Entry[];
}
/** Fewer balloons without the letter are no question. */
const FEWEST_OTHERS = 2;

function questionsAbout(entries: Entry[], signs: readonly string[], ask: LettersLevel['ask'], lang: PlanContext['lang']): Question[] {
  return signs.flatMap((sign) => {
    const find = finderOf(sign, ask === 'first', lang);
    const found = entries.map((entry) => ({ entry, at: find(entry.word) }));
    const right = found.flatMap(({ entry, at }) => (at && at.length > 0 ? [{ entry, at }] : []));
    const others = found.flatMap(({ entry, at }) => (at?.length === 0 ? [entry] : []));
    return right.length > 0 && others.length >= FEWEST_OTHERS ? [{ sign, ask, right, others }] : [];
  });
}

/** The letters that can be asked for with these pictures: those that a teacher wants, or else all of them. */
export function questionsFor(config: LettersConfig, ctx: Ctx, ask: LettersLevel['ask']): Question[] {
  const { lang } = ctx;
  const entries = entriesIn(config, ctx);
  const wanted = questionsAbout(entries, config.wanted.map((sign) => sign.trim().toLowerCase()).filter(Boolean), ask, lang);
  if (wanted.length > 0) return wanted;
  const letters = lang === 'ar' ? [...ALPHABET.ar, 'أ'] : ALPHABET[lang];
  const found = questionsAbout(entries, ask === 'sound' ? SOUNDS[lang].map(({ sign }) => sign) : letters, ask, lang);
  // With a handful of pictures no two letters may sound together, and no word may begin alone with its letter.
  return found.length > 0 || ask === 'anywhere' ? found : questionsFor(config, ctx, 'anywhere');
}

function planBalloons(config: LettersConfig, ctx: PlanContext, level: LettersLevel, rounds: number): BalloonsRound[] {
  const { rng, rules, lang } = ctx;
  const wish = level.ask === 'first' ? 1 : level.balloons >= 6 ? 3 : 2;
  const questions = questionsFor(config, ctx, level.ask);
  const isRich = ({ right, others }: Question) => right.length >= wish && right.length + others.length >= level.balloons;
  const rich = questions.filter(isRich);
  const signs = targetsFor(rng, rich.length >= Math.min(3, rounds) || config.wanted.length > 0 ? (rich.length > 0 ? rich : questions) : questions, rounds, rules.shuffle);
  return signs.map(({ sign, ask, right, others }, round) => {
    // The first round has one balloon less.
    const count = Math.max(FEWEST_OTHERS + 1, level.balloons - (round === 0 ? 1 : 0));
    const mixed = rng.shuffle(right);
    // Not only words that begin with the letter, once it may be anywhere.
    if (ask === 'anywhere') mixed.sort((a, b) => Number(a.at[0] === 0) - Number(b.at[0] === 0));
    const chosen = mixed.slice(0, Math.min(wish, count - FEWEST_OTHERS));
    const isTempting = ({ word }: Entry) => Number(lettersOf(word).some((letter) => [...sign].some((one) => isAlike(letter.sign, one, lang))));
    const wrong = rng.shuffle(others);
    if (ctx.difficulty > 1) wrong.sort((a, b) => isTempting(b) - isTempting(a));
    const balloons = [...chosen, ...wrong.slice(0, count - chosen.length).map((entry) => ({ entry, at: [] }))];
    return { mode: 'in-word', sign, ask, balloons: rng.shuffle(balloons).map(({ entry, at }) => ({ id: entry.resource.id, word: entry.word, at })) };
  });
}

export function planRounds(config: LettersConfig, ctx: PlanContext): LettersRound[] {
  const level = forLevel(config.levels, ctx.difficulty);
  const rounds = ctx.rules.rounds ?? level.rounds;
  const plan = { missing: planMissing, guess: planGuess, build: planBuild, 'in-word': planBalloons }[config.mode];
  return plan(config, ctx, level, rounds);
}
