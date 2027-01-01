// Writing with a finger, a mouse, or by holding a key, which writes as the model does. The line under
// the finger is drawn without rendering: one path that grows.
import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { STEP, useGameLoop } from '@zero1/engine-sdk';
import { distance, drawn, isDot, pointAt, softened, type Point, type Track } from './track.ts';

/** Units a second that a key writes, and the rest between two strokes. */
const PACE = 70;
const REST = 0.25;
/** A line that a hand has moved less than so far gets no new point. */
const CLOSE = 0.7;
/** Nobody needs more to write one sign. */
const MOST_LINES = 60;

interface PenOptions {
  tracks: readonly Track[];
  isActive: boolean;
  speed: number;
  toUnits(event: PointerEvent): Point;
  /** Down on the paper, and up again. */
  onDown(): void;
  onLine(ink: Point[][]): void;
  /** The paper is full. */
  onFull(): void;
}

export function usePen({ tracks, isActive, speed, toUnits, onDown, onLine, onFull }: PenOptions) {
  const [ink, setInk] = useState<Point[][]>([]);
  const wet = useRef<SVGGElement>(null);
  const pen = useRef({ pointer: null as number | null, line: [] as Point[], key: { stroke: 0, at: 0, rest: 0 }, hasKey: false });

  const show = (line: Point[]) => wet.current?.querySelectorAll('path').forEach((path) => path.setAttribute('d', line.length > 0 ? drawn(softened(line)) : ''));
  const finish = (line: Point[]) => {
    const next = [...ink, line];
    pen.current.line = [];
    show([]);
    setInk(next);
    onLine(next);
  };
  const wipe = () => {
    Object.assign(pen.current, { line: [], pointer: null, key: { stroke: 0, at: 0, rest: 0 } });
    show([]);
    setInk([]);
  };

  // A menu opens while somebody writes: the line stays as it is, and the pen is up.
  const lift = useEffectEvent(() => {
    const p = pen.current;
    p.hasKey = false;
    if (p.pointer === null) return;
    p.pointer = null;
    if (p.line.length > 0) setInk([...ink, p.line]);
    p.line = [];
    show([]);
  });
  useEffect(() => {
    if (!isActive) lift();
  }, [isActive]);

  const press = (event: PointerEvent<HTMLElement>) => {
    const p = pen.current;
    if (!isActive || p.pointer !== null || event.button > 0) return;
    if (ink.length >= MOST_LINES) return onFull();
    event.currentTarget.setPointerCapture(event.pointerId);
    p.pointer = event.pointerId;
    p.line = [toUnits(event)];
    show(p.line);
    onDown();
  };
  const move = (event: PointerEvent) => {
    const p = pen.current;
    if (event.pointerId !== p.pointer) return;
    const point = toUnits(event);
    if (distance(p.line.at(-1)!, point) < CLOSE) return;
    p.line.push(point);
    show(p.line);
  };
  const release = (event: PointerEvent) => {
    const p = pen.current;
    if (event.pointerId !== p.pointer) return;
    p.pointer = null;
    if (p.line.length > 0) finish(p.line);
  };

  const step = () => {
    const { key, hasKey, line } = pen.current;
    const track = tracks[key.stroke];
    if (!hasKey || !track || !isActive) return;
    if (key.rest > 0) {
      key.rest -= STEP;
      return;
    }
    const last = track.points.length - 1;
    key.at = isDot(track) ? last : Math.min(last, key.at + (PACE * STEP) / track.step);
    line.push(pointAt(track, key.at));
    if (key.at < last) return;
    pen.current.key = { stroke: key.stroke + 1, at: 0, rest: REST };
    finish(line);
  };
  useGameLoop({
    runs: isActive,
    speed,
    step,
    draw: () => {
      if (pen.current.hasKey && pen.current.line.length > 0) show(pen.current.line);
    },
  });
  const keyDown = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget || !['Enter', ' ', 'ArrowRight', 'ArrowLeft', 'ArrowDown'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!isActive || pen.current.hasKey) return;
    pen.current.hasKey = true;
    onDown();
  };
  const keyUp = () => {
    pen.current.hasKey = false;
  };

  return {
    ink, wet, wipe,
    on: { onPointerDown: press, onPointerMove: move, onPointerUp: release, onPointerCancel: release, onLostPointerCapture: release, onKeyDown: keyDown, onKeyUp: keyUp, onBlur: keyUp },
  };
}
