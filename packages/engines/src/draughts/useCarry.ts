// Pulling a piece along its way with a finger or a mouse. Whoever only taps never notices it.
import { useRef, type PointerEvent } from 'react';

/** In squares from the left and from the top. */
export interface Point {
  x: number;
  y: number;
}
/** So many pixels are still a tap of a trembling hand. */
const SLACK = 8;
/** A quick finger jumps over several squares between two pictures. It is followed in steps of this many squares. */
const STRIDE = 0.2;

export interface CarryOptions {
  /** Pixels of a square. */
  square: number;
  /** The piece below a finger, or null when nothing there can be pulled. */
  pick(point: Point): number | null;
  /** The element that follows the finger. */
  element(at: number): HTMLElement | null;
  onLift(at: number): void;
  /** The finger comes across this point. */
  onOver(point: Point): void;
  /** The piece is let go. `element` flies home by itself unless something else is drawn. */
  onDrop(point: Point): void;
  onCancel(): void;
}

/** Spread the result on the element that holds all squares, and nothing else. */
export function useCarry({ square, pick, element, onLift, onOver, onDrop, onCancel }: CarryOptions) {
  const held = useRef<{ id: number; from: number; x: number; y: number; isUp: boolean; last: Point } | null>(null);
  const pointOf = (event: PointerEvent): Point => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - left) / square, y: (event.clientY - top) / square };
  };
  const letGo = (from: number) => {
    held.current = null;
    const piece = element(from);
    if (!piece) return;
    delete piece.dataset.held;
    piece.style.transform = '';
  };
  const follow = (to: Point) => {
    const { last } = held.current!;
    const count = Math.max(1, Math.ceil(Math.hypot(to.x - last.x, to.y - last.y) / STRIDE));
    for (let i = 1; i <= count; i++) onOver({ x: last.x + ((to.x - last.x) * i) / count, y: last.y + ((to.y - last.y) * i) / count });
    held.current!.last = to;
  };
  return {
    onPointerDown(event: PointerEvent) {
      if (held.current || event.button !== 0) return;
      const point = pointOf(event);
      const from = pick(point);
      if (from !== null) held.current = { id: event.pointerId, from, x: event.clientX, y: event.clientY, isUp: false, last: point };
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
      piece.style.transform = `translate(${dx}px, ${dy}px) scale(1.16)`;
      follow(pointOf(event));
    },
    onPointerUp(event: PointerEvent) {
      const hold = held.current;
      if (hold?.id !== event.pointerId) return;
      if (!hold.isUp) {
        held.current = null;
        return;
      }
      const point = pointOf(event);
      follow(point);
      letGo(hold.from);
      onDrop(point);
    },
    onPointerCancel(event: PointerEvent) {
      const hold = held.current;
      if (hold?.id !== event.pointerId) return;
      letGo(hold.from);
      if (hold.isUp) onCancel();
    },
  };
}
