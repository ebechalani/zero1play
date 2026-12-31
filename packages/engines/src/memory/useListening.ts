// What a card sounds like, and which one sounds just now.
import { useEffect, useRef, useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import type { MemoryCard } from './logic.ts';
import { LADDER } from './tunes.ts';

/** Milliseconds between two notes, and for how long the last one rings. */
const NOTE = 260;
const RING = 420;
/** A recording can be heard at least and at most this long before the card shows what it was. */
const SHORTEST = 900;
const LONGEST = 2600;
/** So long two cards of sounds stay open before they are compared. */
export const LISTEN = 1250;

export function useListening(env: Pick<StageEnv, 'resource' | 'speed'>, api: Pick<StageApi, 'note' | 'playSound'>) {
  const [sounding, setSounding] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => timers.current.splice(0).forEach(clearTimeout);
  useEffect(() => stop, []);

  const listen = ({ key, resourceId, tune }: MemoryCard) => {
    stop();
    setSounding(key);
    const later = (ms: number, what: () => void) => timers.current.push(setTimeout(what, ms / env.speed));
    const end = () => setSounding((now) => (now === key ? null : now));
    if (tune) {
      tune.steps.forEach((step, i) => later(i * NOTE, () => api.note(LADDER[step]!, { instrument: tune.instrument, seconds: 0.35 })));
      return later(tune.steps.length * NOTE + RING, end);
    }
    const resource = env.resource(resourceId);
    const from = performance.now();
    later(LONGEST, end);
    if (resource) void api.playSound(resource).then(() => later(SHORTEST - (performance.now() - from) * env.speed, end));
  };
  return { sounding, listen };
}
