import type { Attempt, Difficulty } from '../schema/index.ts';

/* What a stored play says. Everything in this folder reads attempts through these helpers. */

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Milliseconds since 1970. A damaged timestamp counts as long ago, so it cannot spoil the order. */
export function timeOf(timestamp: string): number {
  return Date.parse(timestamp) || 0;
}

/** Oldest first. Opening an activity and leaving it before the first answer is not a play. */
export function inOrder(attempts: readonly Attempt[]): Attempt[] {
  return attempts
    .filter((attempt) => attempt.completed || attempt.questions > 0)
    .map((attempt) => ({ attempt, time: timeOf(attempt.finishedAt) }))
    .sort((a, b) => a.time - b.time)
    .map(({ attempt }) => attempt);
}

export function groupBy<T, K>(items: Iterable<T>, keyOf: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

/** The best result of every finished activity, so playing again can add stars but never take any away. */
export function bestStars(attempts: readonly Attempt[]): Map<string, number> {
  const best = new Map<string, number>();
  for (const { activityId, stars, completed } of attempts) if (completed) best.set(activityId, Math.max(stars, best.get(activityId) ?? 0));
  return best;
}

/** The best result of one activity at each level. A level that was never finished is missing. */
export function starsByLevel(attempts: readonly Attempt[], activityId: string): Partial<Record<Difficulty, number>> {
  const best: Partial<Record<Difficulty, number>> = {};
  for (const play of attempts) if (play.completed && play.activityId === activityId) best[play.difficulty] = Math.max(play.stars, best[play.difficulty] ?? 0);
  return best;
}

/** All stars of one child. Counts activities that were deleted since: earned is earned. */
export function starCount(attempts: readonly Attempt[]): number {
  return [...bestStars(attempts).values()].reduce((sum, stars) => sum + stars, 0);
}

/** Right the first time and without help, 0 to 1. A hint for every question halves the result. */
export function independentAccuracy(play: Attempt): number {
  return play.accuracy * (1 - Math.min(1, play.hints / Math.max(1, play.questions)) / 2);
}

export type Verdict = 'easy' | 'fine' | 'hard';

/** Much slower than usual: a sign of effort, but never enough to judge a play on its own. */
const SLOW = 1.6;

/** Time per question in earlier plays. Undefined until there are two, because one play is no habit. */
function usualPace(plays: readonly Attempt[]): number | undefined {
  const paces = plays
    .filter((play) => play.completed && play.questions > 0)
    .map((play) => play.durationMs / play.questions)
    .sort((a, b) => a - b);
  return paces.length < 2 ? undefined : paces[Math.floor((paces.length - 1) / 2)] || undefined;
}

/** How a play went, or null when it says nothing: no questions, or left without any trouble. */
function judge(play: Attempt, pace: number | undefined): Verdict | null {
  if (play.questions === 0) return null;
  const perQuestion = (count: number) => count / play.questions;
  const struggled = play.accuracy < 0.5 || perQuestion(play.hints) >= 0.5 || perQuestion(play.mistakes) >= 1.5;
  if (!play.completed) return struggled && play.mistakes > 0 ? 'hard' : null;

  const slow = pace !== undefined && perQuestion(play.durationMs) > pace * SLOW;
  if (struggled || (slow && play.accuracy < 0.7)) return 'hard';
  return play.accuracy >= 0.85 && perQuestion(play.hints) <= 0.2 && !slow ? 'easy' : 'fine';
}

export interface JudgedPlay {
  play: Attempt;
  verdict: Verdict;
}

/**
 * Judges the plays of one activity, oldest first. Time is compared with the
 * child's own earlier plays at the same level, never with other children.
 */
export function judgePlays(plays: readonly Attempt[]): JudgedPlay[] {
  return plays.flatMap((play, index) => {
    const earlier = plays.slice(0, index).filter((other) => other.difficulty === play.difficulty);
    const verdict = judge(play, usualPace(earlier));
    return verdict ? [{ play, verdict }] : [];
  });
}
