// One gesture for everything that is carried in the studio: a mouse that moves a little,
// or a finger that rests for a moment. A finger that moves earlier than that is scrolling.
import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';

const MOUSE_STEP = 6;
const FINGER_STEP = 10;
const HOLD_MS = 300;

export interface Carrying {
  /** Called when it is lifted, and for every move from then on. */
  move(x: number, y: number): void;
  /** It is over, in whatever way. Comes before `drop`. */
  end(): void;
  /** Let go. Not called when somebody gave up, or never lifted it. */
  drop(): void;
}

/** Returns what starts it: call it with the event of a pointer that goes down on something inside `root`. */
export function useCarry(root: RefObject<HTMLElement | null>): (event: ReactPointerEvent<HTMLElement>, carrying: Carrying) => void {
  /** Ends whatever is going on, without dropping anything. */
  const stop = useRef<(() => void) | null>(null);
  const holding = useRef(false);
  useEffect(() => () => stop.current?.(), []);
  // While a finger carries something, the page must neither scroll nor open its menu for pictures.
  useEffect(() => {
    const box = root.current;
    if (!box) return;
    const still = (event: Event) => holding.current && event.cancelable && event.preventDefault();
    box.addEventListener('touchmove', still, { passive: false });
    box.addEventListener('contextmenu', still);
    return () => {
      box.removeEventListener('touchmove', still);
      box.removeEventListener('contextmenu', still);
    };
  }, [root]);

  return useCallback((event, carrying) => {
    if (event.button !== 0 || !event.isPrimary) return;
    stop.current?.();
    const { pointerId, pointerType, clientX, clientY } = event;
    const byMouse = pointerType === 'mouse';
    let lifted = false;

    const lift = () => {
      lifted = true;
      holding.current = !byMouse;
      navigator.vibrate?.(12);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (!lifted) {
        const far = Math.hypot(event.clientX - clientX, event.clientY - clientY);
        if (byMouse && far > MOUSE_STEP) lift();
        else if (!byMouse && far > FINGER_STEP) return end();
        else return;
      }
      carrying.move(event.clientX, event.clientY);
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const wasLifted = lifted;
      end();
      if (!wasLifted) return;
      // Letting go is not a click on what was carried.
      const swallow = (click: Event) => click.stopPropagation();
      window.addEventListener('click', swallow, { capture: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }));
      carrying.drop();
    };
    const cancel = (event: PointerEvent) => event.pointerId === pointerId && end();
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !lifted) return;
      event.stopPropagation();
      end();
    };
    const hold = byMouse
      ? 0
      : window.setTimeout(() => {
          lift();
          carrying.move(clientX, clientY);
        }, HOLD_MS);
    const end = () => {
      clearTimeout(hold);
      if (lifted) carrying.end();
      lifted = false;
      holding.current = false;
      stop.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', key, { capture: true });
    };
    stop.current = end;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key, { capture: true });
  }, []);
}
