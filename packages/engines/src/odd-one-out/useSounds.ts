import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { Resource } from '@zero1/core';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';

/** Milliseconds: before the first one, and at least so long for each of them, also when nothing can be heard. */
const BEFORE = 700;
const EACH = 900;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Plays the sounds of all things, one after the other, as soon as the friend has finished. Returns who is heard now, and how to begin again or stop. */
export function useSounds(resources: readonly (Resource | undefined)[], isOn: boolean, { speed }: Pick<StageEnv, 'speed'>, api: Pick<StageApi, 'say' | 'playSound' | 'sayResource'>) {
  const [turn, setTurn] = useState(0);
  const [heard, setHeard] = useState<number | null>(null);
  const stop = useRef(() => {});
  const play = useEffectEvent(async (isGone: () => boolean) => {
    await wait(turn === 0 ? BEFORE / speed : 0);
    if (isGone()) return;
    // Saying nothing means waiting for the end of whatever is being said.
    await api.say('');
    for (const [i, resource] of resources.entries()) {
      if (isGone()) return;
      setHeard(i);
      const sound = resource && api.playSound(resource).then((wasHeard) => (wasHeard ? undefined : api.sayResource(resource)));
      await Promise.all([sound, wait(EACH / speed)]);
    }
    if (!isGone()) setHeard(null);
  });
  useEffect(() => {
    if (!isOn) return;
    let isGone = false;
    void play(() => isGone);
    stop.current = () => {
      isGone = true;
      setHeard(null);
    };
    return () => stop.current();
  }, [isOn, turn]);
  /** A hint in words is heard alone. */
  return { heard, again: () => setTurn(turn + 1), stop: () => stop.current() };
}
