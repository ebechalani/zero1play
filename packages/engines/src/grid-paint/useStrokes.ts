// Fingers and the mouse on squares. Several children may paint at the same time, so every pointer
// has a stroke of its own.
import { useEffect, useRef, type PointerEvent } from 'react';
import { between } from './painting.ts';

export interface StrokeRules {
  /** Nothing may change now. */
  locked: boolean;
  cols: number;
  /** The square at a place of the window. */
  hit(clientX: number, clientY: number): number | null;
  /** A pointer comes down on a square. Returns false when that changed nothing. */
  onDown(index: number): boolean;
  /** A pointer that is held down comes to another square. */
  onEnter(index: number): void;
  /** Somebody tapped a square that was not changed by it. */
  onAgain(index: number): void;
  /** The mouse comes to a square without being pressed. */
  onHover?(index: number): void;
}

interface Stroke {
  at: number;
  /** Still on the first square, which has not changed. */
  isWaiting: boolean;
}

export function useStrokes({ locked, cols, hit, onDown, onEnter, onAgain, onHover }: StrokeRules) {
  const strokes = useRef(new Map<number, Stroke>());
  const hovered = useRef<number | null>(null);
  useEffect(() => {
    if (locked) strokes.current.clear();
  }, [locked]);

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (locked || event.button !== 0) return;
      const at = hit(event.clientX, event.clientY);
      if (at === null) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      hovered.current = at;
      strokes.current.set(event.pointerId, { at, isWaiting: !onDown(at) });
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (locked) return;
      const stroke = strokes.current.get(event.pointerId);
      // Quick fingers move on several times before a picture is drawn.
      const places = stroke ? (event.nativeEvent.getCoalescedEvents?.() ?? []) : [];
      for (const { clientX, clientY } of places.length > 0 ? places : [event]) {
        const at = hit(clientX, clientY);
        if (at === null) continue;
        if (!stroke) {
          if (event.pointerType !== 'mouse' || hovered.current === at) continue;
          hovered.current = at;
          onHover?.(at);
        } else if (at !== stroke.at) {
          const passed = between(stroke.at, at, cols);
          stroke.at = at;
          stroke.isWaiting = false;
          hovered.current = at;
          for (const index of passed) onEnter(index);
        }
      }
    },
    onPointerUp({ pointerId }: PointerEvent<HTMLElement>) {
      const stroke = strokes.current.get(pointerId);
      strokes.current.delete(pointerId);
      if (stroke?.isWaiting && !locked) onAgain(stroke.at);
    },
    onPointerCancel({ pointerId }: PointerEvent<HTMLElement>) {
      strokes.current.delete(pointerId);
    },
  };
}
