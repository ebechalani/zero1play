// Makes the rounds. Within a level they get a little harder from one to the next.
import type { Rng } from '@zero1/core';
import { isEqualName, isMore, isSame, lcm, looksFor, simplest, type Fraction, type Look } from './amounts.ts';

/** Icing, chocolate and petals exist in three colours. */
type Taste = 0 | 1 | 2;
export interface MakeRound {
  mode: 'make';
  look: Look;
  taste: Taste;
  ask: Fraction;
  /** Every whole is cut into so many parts. Often `ask.below`, sometimes twice as many or more. */
  parts: number;
}
export interface NameRound {
  mode: 'name';
  look: Look;
  taste: Taste;
  parts: number;
  /** Which parts have a colour, counted through all wholes. */
  shown: number[];
}
export interface SameRound {
  mode: 'same';
  /** Find the two that are the same amount, or the one that is most. */
  ask: Ask;
  look: Look;
  taste: Taste;
  cards: Fraction[];
  /** Numbers only: the pictures come when somebody asks for help. */
  isBare: boolean;
}
export interface TenthsRound {
  mode: 'tenths';
  way: 'lay' | 'read';
  tenths: number;
  /** Asks for fourteen tenths instead of 1.4. */
  asFraction: boolean;
  /** So many whole bars fit on the tray. */
  room: number;
}
export interface SumRound {
  mode: 'sum';
  sign: 'plus' | 'minus';
  /** Both in tenths. */
  a: number;
  b: number;
}
export type FractionsRound = MakeRound | NameRound | SameRound | TenthsRound | SumRound;

export const ASKS = ['same', 'more'] as const;
export type Ask = (typeof ASKS)[number];

