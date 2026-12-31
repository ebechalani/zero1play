// Pulling a piece with a finger or a mouse. Whoever only taps never notices it.
import { useRef, type PointerEvent } from 'react';

/** So many pixels are still a tap of a trembling hand. */
const SLACK = 7;

export interface CarryOptions {
  /** The piece at a finger, or null when nothing there can be pulled. */
  pick(target: Element): HTMLElement | null;
  onLift(piece: HTMLElement): void;
  /** Returns whether the piece stays there. Otherwise it goes home. */
  onDrop(piece: HTMLElement): boolean;
}

/** Spread the result on the element around all pieces. */
export function useCarry({ pick, onLift, onDrop }: CarryOptions) {
  const held = useRef<{ id: number; piece: HTMLElement; x: number; y: number; isUp: boolean } | null>(null);
  const goHome = (piece: HTMLElement) => {
    delete piece.dataset.held;
    piece.style.transform = '';
  };
  return {
    onPointerDown(event: PointerEvent) {
      if (held.current || event.button !== 0) return;
      const piece = pick(event.target as Element);
      if (piece) held.current = { id: event.pointerId, piece, x: event.clientX, y: event.clientY, isUp: false };
    },
    onPointerMove(event: PointerEvent) {
      const hold = held.current;
      if (hold?.id !== event.pointerId) return;
      const [x, y] = [event.clientX - hold.x, event.clientY - hold.y];
      if (!hold.isUp) {
        if (Math.hypot(x, y) < SLACK) return;
        hold.isUp = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        onLift(hold.piece);
      }
      hold.piece.dataset.held = '';
      hold.piece.style.transform = `translate(${x}px, ${y}px) scale(1.12)`;
    },
    onPointerUp(event: PointerEvent) {
      const hold = held.current;
      if (hold?.id !== event.pointerId) return;
      held.current = null;
      if (hold.isUp && !onDrop(hold.piece)) goHome(hold.piece);
    },
    onPointerCancel(event: PointerEvent) {
      if (held.current?.id !== event.pointerId) return;
      goHome(held.current.piece);
      held.current = null;
    },
  };
}
