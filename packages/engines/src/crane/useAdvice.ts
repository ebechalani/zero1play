// Help is for one thing: first which one it is, then its place and the way there. The next thing is the child's again.
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import type { StageEnv } from '@zero1/engine-sdk';
import type { CraneRound } from './logic.ts';
import { advise, waysFrom, type Trip } from './world.ts';

export interface Advice extends Trip {
  /** Not only which thing, but also where it belongs. */
  showsPlace: boolean;
}

interface AdviceOptions {
  round: CraneRound;
  env: StageEnv;
  places: readonly number[];
  goals: readonly number[];
  /** The thing on the magnet, or the one to which the crane is on its way. */
  current: number | null;
  /** Somebody has asked for help, and this is it. */
  onHelp(advice: Advice): void;
}

export function useAdvice({ round, env, places, goals, current, onHelp }: AdviceOptions): Advice | null {
  const [help, setHelp] = useState<Advice | null>(null);
  if (help && places[help.thing] === help.to) setHelp(null);

  const given = useRef(0);
  const give = useEffectEvent(() => {
    const asked = env.hint - given.current;
    const trip = asked > 0 ? advise(round, places, goals, current) : null;
    if (!trip) return;
    given.current = env.hint;
    // On the first level the plan shows the thing on the magnet all the time. Help has to say more than that.
    const isKnown = help?.thing === trip.thing || (env.difficulty === 1 && trip.thing === current);
    const advice = { ...trip, showsPlace: asked > 1 || isKnown };
    setHelp(advice);
    onHelp(advice);
  });
  useEffect(() => {
    if (env.hint > 0) give();
  }, [env.hint]);

  return useMemo(() => {
    if (!help || env.reveal) return null;
    const way = waysFrom(round, places.filter((_, i) => i !== help.thing), places[help.thing]).get(help.to);
    if (way) return { ...help, way };
    // Something has been put in the way since then.
    const trip = advise(round, places, goals, help.thing);
    return trip && { ...trip, showsPlace: help.showsPlace };
  }, [help, env.reveal, round, places, goals]);
}
