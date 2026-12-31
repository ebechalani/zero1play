import { useEffect, useEffectEvent, useState } from 'react';
import type { Run, Step } from './world.ts';

interface Walk {
  run: Run;
  /** How many steps were walked. */
  done: number;
  /** Goes on by itself. Otherwise every press is one step. */
  playing: boolean;
  /** Milliseconds for one step. */
  pace: number;
  /** After the last step. A missed walk ends with the robot going home, and then there is no walk any more. */
  end: 'arrived' | 'missed' | null;
}

/** Before the first step, and before the robot goes home, in steps. */
const START_AFTER = 0.4;
const HOME_AFTER = 2.4;

interface WalkOptions {
  paused: boolean;
  onStep(step: Step, number: number): void;
  /** Called once for every walk that comes to its end, by itself or one step at a time. */
  onEnd(run: Run, playing: boolean): void;
}

/** Lets the robot walk: by itself, or step by step. A pause stops it where it is. */
export function useWalk({ paused, onStep, onEnd }: WalkOptions) {
  const [walk, setWalk] = useState<Walk | null>(null);

  const take = (walk: Walk) => {
    setWalk({ ...walk, done: walk.done + 1 });
    onStep(walk.run.steps[walk.done], walk.done + 1);
  };
  const advance = useEffectEvent(take);
  const finish = useEffectEvent((walk: Walk) => {
    setWalk({ ...walk, end: walk.run.success ? 'arrived' : 'missed' });
    onEnd(walk.run, walk.playing);
  });

  useEffect(() => {
    if (!walk || paused || walk.end === 'arrived') return;
    const { run, done, playing, pace, end } = walk;
    let wait: number;
    let next: () => void;
    if (end) [wait, next] = [pace * HOME_AFTER, () => setWalk(null)];
    else if (done === run.steps.length) [wait, next] = [pace, () => finish(walk)];
    else if (playing) [wait, next] = [done === 0 ? pace * START_AFTER : pace, () => advance(walk)];
    else return;
    const timer = setTimeout(next, wait);
    return () => clearTimeout(timer);
  }, [walk, paused]);

  return {
    walk,
    /** Starts a walk. With `playing: false` it takes only the first step. */
    start(run: Run, { playing, pace }: Pick<Walk, 'playing' | 'pace'>) {
      const fresh: Walk = { run, done: 0, playing, pace, end: null };
      if (playing || run.steps.length === 0) setWalk(fresh);
      else take(fresh);
    },
    /** One more step of a walk that waits. */
    step() {
      if (walk && !walk.end && walk.done < walk.run.steps.length) take(walk);
    },
    /** From now on it goes by itself. */
    go() {
      setWalk((now) => now && !now.end ? { ...now, playing: true } : now);
    },
    stop: () => setWalk(null),
  };
}
