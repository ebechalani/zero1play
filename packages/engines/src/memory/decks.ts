// The cards of every round, for everything that can make a pair.
import { forLevel, type Difficulty, type PlanContext, type Resource } from '@zero1/core';
import { allNamed, available, targetsFor, uniqueByName } from '../kit/pictures.ts';
import { dealLetters, letterOf } from './alphabet.ts';
import type { MemoryCard, MemoryConfig, Pairing } from './logic.ts';
import { dealPairs, shareAName } from './pairs.ts';
import { dealSums, OPERATIONS, resultOf, resultsIn } from './sums.ts';
import { instrumentsFor, tunesFor } from './tunes.ts';

type Pair = [MemoryCard, MemoryCard];
type Context = Pick<PlanContext, 'resource' | 'lang' | 'difficulty'>;

const SECOND_FACE = { same: 'picture', shadow: 'shadow', word: 'word' } as const;
const PICTURED: readonly Pairing[] = ['same', 'shadow', 'word'];
/** Pairs that are made of the pictures of the teacher. The others can do without. */
export const needsPictures = (pairing: Pairing): pairing is keyof typeof SECOND_FACE => PICTURED.includes(pairing);
/** Nobody can count more things than this on one card. */
const COUNTABLE = 20;
type Kind = 'quantity' | 'few' | 'many';
/** The smallest and the biggest limit that makes sense, and the usual one of each level. */
const LIMITS: Record<Kind, { min: number; max: number; usual: Record<Difficulty, number> }> = {
  quantity: { min: 3, max: COUNTABLE, usual: { 1: 5, 2: 10, 3: 12 } },
  few: { min: 5, max: 100, usual: { 1: 10, 2: 20, 3: 50 } },
  many: { min: 20, max: 100, usual: { 1: 25, 2: 50, 3: 100 } },
};

/** The biggest number on the cards. */
export function upToOf({ pairing, operation, levels }: MemoryConfig, level: Difficulty): number {
  const { min, max, usual } = LIMITS[pairing === 'quantity' ? 'quantity' : operation === 'plus' || operation === 'minus' ? 'few' : 'many'];
  return Math.min(max, Math.max(min, levels[level].upTo ?? usual[level]));
}

const operationsOf = ({ operation }: MemoryConfig) => (operation === 'mixed' ? OPERATIONS : [operation]);

/** The pictures that can become pairs. A word that fits two of them would be no fun. */
function usable({ items, pairing }: MemoryConfig, ctx: Pick<PlanContext, 'resource' | 'lang'>): Resource[] {
  const pictures = available(items, ctx);
  return pairing === 'word' ? uniqueByName(allNamed(pictures, ctx.lang), ctx.lang) : pictures;
}

/** How many different pairs there are at a level. */
export function pairsIn(config: MemoryConfig, ctx: Context): number {
  const { pairing } = config;
  if (needsPictures(pairing)) return usable(config, ctx).length;
  if (pairing === 'quantity') return upToOf(config, ctx.difficulty);
  if (pairing === 'sum') return resultsIn({ operations: operationsOf(config), upTo: upToOf(config, ctx.difficulty) });
  return Infinity;
}

const pairOf = (resourceId: string, a: Omit<MemoryCard, 'key' | 'resourceId'>, b: Omit<MemoryCard, 'key' | 'resourceId'>): Pair => [
  { key: `${resourceId}:a`, resourceId, ...a },
  { key: `${resourceId}:b`, resourceId, ...b },
];

interface Deal {
  pairs: number;
  rounds: number;
  shuffle: boolean;
}

const DEALERS: Record<'pictures' | Exclude<Pairing, keyof typeof SECOND_FACE>, (config: MemoryConfig, ctx: PlanContext, deal: Deal) => Pair[][]> = {
  pictures(config, ctx, deal) {
    const pictures = usable(config, ctx);
    if (pictures.length < 2) return [];
    const face = SECOND_FACE[config.pairing as keyof typeof SECOND_FACE];
    const clash = config.pairing === 'word' ? (a: Resource, b: Resource) => shareAName(a, b, ctx.lang) : undefined;
    return dealPairs(ctx.rng, pictures, { ...deal, clash }).map((round) => round.map(({ id }) => pairOf(id, { face: 'picture' }, { face })));
  },

  sounds(config, ctx, { pairs, rounds, shuffle }) {
    const { sounds } = forLevel(config.levels, ctx.difficulty);
    const loud = sounds === 'things' ? available(config.items, ctx).filter((one) => one.sounds.length > 0) : [];
    // A recording that two pictures share would make two pairs that sound the same.
    const unlike = loud.filter(({ sounds: [first] }, i) => loud.findIndex((other) => other.sounds[0]!.hash === first!.hash) === i);
    const queue = targetsFor(ctx.rng, unlike, pairs * rounds, shuffle);
    return Array.from({ length: rounds }, (_, round) => {
      const here = [...new Set(queue.slice(round * pairs, (round + 1) * pairs))];
      const missing = pairs - here.length;
      const tunes = sounds === 'tunes' ? tunesFor(ctx.rng, missing) : instrumentsFor(ctx.rng, missing);
      return [
        ...here.map(({ id }) => pairOf(id, { face: 'sound' }, { face: 'sound' })),
        ...tunes.map((tune) => pairOf(tune.shows === 'instrument' ? `tune-${tune.instrument}` : `tune-${tune.steps.join('')}`, { face: 'sound', tune }, { face: 'sound', tune })),
      ];
    });
  },

  case(config, ctx, deal) {
    const { lang, difficulty, rng } = ctx;
    const pictures = new Map<string, string>();
    for (const picture of available(config.items, ctx)) {
      const letter = letterOf(picture, lang);
      if (letter) pictures.set(letter, picture.id);
    }
    return dealLetters(rng, { ...deal, chosen: [...pictures.keys()], lang, difficulty }).map((round) =>
      round.map(({ letter, form }) => pairOf(pictures.get(letter) ?? `letter-${letter}`, { face: 'letter', text: letter }, { face: 'form', text: form })),
    );
  },

  quantity(config, ctx, deal) {
    const { rng, difficulty } = ctx;
    const numbers = Array.from({ length: upToOf(config, difficulty) }, (_, i) => i + 1);
    const rounds = dealPairs(rng, numbers, deal);
    // Every number has things of its own, as long as there are enough pictures.
    const pictures = targetsFor(rng, available(config.items, ctx), deal.pairs * deal.rounds);
    return rounds.map((round, r) =>
      round.map((value, i) => {
        const picture = pictures[r * deal.pairs + i];
        return pairOf(`number-of-${value}`, { face: 'number', value }, { face: 'things', value, ...(picture ? { pictureId: picture.id } : {}) });
      }),
    );
  },

  sum(config, ctx, { pairs, rounds }) {
    return dealSums(ctx.rng, { operations: operationsOf(config), upTo: upToOf(config, ctx.difficulty), pairs, rounds }).map((round) =>
      round.map((sum) => pairOf(`makes-${resultOf(sum)}`, { face: 'sum', sum }, { face: 'number', value: resultOf(sum) })),
    );
  },
};

/** The cards of every round, mixed. */
export function dealCards(config: MemoryConfig, ctx: PlanContext, deal: Deal): MemoryCard[][] {
  const { pairing } = config;
  const rounds = DEALERS[needsPictures(pairing) ? 'pictures' : pairing](config, ctx, deal);
  return rounds.map((pairs) => ctx.rng.shuffle(pairs.flat()));
}
