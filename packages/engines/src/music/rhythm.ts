// Rhythms are written as a word: L is a long beat, s a short one that is half as long, - a pause as
// long as a long beat and . one as long as a short beat.
import type { Difficulty } from '@zero1/core';

const UNITS: Record<string, number> = { L: 2, s: 1, '-': 2, '.': 1 };

export const RHYTHMS: Record<Difficulty, string[]> = {
  1: ['LLL', 'LL-L', 'L-LL', 'LLLL', 'L-L-L', 'LLL-L', 'LL-LL'],
  2: ['ssL', 'LssL', 'ssLL', 'LLssL', 'ssLssL', 'LssLL', 'ss-ssL', 'LL-ssL'],
  3: ['LssLssL', 'ssssLL', 'sLsLL', 'LssL-L', 'L.sL.sL', 'ssLssLL', 'LL-ssssL', 'ssLss-sL', 'sLssLL', 'LsLssL'],
};

export interface Beat {
  /** When it comes, in short beats from the start. */
  at: number;
  isLong: boolean;
}
export interface Rhythm {
  beats: Beat[];
  /** Where the pauses are. */
  rests: number[];
  /** Length of everything. */
  units: number;
}

export function readRhythm(pattern: string): Rhythm {
  const rhythm: Rhythm = { beats: [], rests: [], units: 0 };
  for (const sign of pattern) {
    if (sign === 'L' || sign === 's') rhythm.beats.push({ at: rhythm.units, isLong: sign === 'L' });
    else rhythm.rests.push(rhythm.units + UNITS[sign]! / 2);
    rhythm.units += UNITS[sign]!;
  }
  return rhythm;
}
/** Where a ball lands that hops along the line, on every beat and in every pause. */
export function landingsOf(pattern: string): { at: number; middle: number; sign: string }[] {
  let at = 0;
  return [...pattern].map((sign) => {
    const landing = { at, middle: at + UNITS[sign]! / 2, sign };
    at += UNITS[sign]!;
    return landing;
  });
}
export const countBeats = (pattern: string) => pattern.replace(/[^Ls]/g, '').length;

/** How much shorter or longer than meant a wait may be. The youngest need the most kindness. */
const KIND: Record<Difficulty, [shortest: number, longest: number]> = { 1: [0.5, 1.7], 2: [0.56, 1.62], 3: [0.62, 1.52] };
/** How many times as long one wait may be as another that is meant to be the same. */
const EVEN: Record<Difficulty, number> = { 1: 2.4, 2: 2.1, 3: 1.9 };
/** A wait that is meant to be twice as long has to be this much longer: 2 to the power of it, which is about a third. */
const DIFFERENCE = 0.42;

export interface Judgement {
  isRight: boolean;
  /** Where every beat of the child stands on the line of the friend, in short beats. */
  places: number[];
  /** Did this beat come when it should, seen from the one before? */
  fits: boolean[];
}

const gaps = (times: readonly number[]) => times.slice(1).map((time, i) => time - times[i]!);
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/**
 * Compares the waits between the beats and not the speed: whoever plays everything slower or faster is
 * right as well. `wanted` counts in short beats, `played` in milliseconds.
 */
export function judge(wanted: readonly number[], played: readonly number[], level: Difficulty): Judgement {
  const [meant, done] = [gaps(wanted), gaps(played)];
  const count = Math.min(meant.length, done.length);
  const pace = sum(done.slice(0, count)) / Math.max(1, sum(meant.slice(0, count))) || 1;
  const [shortest, longest] = KIND[level];
  const isWrong = done.slice(0, count).map((wait, i) => wait < meant[i]! * pace * shortest || wait > meant[i]! * pace * longest);
  // A long wait that is no longer than a short one is no long wait, even if both are nearly right.
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < count; j++) if (meant[i]! > meant[j]! && done[i]! < done[j]! * (meant[i]! / meant[j]!) ** DIFFERENCE) isWrong[i] = true;
  }
  // Waits that differ far too much: the one that is further from the pace is to blame.
  const speeds = done.slice(0, count).map((wait, i) => Math.log(wait / meant[i]! / pace));
  for (const one of speeds.keys()) {
    for (const other of speeds.keys()) if (speeds[one]! - speeds[other]! > Math.log(EVEN[level])) isWrong[speeds[one]! > -speeds[other]! ? one : other] = true;
  }
  const fits = played.map((_, i) => i < wanted.length && !isWrong[i - 1]);
  return { isRight: played.length === wanted.length && fits.every(Boolean), places: played.map((time) => (time - played[0]!) / pace + wanted[0]!), fits };
}
