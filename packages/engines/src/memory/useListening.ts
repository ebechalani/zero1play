// What a card sounds like, and which one sounds just now.
import { useEffect, useRef, useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import type { MemoryCard, MemoryConfig } from './logic.ts';
import { LADDER } from './tunes.ts';

/** Milliseconds between two notes, and for how long the last one rings. */
const NOTE = 260;
const RING = 420;
/** A recording can be heard at least and at most this long before the card shows what it was. */
const SHORTEST = 900;
const LONGEST = 2600;
/** Milliseconds that cards need to be heard before they are compared. */
export const listenFor = ({ pairing }: Pick<MemoryConfig, 'pairing'>): number => (pairing === 'sounds' ? 1250 : 0);

export function useListening(env: Pick<StageEnv, 'resource' | 'speed' | 'paused'>, api: Pick<StageApi, 'note' | 'playSound'>) {
  const [sounding, setSounding] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stopped = useRef<() => void>(undefined);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    stopped.current?.();
  };
  // Nothing sounds after the game has gone or while it stands still.
  useEffect(() => {
    if (env.paused) setSounding(null);
    return stop;
  }, [env.paused]);

  /** Lets a card sound. The promise ends when it is quiet again, or when another card sounds. */
  const listen = ({ key, resourceId, tune }: MemoryCard) =>
    new Promise<void>((resolve) => {
      stop();
      setSounding(key);
      const later = (ms: number, what: () => void) => timers.current.push(setTimeout(what, ms / env.speed));
      const end = () => {
        setSounding((now) => (now === key ? null : now));
        resolve();
      };
      stopped.current = resolve;
      if (tune) {
        tune.steps.forEach((step, i) => later(i * NOTE, () => api.note(LADDER[step]!, { instrument: tune.instrument, seconds: 0.35 })));
        return later(tune.steps.length * NOTE + RING, end);
      }
      const resource = env.resource(resourceId);
      const from = performance.now();
      later(LONGEST, end);
      const isMine = timers.current;
      if (resource) void api.playSound(resource).then(() => isMine === timers.current && later(SHORTEST - (performance.now() - from) * env.speed, end));
    });
  return { sounding, listen };
}
