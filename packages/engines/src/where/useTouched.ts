// Whoever touches the furniture gets an answer as well: it wobbles and says what it is.
import { useEffect, useState, type PointerEvent } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { bodyOf, type Layout, type Standing } from './layout.ts';
import type { World } from './places.ts';
import type { Frame } from './SceneView.tsx';
import { MARK_NAMES } from './strings.ts';

/** Milliseconds, as long as the movement in where.css. */
const WOBBLE = 500;

interface Options {
  layout: Layout;
  frame: Frame;
  /** Only needed to name the person. */
  person?: World['person'];
  env: Pick<StageEnv, 'paused' | 'speed'>;
  api: Pick<StageApi, 'say' | 'sfx'>;
}

export function useTouched({ layout, frame, person, env, api }: Options) {
  const { spoken } = useLocale();
  const [touched, setTouched] = useState<number | null>(null);
  useEffect(() => {
    if (touched === null) return;
    const timer = setTimeout(() => setTouched(null), WOBBLE / env.speed);
    return () => clearTimeout(timer);
  }, [touched, env.speed]);

  const all: Standing[] = [...layout.marks, ...(layout.person ? [layout.person] : [])];
  const onPointerUp = ({ target, currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) => {
    if (env.paused || (target as Element).closest('button, [data-piece], [data-place]')) return;
    const { left, top } = currentTarget.getBoundingClientRect();
    const x = (clientX - left) / frame.scale + frame.view.x;
    const y = (clientY - top) / frame.scale + frame.view.y;
    const index = all.findIndex((standing) => {
      const body = bodyOf(standing);
      return x >= body.x && x <= body.x + body.width && y >= body.y && y <= 6;
    });
    if (index < 0) return;
    setTouched(index);
    api.sfx('tap');
    const { id } = all[index];
    const name = id === 'me' ? person?.id : id;
    if (name) void api.say(spoken(MARK_NAMES[name]));
  };
  return { touched, onPointerUp };
}
