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

/** Completes the round, once. While the game is paused nobody would notice, so it waits. */
export function useEnding(isOver: boolean, { paused, reveal }: Pick<StageEnv, 'paused' | 'reveal'>, api: Pick<StageApi, 'complete'>) {
  const isReported = useRef(false);
  useEffect(() => {
    if (!isOver || paused || reveal || isReported.current) return;
    isReported.current = true;
    api.complete();
  }, [isOver, paused, reveal, api]);
}
