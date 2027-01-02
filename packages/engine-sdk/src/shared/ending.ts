// The end of a round: the last name is heard, there is time to look, and only then comes the praise.
import { useEffect, useRef, useState } from 'react';
import type { StageApi, StageEnv } from '../types.ts';
import { pass } from './clock.ts';

/** Milliseconds. So long everybody can look at what was done, and so long they wait for a voice at most. */
const MOMENT = 1300;
const PATIENCE = 5000;

/** Resolves when the voice has finished and there was time to look. A voice that never comes keeps nobody waiting. The time behind a menu does not count. */
export async function heard(saying: unknown, speed: number): Promise<void> {
  await Promise.race([Promise.all([saying, pass(MOMENT / speed)]), pass(PATIENCE)]);
}

/**
 * Ends the round, once. That everything is right is told immediately, so nobody loses it who leaves
 * now. The round is complete when its last word was heard. While the game is paused nobody would
 * notice, so that waits.
 */
export function useEnding(isRight: boolean, isHeard: boolean, { paused, reveal }: Pick<StageEnv, 'paused' | 'reveal'>, api: Pick<StageApi, 'markSolved' | 'complete'>) {
  const isReported = useRef(false);
  useEffect(() => {
    if (isRight && !reveal) api.markSolved();
  }, [isRight, reveal, api]);
  useEffect(() => {
    if (!isRight || !isHeard || paused || reveal || isReported.current) return;
    isReported.current = true;
    api.complete();
  }, [isRight, isHeard, paused, reveal, api]);
}

/** The player leaves a shown solution on the screen for so many milliseconds. Then it goes on by itself. */
export const ANSWER_TIME = 7000;
/** A moment to look up before the first step, and one to see that everything is there after the last. */
const LOOKING = 1500;

/** The time for every step of a shown solution: as long as wished, but also a long one is over before the player goes on. */
export const showPace = (steps: number, wished: number) => Math.min(wished, (ANSWER_TIME - LOOKING) / Math.max(1, steps));

/** Milliseconds to look up before the first step of a solution. */
const LOOKING_UP = 700;

/**
 * How many steps of the shown solution can be seen by now: none before it is asked for, then one after the other, at
 * most `wished` milliseconds apart. Every step has its time from the beginning on, so that a slow computer leaves out a
 * picture instead of being late in the end. The solution stands still while a menu is open. `count` must not change
 * while it is shown: count from what the child has done so far.
 */
export function useShownSteps(count: number, wished: number, { reveal, held, speed }: Pick<StageEnv, 'reveal' | 'held' | 'speed'>): number {
  const [shown, setShown] = useState(0);
  /** For how long the solution was seen, without the breaks. */
  const seen = useRef(0);
  // Never nothing: a step that is exactly due could not be told from one that is not.
  const pace = Math.max(1, showPace(count, wished / speed));
  useEffect(() => {
    if (!reveal || held || shown >= count) return;
    const since = performance.now();
    const time = () => seen.current + performance.now() - since;
    const due = () => 1 + Math.floor((time() - LOOKING_UP) / pace);
    // A timer can ring a hair too early, and a step has to follow all the same.
    const timer = setTimeout(() => setShown(Math.min(count, Math.max(shown + 1, due()))), Math.max(0, LOOKING_UP + shown * pace - seen.current));
    return () => {
      clearTimeout(timer);
      seen.current = time();
    };
  }, [reveal, held, shown, count, pace]);
  return reveal ? shown : 0;
}
