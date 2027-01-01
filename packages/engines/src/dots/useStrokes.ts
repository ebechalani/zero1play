// Fingers on the board: a tap, or one long line through many dots. Every finger is followed by itself.
import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';

export interface Spot {
  x: number;
  y: number;
}
interface Stroke {
  at: Spot;
  /** The dot where the finger came down. */
  began: number | null;
}

interface Strokes {
  isActive: boolean;
  /** The dot under a finger. */
  find(at: Spot): number | null;
  /** A finger came down on a dot, or beside all of them. */
  onTouch(dot: number | null, at: Spot): void;
  /** It moved on while it was down. */
  onDraw(from: Spot, to: Spot): void;
  /** It left the board, on a dot that is not the one where it began. */
  onEnd(dot: number | null): void;
}

export function useStrokes({ isActive, find, onTouch, onDraw, onEnd }: Strokes) {
  const strokes = useRef(new Map<number, Stroke>());
  // A menu takes the line out of the hand. Afterwards it begins with a new touch.
  useEffect(() => {
    if (!isActive) strokes.current.clear();
  }, [isActive]);
  const spotOf = ({ currentTarget, clientX, clientY }: PointerEvent): Spot => {
    const { left, top, width } = currentTarget.getBoundingClientRect();
    // A board that is still growing into its place is smaller on the screen than it will be.
    const zoom = width / (currentTarget as HTMLElement).offsetWidth || 1;
    return { x: (clientX - left) / zoom, y: (clientY - top) / zoom };
  };
  const end = (event: PointerEvent) => {
    const stroke = strokes.current.get(event.pointerId);
    if (!strokes.current.delete(event.pointerId) || !stroke) return;
    const dot = event.type === 'pointerup' && isActive ? find(spotOf(event)) : null;
    onEnd(dot === stroke.began ? null : dot);
  };
  return {
    /** The focus belongs to the keys. It would jump to the dot under the mouse, whether that was right or not. */
    onMouseDown: (event: MouseEvent) => event.preventDefault(),
    onPointerDown(event: PointerEvent) {
      if (event.button !== 0 || !isActive) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const at = spotOf(event);
      const began = find(at);
      strokes.current.set(event.pointerId, { at, began });
      onTouch(began, at);
    },
    onPointerMove(event: PointerEvent) {
      const stroke = strokes.current.get(event.pointerId);
      if (!stroke || !isActive) return;
      const at = spotOf(event);
      onDraw(stroke.at, at);
      stroke.at = at;
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}
