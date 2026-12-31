// Rounds that are made of pairs, as in memory and in the game with ropes.
import type { Lang, Resource, Rng } from '@zero1/core';
import { nameKey, targetsFor } from '../kit/pictures.ts';

/**
 * Two things of which one can be called like the other: a fire truck is a truck, too, so
 * both words are right for its picture. English says at the end of a name what a thing is,
 * French and Arabic at the beginning. Numbers only look like that: "sixteen" is not a kind
 * of "six", it has to be read to its end.
 */
export function shareAName(a: Resource, b: Resource, lang: Lang): boolean {
  if (a.kind === 'number' && b.kind === 'number') return false;
  const [short, long] = [nameKey(a, lang), nameKey(b, lang)].sort((one, other) => one.length - other.length);
  return short !== '' && (lang === 'en' ? long.endsWith(` ${short}`) : long.startsWith(`${short} `));
}

interface Wishes<Thing> {
  pairs: number;
  rounds: number;
  shuffle: boolean;
  /** Two things that nobody could tell apart in the same round. */
  clash?(a: Thing, b: Thing): boolean;
}

/**
 * The pictures, letters or numbers of every round. Each of them comes up once before any comes up twice. Two
 * that clash wait for each other, even when a round gets smaller by that, but two pictures
 * are the least that make a game.
 */
export function dealPairs<Thing>(rng: Rng, pictures: readonly Thing[], { pairs, rounds, shuffle, clash = () => false }: Wishes<Thing>): Thing[][] {
  const queue = targetsFor(rng, pictures, pairs * rounds, shuffle);
  return Array.from({ length: rounds }, () => {
    const round: Thing[] = [];
    for (const picture of [...queue, ...rng.shuffle(pictures)]) {
      if (round.length === pairs) break;
      if (round.some((other) => other === picture || clash(other, picture))) continue;
      round.push(picture);
      if (queue.includes(picture)) queue.splice(queue.indexOf(picture), 1);
    }
    return round.length > 1 ? round : [...round, pictures.find((picture) => picture !== round[0])!];
  });
}
