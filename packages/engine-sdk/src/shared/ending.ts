// The end of a round: the last name is heard, there is time to look, and only then comes the praise.
import { useEffect, useRef } from 'react';
import type { StageApi, StageEnv } from '../types.ts';

/** Milliseconds. So long everybody can look at what was done, and so long they wait for a voice at most. */
const MOMENT = 1300;
const PATIENCE = 5000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Resolves when the voice has finished and there was time to look. A voice that never comes keeps nobody waiting. */
export async function heard(saying: unknown, speed: number): Promise<void> {
  await Promise.race([Promise.all([saying, wait(MOMENT / speed)]), wait(PATIENCE)]);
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
