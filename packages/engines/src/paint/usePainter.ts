// Fingers, a mouse and keys on the sheet. Everything they do ends up in strokes.
import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { useGameLoop, STEP } from '@zero1/engine-sdk';
import type { Stroke } from './brushes.ts';
import type { Point } from './line.ts';
import type { Sheet } from './sheet.ts';

/** The brush of the keys. Nobody has a pointer with this number. */
const KEYS = -1;
/** Share of the sheet that the brush crosses in a second. */
const PACE = 0.42;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export interface PainterOptions {
  sheet: RefObject<Sheet | null>;
  /** Shows where the brush of the keys is. */
  cursor: RefObject<HTMLElement | null>;
  isOff: boolean;
  /** Something that is put down once and does not draw a line, such as a bucket. */
  isTap: boolean;
  /** Null: this tool does nothing here. */
  begin(at: Point): Stroke | null;
  /** All fingers are lifted. */
  onEnd(): void;
  onKeyBrush(isDown: boolean): void;
}

export function usePainter({ sheet, cursor, isOff, isTap, begin, onEnd, onKeyBrush }: PainterOptions) {
  const strokes = useRef(new Map<number, Stroke>());
  const frame = useRef<DOMRect | null>(null);
  const [isBusy, setBusy] = useState(false);

  const start = (id: number, at: Point) => {
    const stroke = begin(at);
    if (!stroke) return;
    strokes.current.set(id, stroke);
    stroke.add(at);
    setBusy(true);
  };
  const stop = (id: number) => {
    const stroke = strokes.current.get(id);
    if (!stroke) return;
    stroke.end();
    strokes.current.delete(id);
    // Lines that were drawn at the same time can only be taken back together.
    if (strokes.current.size > 0) return;
    setBusy(false);
    onEnd();
  };
  const stopAll = useEffectEvent(() => [...strokes.current.keys()].forEach(stop));
  useEffect(() => {
    if (isOff) stopAll();
  }, [isOff]);

  const placeOf = ({ clientX, clientY }: { clientX: number; clientY: number }): Point => {
    const { left, top, width, height } = frame.current!;
    const { canvas } = sheet.current!;
    return { x: ((clientX - left) / width) * canvas.width, y: ((clientY - top) / height) * canvas.height };
  };

  /* ---------- Keys ---------- */

  const held = useRef(new Set<string>());
  const [isMoving, setMoving] = useState(false);
  /** In shares of the sheet. */
  const brush = useRef({ x: 0.5, y: 0.5 });
  const showBrush = () => {
    if (cursor.current) cursor.current.style.transform = `translate(${brush.current.x * 100}%, ${brush.current.y * 100}%)`;
  };
  const brushAt = (): Point => ({ x: brush.current.x * sheet.current!.canvas.width, y: brush.current.y * sheet.current!.canvas.height });

  useGameLoop({
    // A spray can goes on while it is held still.
    runs: !isOff && (isMoving || isBusy),
    step() {
      for (const stroke of strokes.current.values()) stroke.hold(STEP);
      if (held.current.size === 0) return;
      const { width, height } = sheet.current!.canvas;
      const reach = PACE * STEP * Math.max(width, height);
      for (const key of held.current) {
        const [x, y] = ARROWS[key];
        brush.current.x = Math.min(1, Math.max(0, brush.current.x + (x * reach) / width));
        brush.current.y = Math.min(1, Math.max(0, brush.current.y + (y * reach) / height));
      }
    },
    draw() {
      if (held.current.size === 0) return;
      showBrush();
      strokes.current.get(KEYS)?.add(brushAt());
    },
  });
  const letGo = () => {
    held.current.clear();
    setMoving(false);
  };

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (isOff || !sheet.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
      stop(KEYS);
      event.currentTarget.setPointerCapture(event.pointerId);
      frame.current = sheet.current.canvas.getBoundingClientRect();
      start(event.pointerId, placeOf(event));
      if (isTap) stop(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const stroke = strokes.current.get(event.pointerId);
      if (!stroke) return;
      const all = event.nativeEvent.getCoalescedEvents?.() ?? [];
      for (const one of all.length > 0 ? all : [event]) stroke.add(placeOf(one));
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => stop(event.pointerId),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => stop(event.pointerId),
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      if (event.key in ARROWS) {
        event.preventDefault();
        if (isOff || !sheet.current) return;
        held.current.add(event.key);
        setMoving(true);
      } else if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        if (isOff || !sheet.current || event.repeat) return;
        showBrush();
        const isDown = strokes.current.has(KEYS);
        if (isDown) stop(KEYS);
        else start(KEYS, brushAt());
        if (isTap) return stop(KEYS);
        onKeyBrush(!isDown);
      }
    },
    onKeyUp(event: KeyboardEvent<HTMLElement>) {
      if (!held.current.delete(event.key) || !sheet.current) return;
      // A short press moves the brush a little as well.
      showBrush();
      strokes.current.get(KEYS)?.add(brushAt());
      if (held.current.size === 0) setMoving(false);
    },
    onBlur() {
      letGo();
      stop(KEYS);
    },
    isBusy,
  };
}
