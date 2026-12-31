// Two groups of things: which has more? How big the things are never says anything about the answer.
import type { Rng } from '@zero1/core';

/** `small` things lie close together, `big` ones take all the room. Nobody is to be fooled by them. */
export type Look = 'small' | 'plain' | 'big';

export interface Group {
  count: number;
  /** Without a picture they are vinyl balls. */
  pictureId: string | null;
  look: Look;
}

export type Side = 'left' | 'right';

export interface MoreRound {
  mode: 'more';
  /** The group with more, or the one with fewer. */
  ask: 'more' | 'less';
  left: Group;
  right: Group;
  /** Whether "the same" is a possible answer. */
  hasSame: boolean;
  answer: Side | 'same';
  /** Full tens lie in boxes. */
  isInTens: boolean;
  /** Places the things in the same way every time. */
  seed: number;
}

export interface MoreLevel {
  most: number;
  ask: 'more' | 'less' | 'both';
  same: boolean;
}

/** From so many on, things lie in tens. */
const TENS = 10;

/** `count` wishes of which each comes about equally often, in a random order. */
export function deal<T>(rng: Rng, wishes: readonly T[], count: number): T[] {
  const start = rng.shuffle(wishes);
  return rng.shuffle(Array.from({ length: count }, (_, i) => start[i % start.length]));
}

/** Two numbers of things, the smaller one first. The difference gets smaller towards the end of a game. */
export function twoCounts(rng: Rng, most: number, progress: number): [number, number] {
  const least = most > 20 ? 11 : most > 10 ? 6 : most > 5 ? 3 : 1;
  const widest = Math.max(1, Math.round((most - least) * (most > TENS ? 0.45 : 0.75) * (1 - progress)));
  const gap = rng.int(Math.max(1, Math.ceil(widest / 2)), widest);
  const small = rng.int(least, most - gap);
  return [small, small + gap];
}

/** The two looks of a round: alike in the beginning, and later big things here and small ones there. */
const LOOKS: [Look, Look][] = [['plain', 'plain'], ['small', 'big'], ['big', 'small']];

export function planGroups(rng: Rng, { most, ask, same }: MoreLevel, pictures: readonly string[], count: number): MoreRound[] {
  // One round in four is a draw, but never the first one: the question should be clear by then.
  const draws = same && count > 1 ? Math.max(1, Math.round(count / 4)) : 0;
  const isDraw = [false, ...rng.shuffle(Array.from({ length: Math.max(0, count - 1) }, (_, i) => i < draws))];
  const sides = deal<Side>(rng, ['left', 'right'], count);
  const asks = ask === 'both' ? deal<'more' | 'less'>(rng, ['more', 'less'], count) : [];
  const looks = deal(rng, LOOKS.slice(1), count);
  const shelf = rng.shuffle(pictures);
  let before = '';
  return sides.map((answer, i): MoreRound => {
    const progress = count > 1 ? i / (count - 1) : 0;
    let counts = twoCounts(rng, most, progress);
    // The same two groups twice in a row would be dull.
    for (let tries = 0; tries < 8 && counts.join() === before; tries++) counts = twoCounts(rng, most, progress);
    before = counts.join();
    const [small, big] = counts;
    const wants = asks[i] ?? (ask === 'less' ? 'less' : 'more');
    const theirs = wants === 'more' ? { answer: big, other: small } : { answer: small, other: big };
    const equal = rng.pick(counts);
    const isLeft = answer === 'left';
    const look = i === 0 ? LOOKS[0] : looks[i];
    const pictureOf = (nth: number) => (shelf.length === 0 ? null : shelf[(2 * i + nth) % shelf.length]);
    const group = (nth: 0 | 1, own: number): Group => ({ count: isDraw[i] ? equal : own, pictureId: pictureOf(nth), look: look[nth] });
    return {
      mode: 'more',
      ask: wants,
      left: group(0, isLeft ? theirs.answer : theirs.other),
      right: group(1, isLeft ? theirs.other : theirs.answer),
      hasSame: same,
      answer: isDraw[i] ? 'same' : answer,
      isInTens: most > TENS,
      seed: rng.int(1, 2 ** 31 - 1),
    };
  });
}
