import { useEffect, useState, type CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import type { StageEnv } from '@zero1/engine-sdk';
import { POINTING, WIPING } from './drawings.ts';

export type Gesture = 'tap' | 'double' | 'wipe';

/** Milliseconds without any deed. Then the hand shows once more how it goes. */
const PATIENCE = 9000;

/**
 * Whether the hand should show what to do: at the start of the game, after a while without
 * any deed, and whenever somebody asks for help. `deeds` counts what the child has done.
 */
export function useInvite(env: Pick<StageEnv, 'hint' | 'paused' | 'speed'>, isFirst: boolean, deeds: number): boolean {
  /** The number of deeds and hints at which the hand came. The next deed sends it away. */
  const [shownAt, setShownAt] = useState(isFirst ? 0 : -1);
  const [hint, setHint] = useState(env.hint);
  if (hint !== env.hint) {
    setHint(env.hint);
    setShownAt(deeds);
  }
  const isShown = shownAt === deeds;
  useEffect(() => {
    if (isShown || env.paused) return;
    const timer = setTimeout(() => setShownAt(deeds), PATIENCE / env.speed);
    return () => clearTimeout(timer);
  }, [isShown, env.paused, env.speed, deeds]);
  return isShown;
}

/** A glove that shows a movement, again and again. The tip of its finger is at the given place. Nobody can touch it. */
export function Invite({ gesture, size, style }: { gesture: Gesture; size: number; style?: CSSProperties }) {
  return (
    <span className="ptr-invite" data-gesture={gesture} style={{ '--hand': `${size}px`, ...style } as CSSProperties} aria-hidden>
      <i />
      <Drawing svg={gesture === 'wipe' ? WIPING : POINTING} />
    </span>
  );
}
