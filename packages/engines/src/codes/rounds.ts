// What a round is, and how rounds get harder one after the other.
import { forLevel, pickText, type Difficulty, type PlanContext, type Resource } from '@zero1/core';
import { available, clamp, targetsFor } from '../kit/pictures.ts';
import type { CodesConfig } from './logic.ts';
import { stonesUpTo, toRoman, worthOf, type Stone } from './roman.ts';
import { lettersToLearn, signOf, weightOf, wordFor, WORDS, type Code } from './tables.ts';

export type CodesRound =
  /** Which letters are these? `signs`: the letters to choose from show their signs. */
  | { kind: 'read'; code: Code; word: string; choices: string[]; signs: boolean; pictureId?: string }
  /** Write these letters. `model`: the sign lies beside them, to be copied. */
  | { kind: 'write'; code: Code; word: string; model: boolean; pictureId?: string }
  /** Which number is this? No choices: it is typed. */
  | { kind: 'read-number'; system: 'roman' | 'binary'; value: number; choices: number[]; look: Look; lamps: number }
  | { kind: 'write-roman'; value: number; stones: Stone[]; look: Look; counts: boolean }
  /** Switch on lamps. `beads`: the number can be counted, and the light so far as well. `dots`: also the lamps show dots instead of digits. */
  | { kind: 'light'; value: number; lamps: number; beads: boolean; dots: boolean; counts: boolean };

/** What helps to understand a Roman numeral: a clock, sticks to count, or nothing. */
export type Look = 'clock' | 'sticks' | 'plain';

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

export function planRounds(config: CodesConfig, ctx: PlanContext): CodesRound[] {
  const level = forLevel(config.levels, ctx.difficulty);
  const count = ctx.rules.rounds ?? level.rounds;
  const task = taskOf(config, ctx.difficulty);
  /** Whether round `i` is about reading. */
  const reads = (i: number) => (task === 'both' ? i % 2 === 0 : task === 'read');
  if (config.mode === 'roman') return romanRounds(ctx, level.max, level.typed, count, reads);
  if (config.mode === 'binary') return lampRounds(ctx, level.lamps, level.typed, count, reads);
  return level.words ? wordRounds(config, config.mode, ctx, count, reads) : letterRounds(config.mode, ctx, count, reads);
}

/** What children do at each level when nobody chose something else. */
const USUAL = {
  braille: ['read', 'write', 'both'],
  morse: ['read', 'write', 'both'],
  roman: ['both', 'both', 'both'],
  binary: ['write', 'write', 'both'],
} as const;

export type Task = 'read' | 'write' | 'both';
export function taskOf({ mode, levels }: CodesConfig, difficulty: Difficulty): Task {
  const { task } = forLevel(levels, difficulty);
  return task === 'auto' ? USUAL[mode][difficulty - 1] : task;
}

/* ---------- Letters ---------- */

/** From three letters to choose from up to six. */
const choicesIn = (round: number) => Math.min(6, 3 + round);

function letterRounds(code: Code, { rng, lang, rules, difficulty }: PlanContext, count: number, reads: (i: number) => boolean): CodesRound[] {
  const letters = lettersToLearn(code, lang);
  const easy = [...letters].sort((a, b) => weightOf(signOf(code, lang, a)) - weightOf(signOf(code, lang, b)));
  const targets: string[] = [];
  return range(0, count - 1).map((i): CodesRound => {
    // The pile grows from the easiest signs to the whole alphabet.
    const pile = easy.slice(0, 8 + i * 4);
    const fresh = pile.filter((letter) => !targets.includes(letter));
    const target = rules.shuffle ? rng.pick(fresh.length > 0 ? fresh : pile.filter((letter) => letter !== targets.at(-1))) : letters[i % letters.length];
    targets.push(target);
    if (!reads(i)) return { kind: 'write', code, word: target, model: i < 2 };
    const others = rng.sample(pile.filter((letter) => letter !== target), choicesIn(i) - 1);
    return { kind: 'read', code, word: target, choices: rng.shuffle([target, ...others]), signs: difficulty < 3 };
  });
}

/** The words that pictures can give, or our own ones. */
function wordsFor(config: CodesConfig, code: Code, ctx: PlanContext): { word: string; pictureId?: string }[] {
  const seen = new Set<string>();
  const named = available(config.items, ctx).flatMap(({ id, name }: Resource) => {
    const word = wordFor(code, ctx.lang, pickText(name, ctx.lang));
    if (!word || seen.has(word)) return [];
    seen.add(word);
    return { word, pictureId: id };
  });
  return named.length > 0 ? named : WORDS[ctx.lang].map((word) => ({ word: wordFor(code, ctx.lang, word)! }));
}

