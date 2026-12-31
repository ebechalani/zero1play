import { useEffect, useEffectEvent, useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { farFrom, stepTo } from './ground.ts';
import type { GardenRound } from './plan.ts';

/** Milliseconds from one stone to the next. A long way does not take longer than this in all. */
const STEP_TIME = 190;
const LONGEST = 850;

interface WalkOptions {
  round: GardenRound;
  env: StageEnv;
  api: StageApi;
  /** The friend stands on this stone and waters it. */
  onWater(stone: number): void;
}

/** The friend walks from stone to stone to wherever it is sent. Sent there twice, it waters the stone when it arrives. */
export function useWalk({ round, env, api, onWater }: WalkOptions) {
  const [at, setAt] = useState(round.start);
  const [goal, setGoal] = useState({ stone: round.start, waters: false });
  const water = useEffectEvent(onWater);
  const { reducedMotion, speed, paused } = env;
  const isThere = at === goal.stone;
  const pace = Math.min(STEP_TIME, LONGEST / Math.max(1, farFrom(round, at, goal.stone))) / speed;

  const step = useEffectEvent(() => {
    // Calm eyes see where the friend goes, without anything in between.
    setAt(reducedMotion ? goal.stone : stepTo(round, at, goal.stone));
    api.sfx('step');
  });
  // The first step begins at once.
  const [isWalking, setWalking] = useState(false);
  useEffect(() => {
    if (paused) return;
    if (isThere) {
      const timer = setTimeout(() => setWalking(false), isWalking ? pace : 0);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => {
      setWalking(true);
      step();
    }, isWalking && !reducedMotion ? pace : 0);
    return () => clearTimeout(timer);
  }, [at, isThere, goal.stone, isWalking, pace, reducedMotion, paused]);

  const hasArrived = isThere && !isWalking;
  useEffect(() => {
    if (!hasArrived || !goal.waters) return;
    setGoal(({ stone }) => ({ stone, waters: false }));
    water(goal.stone);
  }, [hasArrived, goal]);

  return {
    at,
    goal: goal.stone,
    hasArrived,
    /** Milliseconds of the step that is being made. */
    pace: reducedMotion ? 0 : pace,
    goTo: (stone: number) => setGoal((before) => (before.stone === stone ? before : { stone, waters: false })),
    /** As soon as it is there. */
    water: () => setGoal(({ stone }) => ({ stone, waters: true })),
  };
}
