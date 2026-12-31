// What all these games have in common: the last word is said, and then the round is over.
import { useEffect, useEffectEvent, useState } from 'react';
import { heard, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';

/** Says the answer and ends the round as soon as it is solved. */
export function useSaidEnding(isSolved: boolean, say: () => Promise<unknown>, env: StageEnv, api: StageApi) {
  const [isSaid, setSaid] = useState(false);
  const tell = useEffectEvent(async () => {
    await heard(say(), env.speed);
    setSaid(true);
  });
  useEffect(() => {
    if (isSolved) void tell();
  }, [isSolved]);
  useEnding(isSolved, isSaid, env, api);
}

/** Tells screen readers the solution when it is shown. */
export function useToldSolution(isShown: boolean, text: string, api: StageApi) {
  const tell = useEffectEvent(() => api.announce(text));
  useEffect(() => {
    if (isShown) tell();
  }, [isShown]);
}

/** Keys that belong to the whole game, whatever has the focus. Combined with others they are commands of the browser. */
export function useKeys(isActive: boolean, onKey: (event: KeyboardEvent) => boolean) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (onKey(event)) event.preventDefault();
  });
  useEffect(() => {
    if (!isActive) return;
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [isActive]);
}
