// The end of a round, and what stands still behind a menu.
import { useEffect, useEffectEvent, useState, type RefObject } from 'react';
import { useEnding, useLater, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { hopAll } from './hop.ts';

/** Milliseconds: the wave through the picture has gone by, and nobody waits longer than this for a voice. */
const WAVE = 1700;
const PATIENCE = 5000;

/** The last name is heard, everything hops for joy, and only then comes the praise. */
export function useJoy(isRight: boolean, say: () => Promise<unknown>, stage: RefObject<HTMLElement | null>, things: readonly { x: number }[], env: StageEnv, api: StageApi) {
  const [isHeard, setHeard] = useState(false);
  const { wait } = useLater(env.held);
  const cheer = useEffectEvent(async () => {
    hopAll(stage.current, things, env);
    await Promise.race([Promise.all([say(), wait(WAVE / env.speed)]), wait(PATIENCE)]);
    setHeard(true);
  });
  useEffect(() => {
    if (isRight) void cheer();
  }, [isRight]);
  useEnding(isRight, isHeard, env, api);
}

/** Behind a menu nothing moves: whatever hops, beats or wanders stops where it is and goes on afterwards. */
export function useStill(stage: RefObject<HTMLElement | null>, isHeld: boolean) {
  useEffect(() => {
    if (!isHeld) return;
    const moving = stage.current?.getAnimations({ subtree: true }).filter(({ playState }) => playState === 'running') ?? [];
    moving.forEach((animation) => animation.pause());
    return () => moving.forEach((animation) => animation.play());
  }, [isHeld, stage]);
}
