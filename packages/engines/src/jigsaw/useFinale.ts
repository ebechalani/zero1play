import { useRef, useState } from 'react';
import type { Resource } from '@zero1/core';
import { heard, useEnding, useLater, type StageApi, type StageEnv } from '@zero1/engine-sdk';

/** Milliseconds until the last piece lies still. Only then the picture is named. */
const LANDED = 600;
/** Between its name and its own sound. */
const BREATH = 150;

/** The end of a puzzle: the picture says its name and, when it has one, lets its own sound be heard. */
export function useFinale(resource: Resource | undefined, env: StageEnv, api: StageApi): { isWhole: boolean; finish(): void } {
  const [isWhole, setWhole] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const hasBegun = useRef(false);
  useEnding(isWhole, isHeard, env, api);

  // Behind a menu nobody speaks, so the next thing to be heard waits until it is closed.
  const { wait } = useLater(env.held);
  const tell = async () => {
    await wait(LANDED / env.speed);
    await heard(resource && api.sayResource(resource), env.speed);
    if (resource && resource.sounds.length > 0) {
      await wait(BREATH);
      await heard(api.playSound(resource), env.speed);
    }
    setHeard(true);
  };
  return {
    isWhole,
    finish() {
      if (hasBegun.current) return;
      hasBegun.current = true;
      setWhole(true);
      void tell();
    },
  };
}
