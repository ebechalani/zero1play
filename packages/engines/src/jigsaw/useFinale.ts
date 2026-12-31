import { useRef, useState } from 'react';
import type { Resource } from '@zero1/core';
import { heard, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';

/** The end of a puzzle: the picture says its name and, when it has one, lets its own sound be heard. */
export function useFinale(resource: Resource | undefined, env: StageEnv, api: StageApi): { isWhole: boolean; finish(): void } {
  const [isWhole, setWhole] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const hasBegun = useRef(false);
  useEnding(isWhole, isHeard, env, api);

  const tell = async () => {
    await heard(resource && api.sayResource(resource), env.speed);
    if (resource && resource.sounds.length > 0) await heard(api.playSound(resource), env.speed);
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
