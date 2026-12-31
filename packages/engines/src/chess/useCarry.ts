// Pulling a piece with a finger or a mouse. Whoever only taps never notices it.
import { useRef, type PointerEvent } from 'react';

export interface Drop {
  from: number;
  /** Where it was let go, in squares from the left and from the top. */
  x: number;
  y: number;
}

/** So many pixels are still a tap of a trembling hand. */
const SLACK = 7;

export interface CarryOptions {
  /** Pixels of a square. */
  square: number;
  /** The square below a finger, or null when nothing on it can be pulled. */
  pick(x: number, y: number): number | null;
  /** The element that follows the finger. */
  element(at: number): HTMLElement | null;
  onLift(at: number): void;
  /** Returns whether the piece stays there. Otherwise it flies home. */
  onDrop(drop: Drop): boolean;
}

/** Spread the result on the element that holds all squares, and nothing else. */
export function useCarry({ square, pick, element, onLift, onDrop }: CarryOptions) {
  const held = useRef<{ id: number; from: number; x: number; y: number; isUp: boolean } | null>(null);
  const placeOf = (event: PointerEvent) => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - left) / square, y: (event.clientY - top) / square };
  };
  const goHome = (from: number) => {
    const piece = element(from);
    if (!piece) return;
    delete piece.dataset.held;
    piece.style.transform = '';
  };
  return {
    onPointerDown(event: PointerEvent) {
      if (held.current || event.button !== 0) return;
      const { x, y } = placeOf(event);
      const from = pick(x, y);
      if (from !== null) held.current = { id: event.pointerId, from, x: event.clientX, y: event.clientY, isUp: false };
    },
    onPointerMove(event: PointerEvent) {
      const hold = held.current;
      if (hold?.id !== event.pointerId) return;
      const [dx, dy] = [event.clientX - hold.x, event.clientY - hold.y];
      if (!hold.isUp) {
        if (Math.hypot(dx, dy) < SLACK) return;
        hold.isUp = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        onLift(hold.from);
      }
      const piece = element(hold.from);
      if (!piece) return;
      piece.dataset.held = '';
      piece.style.transform = `translate(${dx}px, ${dy}px) scale(1.18)`;
    },
    onPointerUp(event: PointerEvent) {
      const hold = held.current;
      if (hold?.id !== event.pointerId) return;
      held.current = null;
      if (hold.isUp && !onDrop({ from: hold.from, ...placeOf(event) })) goHome(hold.from);
    },
    onPointerCancel(event: PointerEvent) {
      if (held.current?.id !== event.pointerId) return;
      goHome(held.current.from);
      held.current = null;
    },
  };
}