function wordRounds(config: CodesConfig, code: Code, ctx: PlanContext, count: number, reads: (i: number) => boolean): CodesRound[] {
  const { rng, lang, rules } = ctx;
  const words = targetsFor(rng, wordsFor(config, code, ctx), count, rules.shuffle);
  // Short words first. Sorting keeps the order among words of the same length.
  if (rules.shuffle) words.sort((a, b) => [...a.word].length - [...b.word].length);
  return words.map((word, i): CodesRound => {
    if (!reads(i)) return { kind: 'write', code, ...word, model: false };
    const own = [...new Set(word.word)];
    const others = rng.sample(lettersToLearn(code, lang).filter((letter) => !own.includes(letter)), Math.max(2, 8 - own.length));
    return { kind: 'read', code, ...word, choices: rng.shuffle([...own, ...others]), signs: false };
  });
}

/* ---------- Numbers ---------- */

/** The number, and others that are easily taken for it. */
function nearby(rng: PlanContext['rng'], value: number, slips: number[], max: number, count: number): number[] {
  const near = rng.shuffle([-2, -1, 1, 2, 10, -10].map((step) => value + step));
  const others = [...new Set([...rng.shuffle(slips), ...near, ...range(1, count + 1)])].filter((other) => other !== value && other >= 1 && other <= Math.max(max, count));
  return [value, ...others.slice(0, count - 1)].sort((a, b) => a - b);
}

/** All numbers from `low` to `high`, a few of them, the easy ones first. */
function numbersFor({ rng, rules }: PlanContext, low: number, high: number, count: number, weight: (value: number) => number, needed?: (value: number) => boolean): number[] {
  const numbers = targetsFor(rng, range(low, high), count, rules.shuffle);
  if (!rules.shuffle) return numbers;
  // The rule that makes the game interesting comes up in every game.
  if (needed && count > 1 && !numbers.some(needed)) numbers[count - 1] = rng.pick(range(low, high).filter(needed));
  return numbers.sort((a, b) => weight(a) - weight(b));
}

const ON_A_CLOCK = 12;

function romanRounds(ctx: PlanContext, max: number, typed: boolean, count: number, reads: (i: number) => boolean): CodesRound[] {
  const low = max <= 20 ? 1 : max <= 100 ? 9 : 40;
  const takesAway = (value: number) => /IV|IX|XL|XC|CD|CM/.test(toRoman(value));
  const weight = (value: number) => (ctx.difficulty === 1 ? value : toRoman(value).length + (takesAway(value) ? 1.5 : 0));
  return numbersFor(ctx, low, max, count, weight, takesAway).map((value, i): CodesRound => {
    const pictures: Look[] = ['clock', 'sticks', 'sticks', 'clock'];
    const look = ctx.difficulty === 1 && value <= ON_A_CLOCK ? pictures[i % 4] : 'plain';
    if (!reads(i)) return { kind: 'write-roman', value, stones: stonesUpTo(max), look, counts: ctx.difficulty < 3 };
    // Whoever only adds takes IV for 6.
    const added = [...toRoman(value)].reduce((sum, stone) => sum + worthOf(stone), 0);
    return { kind: 'read-number', system: 'roman', value, look, lamps: 0, choices: typed ? [] : nearby(ctx.rng, value, [added], max, ctx.difficulty + 2) };
  });
}

function lampRounds(ctx: PlanContext, most: number, typed: boolean, count: number, reads: (i: number) => boolean): CodesRound[] {
  const { rng, difficulty } = ctx;
  const fewest = Math.max(2, most - difficulty + 1);
  const used = new Set<number>();
  const lit = (value: number) => [...value.toString(2)].filter((digit) => digit === '1').length;
  const rounds = range(0, count - 1).map((i) => {
    const lamps = count > 1 ? Math.round(fewest + ((most - fewest) * i) / (count - 1)) : most;
    const all = range(1, 2 ** lamps - 1);
    // Usually the biggest lamp is needed: otherwise it would not matter that there are more.
    const big = rng.next() < 0.75 ? all.filter((value) => value >= 2 ** (lamps - 1)) : all;
    // One lamp is enough at first. Later it takes some thinking.
    const wanted = difficulty === 1 ? (value: number) => lit(value) === Math.min(lamps, 1 + Math.floor(i / 2)) : (value: number) => lit(value) > 1;
    const pile = [big.filter(wanted), all.filter(wanted), all].map((values) => values.filter((value) => !used.has(value))).find((values) => values.length > 0) ?? all;
    const value = rng.pick(pile);
    used.add(value);
    return { value, lamps };
  });
  return rounds.map(({ value, lamps }, i): CodesRound => {
    if (!reads(i)) return { kind: 'light', value, lamps, beads: lamps <= 5 && difficulty < 3, dots: difficulty === 1 && lamps <= 3, counts: difficulty < 3 };
    // Whoever forgets a lamp, or takes one too many.
    const slips = range(0, lamps - 1).map((lamp) => value ^ (2 ** lamp));
    return { kind: 'read-number', system: 'binary', value, look: 'plain', lamps, choices: typed ? [] : nearby(rng, value, slips, 2 ** lamps - 1, clamp(difficulty + 2, 3, 5)) };
  });
}
