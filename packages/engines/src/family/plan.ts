// The questions about a family: who is that to me, and where is my aunt?
import { forLevel, type Lang, type PlanContext, type Rng } from '@zero1/core';
import { inventFamily, only, type Person, type Size } from './families.ts';
import { allWho, kinOf, trueWords, wordOf, type Kin, type Sex } from './kin.ts';
import type { FamilyConfig } from './logic.ts';

/** Plain data only. */
export interface FamilyRound {
  mode: 'name' | 'find';
  /** Everybody who is in the tree now, row by row from the oldest to the youngest. */
  people: Person[];
  /** Whose family word it is: the child itself, or somebody else. */
  from: string;
  to: string;
  kin: Kin;
  /** Everybody whom the word fits. Each of them is right. */
  fits: string[];
  /** Words to choose from. */
  choices: Kin[];
  /** Somebody who stays beside the right one after the second hint. */
  decoy: string;
  /** Has just come into the tree. */
  fresh: string[];
  /** Rounds with the same number are about the same family. */
  family: number;
}

export const ME = 'me';
export const CIRCLES = ['near', 'wide', 'whole'] as const;
export type Circle = (typeof CIRCLES)[number];

/* ---------- Which words are practised ---------- */

const NEAR = /^(mother|father|sister|brother|half-|grandmother|grandfather)/;
const WIDE = /^(aunt-|uncle-|cousin-)/;
const NEW = /^(niece-|nephew-|great-)/;
/** From somebody else's place, children and grandchildren come into view as well. */
const FROM_OTHERS = /^(sister|brother|aunt-|uncle-|cousin-|niece-|nephew-|great-|grand|daughter|son)/;
/** Married people have words, too. They can be right, but nobody asks for them. */
const ALL = new RegExp([NEAR, WIDE, NEW].map(({ source }) => source).join('|'));

interface Question {
  from: string;
  to: string;
  kin: Kin;
}

/** A part of the game: who can be seen, and what is asked. */
interface Step {
  keep?: (person: Person) => boolean;
  asks: RegExp;
  others?: boolean;
}

function stepsFor(size: Size, others: boolean): Step[] {
  switch (size) {
    case 'home':
      return [{ keep: ({ age }) => age !== 'old', asks: /^(mother|father|sister|brother|half-)/ }, others ? { asks: FROM_OTHERS, others } : { asks: /^(grand|sister|brother|half-)/ }];
    case 'wide':
      return [{ keep: ({ id }) => !/cousin|relative-.-partner/.test(id), asks: /^(aunt-|uncle-|grand)/ }, others ? { asks: FROM_OTHERS, others } : { asks: WIDE }];
    default:
      return [{ asks: NEW }, others ? { asks: FROM_OTHERS, others } : { asks: ALL }];
  }
}

function questionsIn(people: readonly Person[], { asks, others }: Step): Question[] {
  const seen = people.filter((person) => !person.isUnseen);
  return seen
    .filter(({ id }) => (id === ME) !== (others ?? false))
    .flatMap(({ id: from }) => seen.filter(({ id }) => id !== ME).flatMap(({ id: to }) => {
      const kin = kinOf(people, from, to);
      return kin && asks.test(kin) ? { from, to, kin } : [];
    }));
}

/** One question for every word before a word comes again, and never the same person twice in a row. */
function draw(rng: Rng, questions: readonly Question[], count: number, before: string | undefined): Question[] {
  const drawn: Question[] = [];
  let left: Question[] = [];
  while (drawn.length < count && questions.length > 0) {
    if (left.length === 0) left = rng.shuffle(questions);
    const used = drawn.map(({ kin }) => kin);
    const times = (kin: Kin) => used.filter((one) => one === kin).length;
    const last = drawn.at(-1)?.to ?? before;
    const cost = ({ kin, to }: Question) => times(kin) + (to === last ? 1.5 : 0);
    const next = left.reduce((best, one) => (cost(one) < cost(best) ? one : best));
    left.splice(left.indexOf(next), 1);
    drawn.push(next);
  }
  return drawn;
}

/* ---------- What else there is to choose ---------- */

