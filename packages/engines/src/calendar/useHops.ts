import { useEffect, useEffectEvent, useState } from 'react';
import { showPace, type StageEnv } from '@zero1/engine-sdk';

/** Milliseconds from one step to the next. */
const PACE = 430;

interface Hops {
  steps: number;
  isGoing: boolean;
  pace?: number;
  env: Pick<StageEnv, 'speed' | 'paused' | 'reveal' | 'reducedMotion'>;
  /** Heard at every step, from 1. */
  onStep(step: number): void;
}

/** Steps that are counted one by one, as soon as the answer is known. In calm mode everything is there at once. */
export function useHops({ steps, isGoing, pace = PACE, env, onStep }: Hops): number {
  const [step, setStep] = useState(0);
  const tell = useEffectEvent(onStep);
  const isWalking = isGoing && !env.reducedMotion && step < steps && (!env.paused || env.reveal);
  useEffect(() => {
    if (!isWalking) return;
    const timer = setTimeout(() => {
      setStep(step + 1);
      tell(step + 1);
    }, showPace(steps, pace / env.speed));
    return () => clearTimeout(timer);
  }, [isWalking, step, steps, pace, env.speed]);
  return isGoing && env.reducedMotion ? steps : step;
}