export interface Limits {
  rounds: number;
  /** The most parts of one whole. */
  parts: number;
  /** Also more than one whole. */
  above: boolean;
  /** Also "two thirds" of a cake with six parts. */
  finer: boolean;
  cards: number;
  isBare: boolean;
  /** Tenths: the most whole bars. */
  wholes: number;
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
/** With more than one whole, the parts stay large enough for a finger. */
const MOST_WHEN_ABOVE = 8;
/** The youngest begin with halves. Later nobody needs those any more. */
const fewestParts = (most: number) => Math.max(2, Math.ceil(most / 2.7));

export const wholesOf = (count: number, parts: number) => Math.max(1, Math.ceil(count / parts));
/** So many parts have to be coloured. */
export const wantedParts = ({ ask, parts }: Pick<MakeRound, 'ask' | 'parts'>) => (ask.above * parts) / ask.below;
export const shownFraction = ({ shown, parts }: Pick<NameRound, 'shown' | 'parts'>): Fraction => ({ above: shown.length, below: parts });
export const resultOf = ({ sign, a, b }: SumRound) => (sign === 'plus' ? a + b : a - b);
/** Which cards are right. */
export function rightCards({ ask, cards }: Pick<SameRound, 'ask' | 'cards'>): number[] {
  if (ask === 'more') return [cards.findIndex((card) => cards.every((other) => !isMore(other, card)))];
  const first = cards.findIndex((card, i) => cards.some((other, k) => k !== i && isSame(card, other)));
  return [first, cards.findIndex((card, k) => k > first && isSame(card, cards[first]))];
}

/** Takes one after the other, and nothing twice as long as there is something new. */
function deal<T>(rng: Rng, items: readonly T[]): () => T {
  let left: T[] = [];
  return () => {
    if (left.length === 0) left = rng.shuffle(items);
    return left.pop()!;
  };
}

type Cut = Pick<MakeRound, 'ask' | 'parts'>;
type Kind = 'plain' | 'finer' | 'above';

/** What can be asked with one kind of task. */
function cutsOf(kind: Kind, most: number): Cut[] {
  if (kind === 'above') return range(2, Math.min(most, MOST_WHEN_ABOVE)).flatMap((parts) => range(parts + 1, 2 * parts - 1).map((above) => ({ ask: { above, below: parts }, parts })));
  if (kind === 'plain') return range(fewestParts(most), most).flatMap((parts) => range(1, parts - 1).map((above) => ({ ask: { above, below: parts }, parts })));
  return range(4, most).flatMap((parts) =>
    range(1, parts - 1)
      .map((above) => simplest({ above, below: parts }))
      .filter(({ below }) => below < parts)
      .map((ask) => ({ ask, parts })),
  );
}

/** First what is usual, then other names for the same amount, and more than one whole at the end. */
function kindsOf({ rounds, parts, above, finer }: Limits): Kind[] {
  const wanted: Kind[] = ['plain', ...(finer ? (['finer'] as const) : []), ...(above ? (['above'] as const) : [])];
  // With halves and thirds alone, no amount has another name.
  const kinds = wanted.filter((kind) => cutsOf(kind, parts).length > 0);
  return range(0, rounds - 1).map((i) => kinds[Math.floor((i * kinds.length) / rounds)]);
}

/** Cuts for all rounds. Inside each kind, more parts come later. */
function cutsFor(rng: Rng, limits: Limits, kinds: Kind[]): Cut[] {
  return [...new Set(kinds)].flatMap((kind) => {
    const all = cutsOf(kind, limits.parts);
    // Every number of parts has its turn before one comes back, otherwise twelfths would be everywhere.
    const nextParts = deal(rng, [...new Set(all.map(({ parts }) => parts))]);
    const used = new Set<Cut>();
    return kinds
      .filter((one) => one === kind)
      .map(() => {
        // There is only one half: when it was asked for already, the next number of parts has its turn.
        if (used.size === all.length) used.clear();
        let fresh: Cut[] = [];
        while (fresh.length === 0) {
          const parts = nextParts();
          fresh = all.filter((cut) => cut.parts === parts && !used.has(cut));
        }
        const cut = rng.pick(fresh);
        used.add(cut);
        return cut;
      })
      .sort((a, b) => a.parts - b.parts);
  });
}

/** Never the same toy twice in a row, as long as there are others. */
function lookFor(rng: Rng, looks: readonly Look[], parts: number[], before: Look | undefined): Look {
  const fitting = looksFor(looks, ...parts);
  const others = fitting.filter((look) => look !== before);
  return rng.pick(others.length > 0 ? others : fitting);
}
const taste = (rng: Rng) => rng.int(0, 2) as Taste;

export function planMake(rng: Rng, limits: Limits, looks: readonly Look[]): MakeRound[] {
  let look: Look | undefined;
  return cutsFor(rng, limits, kindsOf(limits)).map((cut) => {
    look = lookFor(rng, looks, [cut.parts], look);
    return { mode: 'make', look, taste: taste(rng), ...cut };
  });
}

export function planName(rng: Rng, limits: Limits, looks: readonly Look[]): NameRound[] {
  let look: Look | undefined;
  return cutsFor(rng, limits, kindsOf(limits)).map((cut) => {
    const { parts } = cut;
    look = lookFor(rng, looks, [parts], look);
    const count = wantedParts(cut);
    const full = Math.floor(count / parts) * parts;
    // Side by side first. Later they lie anywhere, because only their number matters.
    const start = rng.int(0, parts - 1);
    const isScattered = limits.parts > 4 && rng.next() < 0.5;
    const places = isScattered ? rng.sample(range(0, parts - 1), count - full) : range(0, count - full - 1).map((i) => (start + i) % parts);
    return { mode: 'name', look, taste: taste(rng), parts, shown: [...range(0, full - 1), ...places.map((place) => full + place)].sort((a, b) => a - b) };
  });
}

/** With quarters alone there would be only one pair, so sixths always belong to this game. */
const partsToCompare = (most: number) => Math.max(6, most);
/** Two amounts that nobody can tell apart on a picture are not fair. */
const isClearlyOther = (one: Fraction, other: Fraction) => Math.abs(one.above * other.below - other.above * one.below) * 14 >= one.below * other.below;

function twins(rng: Rng, limits: Limits): Fraction[] {
  const most = partsToCompare(limits.parts);
  const all = range(2, most).flatMap((below) => range(1, below - 1).map((above) => ({ above, below })));
  const first = rng.pick(all.filter((one) => all.some((other) => !isEqualName(one, other) && isSame(one, other))));
  const cards = [first, rng.pick(all.filter((other) => !isEqualName(first, other) && isSame(first, other)))];
  for (const card of rng.shuffle(all)) if (cards.length < limits.cards && cards.every((other) => isClearlyOther(card, other))) cards.push(card);
  return rng.shuffle(cards);
}

/** Easy ones have the same parts, or as many parts of another size. Hard ones have to be thought about. */
function ladder(rng: Rng, limits: Limits): Fraction[] {
  const count = Math.max(2, limits.cards - 1);
  const most = partsToCompare(limits.parts);
  const all = range(2, most).flatMap((below) => range(1, below - 1).map((above) => ({ above, below })));
  const first = rng.pick(all);
  const isRelated = ({ above, below }: Fraction) =>
    limits.isBare ? lcm(below, first.below) <= 12 && below !== first.below : below === first.below || above === first.above;
  const cards = [first];
  for (const card of rng.shuffle(all.filter(isRelated))) if (cards.length < Math.min(count, 4) && cards.every((other) => isClearlyOther(card, other))) cards.push(card);
  return cards.length < 2 ? ladder(rng, limits) : rng.shuffle(cards);
}

export function planSame(rng: Rng, limits: Limits, looks: readonly Look[], asks: readonly Ask[]): SameRound[] {
  let look: Look | undefined;
  let before = '';
  return range(0, limits.rounds - 1).map((i) => {
    const ask = asks[i % asks.length];
    let cards: Fraction[];
    do cards = ask === 'same' ? twins(rng, limits) : ladder(rng, limits);
    while (JSON.stringify(cards) === before);
    before = JSON.stringify(cards);
    // Petals are hard to compare, and all cards show the same thing: only then half of it is as much everywhere.
    look = lookFor(rng, looks.filter((one) => one !== 'flower'), cards.map(({ below }) => below), look);
    return { mode: 'same', ask, look, taste: taste(rng), cards, isBare: limits.isBare };
  });
}

/** From here on, the numbers are large, and the second one of a sum has whole bars of its own. */
const BIG = 4;
/** Those that have a name as a fraction: eleven tenths to fifteen tenths. */
const NAMED_TENTHS = range(11, 15);
/** Where there are many bars, one alone would be too easy. */
const fewestTenths = (wholes: number) => (wholes >= BIG ? 21 : 11);

export function planTenths(rng: Rng, { rounds, wholes }: Limits): TenthsRound[] {
  const next = deal(rng, wholes === 1 ? range(2, 9) : range(fewestTenths(wholes), wholes * 10 - 1).filter((tenths) => tenths % 10 > 0));
  const numbers = range(1, rounds).map(next).sort((a, b) => a - b);
  const nextFraction = deal(rng, NAMED_TENTHS);
  // Two rounds of each kind, and the bigger number is always the harder one.
  return numbers.map((number, i) => {
    const way = i % 2 === 0 ? 'lay' : 'read';
    const asFraction = way === 'lay' && wholes >= BIG && i % 4 === 2;
    const tenths = asFraction ? nextFraction() : number;
    return { mode: 'tenths', way, tenths, asFraction, room: Math.min(wholes, Math.floor(tenths / 10) + 2) };
  });
}

function sumsOf(sign: SumRound['sign'], wholes: number): SumRound[] {
  const most = wholes * 10;
  const sums = range(1, most).flatMap((a) => range(wholes === 1 ? 1 : 2, wholes >= BIG ? 19 : 9).map((b): SumRound => ({ mode: 'sum', sign, a, b })));
  return sums.filter((sum) => {
    const { a, b } = sum;
    const result = resultOf(sum);
    if (sign === 'plus' ? result > most || result < 3 : result < 1) return false;
    if (b % 10 === 0) return false;
    if (wholes === 1) return true;
    // The best moment: ten slices jump together, or a whole bar is cut.
    return Math.max(a, result) >= fewestTenths(wholes) && a > 10 && (sign === 'plus' ? (a % 10) + (b % 10) >= 10 : a % 10 < b % 10);
  });
}

export function planSums(rng: Rng, { rounds, wholes }: Limits, signs: readonly SumRound['sign'][]): SumRound[] {
  const from = Object.fromEntries(signs.map((sign) => [sign, deal(rng, sumsOf(sign, wholes))]));
  const all = range(0, rounds - 1).map((i) => from[signs[i % signs.length]]());
  // Small numbers first, and still one sign after the other.
  const size = (sum: SumRound) => Math.max(sum.a, resultOf(sum));
  const sorted = Object.fromEntries(signs.map((sign) => [sign, all.filter((sum) => sum.sign === sign).sort((one, other) => size(one) - size(other))]));
  const list = range(0, rounds - 1).map((i) => sorted[signs[i % signs.length]].shift()!);
  // Below one, the last sum is about the whole bar.
  if (wholes === 1 && rounds > 2) {
    const { sign } = list.at(-1)!;
    const b = rng.int(2, 7);
    list[rounds - 1] = sign === 'plus' ? { mode: 'sum', sign, a: 10 - b, b } : { mode: 'sum', sign, a: 10, b };
  }
  return list;
}