const WOMAN = /^(mother|stepmother|daughter|wife|sister|half-sister|grandmother|granddaughter|great-grandmother|aunt-|uncles-wife|cousin-f|niece)/;
const sexOf = (kin: Kin): Sex => (WOMAN.test(kin) ? 'f' : 'm');
const root = (kin: Kin) => kin.replace(/^(great-|half-)/, '').replace(/-.*$/, '').replace(/^uncle$/, 'aunt').replace(/^nephew$/, 'niece');
/** Older, as old, or younger than the one who asks. */
const generation = (kin: Kin) => (kin.startsWith('great-') ? 3 : /^grand[mf]/.test(kin) ? 2 : /^(mother|father|aunt|uncle)/.test(kin) ? 1 : /^(daughter|son|niece|nephew)/.test(kin) ? -1 : kin.startsWith('grand') ? -2 : 0);
/** Only where a family has them, and never as a trap for the words that everybody else uses. */
const isSpecial = (kin: Kin) => /^(half-|step|wife|husband|uncles-|aunts-)/.test(kin);

const EVERY: Record<Circle, Kin[]> = {
  near: ['mother', 'father', 'sister', 'brother', 'grandmother', 'grandfather'],
  wide: ['aunt-f', 'aunt-m', 'uncle-f', 'uncle-m', 'cousin-f-mm', 'cousin-m-mm', 'cousin-f-mf', 'cousin-m-mf', 'cousin-f-fm', 'cousin-m-fm', 'cousin-f-ff', 'cousin-m-ff'],
  whole: ['niece-f', 'niece-m', 'nephew-f', 'nephew-m', 'great-grandmother', 'great-grandfather'],
};

/** Words that are wrong for certain. On the higher levels they lie close to the right one. */
function traps(rng: Rng, kin: Kin, circle: Circle, count: number, lang: Lang): Kin[] {
  const isTrue = trueWords(kin, lang);
  const pool = CIRCLES.slice(0, CIRCLES.indexOf(circle) + 1).flatMap((one) => EVERY[one]);
  if (/^(daughter|son|grand[ds])/.test(kin)) pool.push('daughter', 'son', 'granddaughter', 'grandson');
  const closeness = (one: Kin) =>
    circle === 'near' ? rng.next() : (sexOf(one) === sexOf(kin) ? 2 : 0) + (generation(one) === generation(kin) ? 1 : 0) + (root(one) === root(kin) ? 1.5 : 0) + rng.next() * 2;
  const ranked = pool.filter((one) => !isSpecial(one) && !isTrue.includes(wordOf(one, lang))).map((one) => ({ one, rank: closeness(one) })).sort((a, b) => b.rank - a.rank);
  const chosen: Kin[] = [];
  for (const { one } of ranked) if (chosen.length < count && !chosen.some((before) => wordOf(before, lang) === wordOf(one, lang))) chosen.push(one);
  return chosen;
}

/* ---------- A game ---------- */

export function planFamily({ mode, families, levels }: FamilyConfig, { rng, difficulty, rules, lang }: PlanContext): FamilyRound[] {
  const level = forLevel(levels, difficulty);
  const count = rules.rounds ?? level.rounds;
  const sizes: Size[] = level.circle === 'near' ? ['home'] : level.circle === 'wide' ? ['wide'] : ['little', 'great'];
  const kinds = rng.shuffle(families);
  const parts = sizes.flatMap((size, i) => {
    // In Arabic the father's side stands where one begins to read.
    const all = inventFamily(kinds[i % kinds.length]!, size, rng, lang === 'ar');
    return stepsFor(size, level.others).map((step) => ({ step, family: i, people: step.keep ? only(all, step.keep) : all }));
  });

  const rounds: FamilyRound[] = [];
  parts.forEach(({ step, family, people }, i) => {
    // The last part, which is the hardest, always has its share.
    const share = Math.floor(((i + 1) * count) / parts.length) - Math.floor((i * count) / parts.length);
    const asked = questionsIn(people, step);
    const questions = asked.length > 0 ? asked : questionsIn(people, { asks: ALL });
    for (const { from, to, kin } of draw(rng, questions, share, rounds.at(-1)?.to)) {
      const before = rounds.at(-1);
      const fits = allWho(people, from, kin, lang).map(({ id }) => id);
      const strangers = people.filter(({ id, isUnseen }) => !isUnseen && id !== from && !fits.includes(id));
      const sex = people.find(({ id }) => id === to)!.sex;
      const likely = strangers.filter((person) => person.sex === sex);
      rounds.push({
        mode, people, from, to, kin, fits, family,
        choices: rng.shuffle([kin, ...traps(rng, kin, level.circle, level.choices - 1, lang)]),
        decoy: rng.pick(likely.length > 0 ? likely : strangers).id,
        fresh: before?.family === family ? people.filter(({ id }) => !before.people.some((one) => one.id === id)).map(({ id }) => id) : [],
      });
    }
  });
  return rounds;
}
