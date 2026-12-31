import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from 'react';
import { cx } from '@zero1/ui';
import { CharacterView, type StageEnv } from '@zero1/engine-sdk';
import type { RulerShape } from './shape.ts';

export interface RulerBoxProps extends HTMLAttributes<HTMLDivElement> {
  ref: Ref<HTMLDivElement>;
  env: StageEnv;
  shape: RulerShape | null;
  /** How far a ruler that is too long is pushed to the left. */
  push: number;
  width: number;
  /** At which end the friend stands and looks. None where the ruler is cut off. */
  friend: 'start' | 'end';
  mood: 'idle' | 'happy' | 'thinking';
  /** What lies in front of the ends of a cut ruler. */
  ends?: ReactNode;
}

/** The room around a ruler. What is inside moves with it when only a part of it can be seen. */
export function RulerBox({ ref, env, shape, push, width, friend, mood, ends, children, className, style, ...rest }: RulerBoxProps) {
  const size = shape ? Math.min(shape.flag * 0.86, width * 0.2) : 0;
  return (
    <div ref={ref} className={cx('nl-line', className)} {...rest}>
      {shape && (
        <>
          {!shape.isCut && size > 44 && (
            <CharacterView
              id={env.friend}
              expression={mood}
              look={[friend === 'start' ? 0.9 : -0.9, 0.2]}
              flip={friend === 'end'}
              still={env.reducedMotion}
              className="nl-friend"
              style={{ width: size * 0.8, height: size, top: shape.top - size * 0.97, [friend === 'start' ? 'left' : 'right']: 0 }}
            />
          )}
          <div className="nl-view" data-start={(shape.isCut && push > 1) || undefined} data-end={(shape.isCut && push < shape.length - width - 1) || undefined}>
            <div className="nl-run" style={{ width: shape.length, transform: `translateX(${-push}px)`, ...style } as CSSProperties}>
              {children}
            </div>
          </div>
          {shape.isCut && ends}
        </>
      )}
    </div>
  );
}
