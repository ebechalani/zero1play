// What all these games have in common: the task is said, and the answer is said before the round ends.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';

/** Says the task when the round begins, as soon as the child can play. */
export function useSaidTask(say: () => unknown, env: Pick<StageEnv, 'paused' | 'reveal'>) {
  const isSaid = useRef(false);
  const tell = useEffectEvent(say);
  useEffect(() => {
    if (env.paused || env.reveal || isSaid.current) return;
    isSaid.current = true;
    tell();
  }, [env.paused, env.reveal]);
}

/** Says the answer and ends the round as soon as it is solved. Whoever listens hears the solution when it is shown. */
export function useSaidEnding(isSolved: boolean, answer: string, say: () => Promise<unknown>, env: StageEnv, api: StageApi) {
  const [isSaid, setSaid] = useState(false);
  const tell = useEffectEvent(async () => {
    await heard(say(), env.speed);
    setSaid(true);
  });
  useEffect(() => {
    if (isSolved) void tell();
  }, [isSolved]);
  useEnding(isSolved, isSaid, env, api);
  const show = useEffectEvent(() => api.announce(answer));
  useEffect(() => {
    if (env.reveal) show();
  }, [env.reveal]);
}

const SCALE = [0, 2, 4, 7, 9];
/** Every part sounds a little higher than the one before, and all of them sound well together. */
export const pitchOf = (count: number) => 60 + 12 * Math.floor(count / SCALE.length) + SCALE[count % SCALE.length];
