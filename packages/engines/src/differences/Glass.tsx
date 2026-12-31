import { useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';
import { Drawing } from '@zero1/art';
import { GLASS } from './drawings.ts';
import { GLASS_LENS } from './layout.ts';

export interface GlassHandle {
  /** Holds the middle of the lens over a point. */
  moveTo(x: number, y: number): void;
  show(isShown: boolean): void;
  /** Nothing here: it shakes its head. */
  shake(speed: number): void;
}

export interface GlassProps {
  ref: Ref<GlassHandle>;
  /** How wide the lens is. */
  lens: number;
  /** Moves by itself and invites to look along. */
  isInviting?: boolean;
  /** Too many blind taps: it needs a moment. */
  isDizzy?: boolean;
  /** What one sees through it. Without anything it is just clear. */
  children?: ReactNode;
}

/** The magnifying glass. It is moved without React, because it follows every movement of a finger. */
export function Glass({ ref, lens, isInviting, isDizzy, children }: GlassProps) {
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    moveTo(x, y) {
      box.current!.style.transform = `translate(${x}px, ${y}px)`;
    },
    show(isShown) {
      box.current!.toggleAttribute('data-shown', isShown);
    },
    shake(speed) {
      body.current!.animate(
        [{ transform: 'none' }, { transform: 'rotate(-13deg)' }, { transform: 'rotate(11deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'none' }],
        { duration: 460 / speed, easing: 'ease-in-out' },
      );
    },
  }));
  const side = lens / GLASS_LENS.width;
  const offset = -side * GLASS_LENS.middle;
  return (
    <div ref={box} className="df-glass" data-inviting={isInviting || undefined} data-dizzy={isDizzy || undefined} aria-hidden>
      <div ref={body} className="df-glass-body">
        {children && (
          <div className="df-glass-view" style={{ width: lens * 1.06, height: lens * 1.06, left: -lens * 0.53, top: -lens * 0.53 }}>
            {children}
          </div>
        )}
        <Drawing svg={GLASS} style={{ width: side, height: side, left: offset, top: offset }} />
      </div>
    </div>
  );
}
