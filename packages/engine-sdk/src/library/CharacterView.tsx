import { memo, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Expression } from '@zero1/core';
import { Mascot } from '@zero1/art';
import { cx } from '@zero1/ui';
import { useReducedMotion } from '../shared/motion.ts';
import { useLibrary } from './context.tsx';
import './library.css';
import { Picture } from './Picture.tsx';

export interface CharacterViewProps {
  /** `zero`, `one` or the id of a character resource. */
  id: string;
  expression?: Expression;
  /** Set it while a voice is speaking. */
  talking?: boolean;
  /** Where the character looks on the screen: -1 is left or up, 1 is right or down. */
  look?: [number, number];
  /** Turns the pose of a mascot around, for one that stands on the other side. */
  flip?: boolean;
  /** No motion at all. */
  still?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Tells screen readers who this is. Without it the character counts as decoration. */
  title?: string;
}

/**
 * Shows any character. Zero and One are puppets. All others are a picture per
 * expression, which breathes, hops and waves here, so they feel just as alive.
 * Everybody stands on the lower edge of a box with the same proportions.
 */
export const CharacterView = memo(function CharacterView({ id, expression = 'idle', talking = false, look, flip, still, className, style, title }: CharacterViewProps) {
  const resource = useLibrary().resource(id);
  const who = resource?.rig ?? (id === 'zero' || id === 'one' ? id : null);
  if (who) return <Mascot {...{ who, expression, talking, look, flip, still, className, style, title }} />;
  const [x, y] = look ?? [0, 0];
  return (
    <span
      className={cx('z1-character', className)}
      style={{ '--look-x': x, '--look-y': y, ...style } as CSSProperties}
      data-expression={still ? undefined : expression}
      data-talking={(talking && !still) || undefined}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <span className="z1-character-look">
        <span className="z1-character-loop">
          <Hop when={expression} still={still}>
            <Picture resource={resource} expression={expression} alt="" />
          </Hop>
        </span>
      </span>
    </span>
  );
});

/** A small hop hides the change from one picture to the next, and shows that the character noticed something. */
function Hop({ when, still, children }: { when: Expression; still?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const before = useRef(when);
  const calm = useReducedMotion() || still;
  useLayoutEffect(() => {
    if (before.current === when) return;
    before.current = when;
    if (calm) return;
    ref.current?.animate(
      [{ transform: 'none' }, { transform: 'scale(1.05, 0.93)', offset: 0.25 }, { transform: 'translateY(-4%) scale(0.97, 1.04)', offset: 0.6 }, { transform: 'none' }],
      { duration: 360, easing: 'ease-out' },
    );
  }, [when, calm]);
  return (
    <span ref={ref} className="z1-character-hop">
      {children}
    </span>
  );
}
