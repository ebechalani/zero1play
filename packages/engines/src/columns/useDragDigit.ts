// A digit can also be dragged from the pad onto the paper. The pad knows nothing about it: a finger that
// leaves its key takes the digit along.
import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';

const FAR = 12;

/** The open cell below the finger, or the nearest one when it is close. */
function cellAt(root: HTMLElement, x: number, y: number): string | null {
  let best: string | null = null;
  let least = Infinity;
  for (const place of root.querySelectorAll<HTMLElement>('.cs-place[data-open]')) {
    const { left, right, top, bottom, width } = place.getBoundingClientRect();
    const distance = Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
    if (distance < least && distance < Math.max(24, width * 0.45)) [best, least] = [place.dataset.cell!, distance];
  }
  return best;
}

export interface DragDigit {
  digit: string;
  over: string | null;
}

export function useDragDigit(root: RefObject<HTMLElement | null>, ghost: RefObject<HTMLElement | null>, isPaused: boolean, onDrop: (digit: string, cell: string) => void): DragDigit | null {
  const [drag, setDrag] = useState<DragDigit | null>(null);
  const place = useRef({ x: 0, y: 0 });
  const drop = useEffectEvent(onDrop);
  useEffect(() => {
    if (drag && ghost.current) ghost.current.style.translate = `${place.current.x}px ${place.current.y}px`;
  }, [drag, ghost]);

  useEffect(() => {
    const element = root.current;
    if (!element || isPaused) return;
    let start: { x: number; y: number; id: number; digit: string } | null = null;
    let isMoving = false;
    const onDown = (event: PointerEvent) => {
      const digit = (event.target as Element).closest<HTMLElement>('.z1-key')?.dataset.key;
      if (start || event.button !== 0 || !digit || !/^\d$/.test(digit)) return;
      start = { x: event.clientX, y: event.clientY, id: event.pointerId, digit };
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== start?.id) return;
      if (!isMoving && Math.hypot(event.clientX - start.x, event.clientY - start.y) < FAR) return;
      isMoving = true;
      const box = element.getBoundingClientRect();
      place.current = { x: event.clientX - box.left, y: event.clientY - box.top };
      if (ghost.current) ghost.current.style.translate = `${place.current.x}px ${place.current.y}px`;
      const { digit } = start;
      const over = cellAt(element, event.clientX, event.clientY);
      setDrag((before) => (before?.digit === digit && before.over === over ? before : { digit, over }));
    };
    const onEnd = (event: PointerEvent) => {
      if (event.pointerId !== start?.id) return;
      const cell = isMoving && event.type === 'pointerup' ? cellAt(element, event.clientX, event.clientY) : null;
      if (cell) drop(start.digit, cell);
      start = null;
      isMoving = false;
      setDrag(null);
    };
    element.addEventListener('pointerdown', onDown);
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onEnd);
    addEventListener('pointercancel', onEnd);
    return () => {
      element.removeEventListener('pointerdown', onDown);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onEnd);
      removeEventListener('pointercancel', onEnd);
      setDrag(null);
    };
  }, [root, ghost, isPaused]);
  return drag;
}
