import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';
import { STEP, useGameLoop, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import type { Door } from './crowds.ts';
import { march, marchTime, noteTime, pairsOf } from './march.ts';

interface Marching {
  stage: RefObject<HTMLElement | null>;
  /** Where they go. Null: nobody walks. */
  door: Door | null;
  doorAt(door: Door): Element | null | undefined;
  /** How many walk. */
  count: number;
  env: StageEnv;
  api: StageApi;
  onEnd(door: Door): void;
}

/** Everybody walks through a door. When the menu is open they stand still, and so do their steps. */
export function useMarch({ stage, door, doorAt, count, env, api, onEnd }: Marching): void {
  const walkers = useRef<Animation[]>([]);
  /** Milliseconds since they set off, and how many pairs were heard. */
  const clock = useRef({ time: 0, heard: 0 });
  const finish = useEffectEvent(onEnd);
  const setOff = useEffectEvent((to: Door) => {
    const goal = doorAt(to);
    clock.current = { time: 0, heard: 0 };
    walkers.current = stage.current && goal ? march(stage.current, goal, env.speed) : [];
  });
  useEffect(() => {
    if (door) setOff(door);
  }, [door]);
  useEffect(() => {
    if (!door) return;
    // A shown solution does not wait for those who are on their way.
    if (env.reveal) return finish(door);
    for (const walker of walkers.current) {
      if (env.paused) walker.pause();
      else if (walker.playState === 'paused') walker.play();
    }
  }, [door, env.paused, env.reveal]);

  useGameLoop({
    runs: door !== null && !env.paused && !env.reveal,
    speed: env.speed,
    step: () => void (clock.current.time += STEP * 1000),
    draw: () => {
      const { time, heard } = clock.current;
      if (heard < pairsOf(count) && time >= noteTime(heard)) {
        clock.current.heard++;
        // Softer than the voice that says the number at the same time.
        api.note(72 + 2 * heard, { instrument: 'marimba', seconds: 0.25, volume: 0.4 });
      }
      if (door && time >= marchTime(count)) finish(door);
    },
  });
}
