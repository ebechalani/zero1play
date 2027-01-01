import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useLater, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { isConsumer, type Placed } from './parts.ts';
import { simulate, type Result, type Settings } from './solver.ts';

/** So long the sound for "right" has the word, before the thing that begins to work is heard. */
const AFTER_PRAISE = 700;

/** What flows on the board, and a sound for everything that begins to work. */
export function useCurrent(parts: readonly Placed[], { closed, out }: Settings, env: Pick<StageEnv, 'held'>, api: Pick<StageApi, 'note' | 'sfx'>, isPraised = false): Result {
  const { later } = useLater(env.held);
  const result = useMemo(() => simulate(parts, { closed, out }), [parts, closed, out]);
  const before = useRef<ReadonlySet<string>>(new Set());
  const listen = useEffectEvent(() => {
    const working = parts.filter(({ id, kind }) => isConsumer(kind) && result.readings.get(id)!.power > 0);
    const fresh = working.filter(({ id }) => !before.current.has(id));
    before.current = new Set(working.map(({ id }) => id));
    if (fresh.length === 0) return;
    const sound = () =>
      fresh.forEach(({ kind, mark = 0 }) => {
        if (kind === 'motor') api.sfx('whoosh');
        else if (kind === 'buzzer') api.note(58, { instrument: 'trumpet', seconds: 0.7, volume: 0.45 });
        else api.note(76 + [0, 3, 7][mark], { instrument: 'harp', seconds: 0.5, volume: 0.6 });
      });
    if (isPraised) later(sound, AFTER_PRAISE);
    else sound();
  });
  useEffect(() => listen(), [result]);
  const isShort = result.shorted.length > 0;
  const bang = useEffectEvent(() => api.sfx('bump'));
  useEffect(() => {
    if (isShort) bang();
  }, [isShort]);
  return result;
}

/** A push button springs back after this time. */
const PRESS = 1400;

/** Switches stay as they were left, and push buttons spring back. */
export function useSwitches({ speed, held }: Pick<StageEnv, 'speed' | 'held'>) {
  const { later } = useLater(held);
  const [closed, setClosed] = useState<readonly string[]>([]);
  const [pressed, setPressed] = useState<{ id: string; at: number } | null>(null);
  useEffect(() => (pressed ? later(() => setPressed(null), PRESS / speed) : undefined), [pressed, speed, later]);
  const all = useMemo(() => (pressed ? [...closed, pressed.id] : closed), [closed, pressed]);
  const press = ({ id, kind }: Placed) => {
    if (kind === 'push') setPressed({ id, at: (pressed?.at ?? 0) + 1 });
    else setClosed(closed.includes(id) ? closed.filter((other) => other !== id) : [...closed, id]);
  };
  return { closed: all, press };
}
