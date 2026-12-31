// Which row of letters or numbers a round is about, and what else drifts by.
import type { Lang, Rng } from '@zero1/core';
import { alphabetOf } from './alphabet.ts';
import type { FlightConfig, FlightLevel, FlightRound, Sign } from './logic.ts';

/** Three digits still fit on a flag. */
const HIGHEST = 999;
/** With them, every wish of a teacher for clouds can be fulfilled. */
const DECOYS = 6;
/** Seconds in which a cloud crosses the sky. */
export const CROSSING = { slow: 17, medium: 12, fast: 9 };

/** `signs[given]` is the first that the child looks for. */
interface Row {
  signs: Sign[];
  given: number;
  /** What is added each time. Nobody adds letters. */
  rule: number | null;
}

/** The place of this round when all rounds share a long way evenly. */
const spread = (round: number, rounds: number, last: number) => (rounds < 2 ? 0 : Math.round((round * last) / (rounds - 1)));

/** A stretch of the alphabet or of the numbers from 1. Together the rounds go through all of it. */
function stretch(rng: Rng, line: readonly Sign[], round: number, rounds: number, { flags, guide, backwards, anywhere }: FlightLevel): Row {
  const isBack = backwards && round % 2 === 1;
  const way = isBack ? line.toReversed() : line;
  // Without a sign to begin with, nobody could know where it starts. Two of them show that it goes backwards.
  const given = isBack ? 2 : guide ? 0 : 1;
  const wanted = Math.min(flags, line.length - 2);
  const last = line.length - wanted - given;
  const start = anywhere ? Math.floor((last * (round + rng.next())) / rounds) : spread(round, rounds, last);
  // In the first level the letter before comes along, except where there is none.
  const before = guide && !isBack && start > 0 ? 1 : 0;
  const signs = way.slice(start - before, start + given + wanted);
  return { signs, given: given + before, rule: typeof line[0] === 'number' ? (isBack ? -1 : 1) : null };
}

/** A row of numbers that grows or shrinks by the same amount. The first two are there, so everybody can see by how much. */
function leaps(rng: Rng, step: number, round: number, level: FlightLevel, isTable: boolean): Row {
  const size = Math.abs(step);
  const count = Math.min(level.flags + 2, Math.floor(HIGHEST / size));
  const room = HIGHEST - size * count;
  let first = size;
  if (level.anywhere && !isTable) first += rng.int(1, Math.min(size === 1 ? 60 : size * 4, room));
  // The first time a table is said from its beginning.
  else if (isTable && count < 10 && round > 0) first += size * rng.int(0, Math.min(10 - count, Math.floor(room / size)));
  const numbers = Array.from({ length: count }, (_, i) => first + i * size);
  return { signs: step < 0 ? numbers.toReversed() : numbers, given: 2, rule: step };
}

/** What a child might take for the next number: a neighbour, one step too far, the one before, two digits that changed places. */
function numberDecoys(next: number, step: number, highest: number): number[] {
  const swapped = next > 9 && next < 100 ? Number([...String(next)].toReversed().join('')) : next + 3;
  return [next + step, next + 1, next - step, next - 1, swapped, next + 10, next - 10, next + 2, next - 2, next + 4, next + 5, next - 4].filter((value) => value > 0 && value <= highest);
}

function decoysFor({ signs, rule }: Row, place: number, line: readonly Sign[] | null, rng: Rng): Sign[] {
  const next = signs[place];
  const near: Sign[] =
    typeof next === 'number'
      ? numberDecoys(next, rule!, line?.length ?? HIGHEST)
      : [1, -1, 2, -2, 3, -3].flatMap((far) => line![line!.indexOf(next) + far] ?? []);
  const others = [...new Set(near)].filter((sign) => sign !== next).slice(0, DECOYS);
  return [...others, ...rng.sample((line ?? []).filter((sign) => sign !== next && !others.includes(sign)), DECOYS - others.length)];
}

export function planFlight(config: FlightConfig, level: FlightLevel, rounds: number, lang: Lang, rng: Rng): FlightRound[] {
  const { mode, table } = config;
  const line: Sign[] | null =
    mode === 'letters' ? alphabetOf(lang, config.letters === 'small') : mode === 'numbers' ? Array.from({ length: level.highest }, (_, i) => i + 1) : null;
  // Difficult rows come last, as in the list. A table is also said backwards once everybody knows it.
  const steps = table > 0 ? (level.backwards ? [table, -table] : [table]) : level.steps;
  return Array.from({ length: rounds }, (_, round) => {
    const row = line ? stretch(rng, line, round, rounds, level) : leaps(rng, steps[round % steps.length], round, level, table > 0);
    return {
      ...row,
      decoys: row.signs.slice(row.given).map((_, i) => decoysFor(row, row.given + i, line, rng)),
      rule: mode === 'steps' ? row.rule : null,
      clouds: level.clouds,
      guide: level.guide,
      // The wind freshens a little from round to round.
      crossing: CROSSING[level.speed] * (1 - Math.min(0.24, 0.06 * round)),
      bobs: level.bobs,
      craft: level.craft,
      seed: rng.int(1, 1e9),
    };
  });
}
