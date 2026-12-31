// A sheet of paper has room for more than a round on the screen.
import { createRng, type Rng } from '@zero1/core';
import { planHat, type HatRound } from './hat.ts';
import { limitsOf, type RocketRound, type SumsConfig, type SumsLevel } from './logic.ts';
import { makeSums, range, type Sum } from './sums.ts';
import { planTen, type FriendsRound, type TenRound } from './ten.ts';

export const SUMS_ON_PAPER = 30;
export const STORIES_ON_PAPER = 20;

/** The sums of the flight, and more of the same kind. */
export function paperSums(config: SumsConfig, level: SumsLevel, { sums, seed }: RocketRound): Sum[] {
  const more = makeSums(createRng(seed), limitsOf(config, level), SUMS_ON_PAPER - sums.length, sums);
  return [...sums, ...more];
}

/** The same rounds always give the same sheet: the copy with the solutions has to fit. */
const rngOf = (rounds: readonly { answer?: number; steps?: unknown }[]): Rng => {
  let seed = 7;
  for (const letter of JSON.stringify(rounds)) seed = (seed * 31 + letter.charCodeAt(0)) % 2 ** 31;
  return createRng(seed);
};

/** Zero and ten are friends as well. With them there are enough sums for a page without one coming twice. */
const paperFriends = (rng: Rng): FriendsRound[] =>
  rng.sample(range(0, 10).flatMap((have) => [true, false].map((isFirst) => ({ have, isFirst }))), STORIES_ON_PAPER)
    .map(({ have, isFirst }) => ({ mode: 'ten', way: 'friends', have, answer: 10 - have, isFirst, choices: [] }));

export function paperTen(rounds: readonly TenRound[]): TenRound[] {
  const rng = rngOf(rounds);
  return rounds[0].way === 'friends' ? paperFriends(rng) : planTen(rng, rounds[0].way, STORIES_ON_PAPER);
}

export function paperHat(level: SumsLevel, rounds: readonly HatRound[]): HatRound[] {
  const pictures = [...new Set(rounds.flatMap(({ kinds }) => kinds))].filter((id) => id !== null);
  return planHat(rngOf(rounds), { story: level.story, hasColours: level.colours, most: level.most, choices: 4, rounds: STORIES_ON_PAPER }, pictures);
}
