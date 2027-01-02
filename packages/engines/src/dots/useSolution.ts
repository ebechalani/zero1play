// The shown solution goes on from the last dot of the child, so slowly that an eye can follow the line.
import { useEffect, useEffectEvent, useState } from 'react';
import { useShownSteps, type StageEnv } from '@zero1/engine-sdk';

/** Milliseconds from dot to dot. Many dots together take no longer than `SHOWING`, so that the picture can be looked at. */
const PACE = 450;
const SHOWING = 3800;

export function useSolution(count: number, joined: number, env: StageEnv, joinTo: (dots: number) => void) {
  const [begun, setBegun] = useState<number | null>(null);
  if (env.reveal && begun === null) setBegun(joined);
  const from = begun ?? 0;
  const left = Math.max(1, count - from);
  const steps = useShownSteps(left, Math.min(PACE, (SHOWING / left) * env.speed), env);
  const follow = useEffectEvent(() => joinTo(Math.min(count, from + steps)));
  useEffect(() => {
    if (steps > 0) follow();
  }, [steps]);
}
