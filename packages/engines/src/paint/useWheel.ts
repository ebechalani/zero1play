// The wheel in its ring: turned by a finger, by keys or by itself.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { STEP, useGameLoop } from '@zero1/engine-sdk';
import { drawAll, roll, type Paper } from './flowers.ts';
import type { ColorId } from './palette.ts';
import { petalsOf, secondsFor, penAt, shiftFor, wheelAt, wholeWay, type Curve, type Stroke } from './wheels.ts';

const TURN = 2 * Math.PI;
/** Radians in a second: a finger pulls a wheel this fast at most, and keys turn it. */
const FASTEST = 9;
const KEY_PACE = 1.7;
/** A tap without a turn: so far the wheel rolls by itself, and it is seen what it does. */
const TAP_ROLL = 0.9;
/** A line shorter than this is only a dot. */
const SOMETHING = 0.2;
const lengthOf = (stroke?: Stroke) => (stroke ? stroke.to - stroke.from : 0);
/** Is there more than dots? */
export const isPicture = (curves: readonly Curve[]) => curves.some(({ strokes }) => strokes.some((stroke) => lengthOf(stroke) > SOMETHING));
const WAYS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
/** Nobody draws more curves than this on one sheet. */
const MOST = 80;
const MOST_SHEETS = 5;

export interface WheelOptions {
  canvas: RefObject<HTMLCanvasElement | null>;
  /** The wheel and the pen. Both are as large as the paper. */
  gear: RefObject<HTMLElement | SVGElement | null>;
  pen: RefObject<HTMLElement | null>;
  /** Radius of the ring as a share of the width of the paper. */
  ring: number;
  wheel: number;
  hole: number;
  color: ColorId;
  isOff: boolean;
  speed: number;
  onPetal(count: number): void;
  onClosed(): void;
}

export function useWheel({ canvas, gear, pen, ring, wheel, hole, color, isOff, speed, onPetal, onClosed }: WheelOptions) {
  const curves = useRef<Curve[]>([]);
  const angle = useRef(0);
  const [isPlaying, setPlaying] = useState(false);
  const [isHeld, setHeld] = useState(false);
  const [isTurning, setTurning] = useState(false);
  const [drawn, setDrawn] = useState(0);
  const hand = useRef<{ last: number; pull: number; way: number } | null>(null);
  const keys = useRef(new Set<string>());
  /** What is left of the way after a tap. */
  const coast = useRef(0);
  const [isCoasting, setCoasting] = useState(false);
  /** The sheets before this one, so that a new sheet can be taken back. */
  const sheets = useRef<{ curves: Curve[]; angle: number }[]>([]);
  /** The flower is closed. The wheel waits until somebody turns it once more. */
  const rests = useRef(false);

  const paper = (): Paper => ({ ctx: canvas.current!.getContext('2d')!, radius: canvas.current!.width * ring });
  /** The curve on which the wheel stands. A closed one is finished: the next one starts a little further. */
  const current = (): Curve => {
    const last = curves.current.at(-1);
    if (last?.wheel === wheel && last.hole === hole && angle.current < wholeWay(wheel)) return last;
    if (last?.strokes.length === 0) curves.current.pop();
    const curve = { wheel, hole, shift: shiftFor(curves.current, wheel, hole), strokes: [] };
    curves.current = [...curves.current, curve].slice(-MOST);
    angle.current = 0;
    return curve;
  };
  const show = () => {
    const last = curves.current.at(-1);
    const curve = last?.wheel === wheel && last.hole === hole ? last : { wheel, hole, shift: shiftFor(curves.current, wheel, hole), strokes: [] };
    const at = curve === last ? angle.current : 0;
    const { x, y, turn } = wheelAt(curve, at);
    const tip = penAt(curve, at);
    if (gear.current) gear.current.style.transform = `translate(${x * ring * 100}%, ${y * ring * 100}%) rotate(${turn}rad)`;
    if (pen.current) pen.current.style.transform = `translate(${(0.5 + tip.x * ring) * 100}%, ${(0.5 + tip.y * ring) * 100}%)`;
  };

  const stopCoasting = () => {
    coast.current = 0;
    setCoasting(false);
  };
  const moveBy = (step: number) => {
    if (rests.current) return;
    const curve = current();
    const whole = wholeWay(wheel);
    const before = angle.current;
    const next = Math.min(whole, Math.max(0, before + step));
    if (next === before) return;
    const was = lengthOf(curve.strokes.at(-1));
    roll(paper(), curve, color, before, next);
    angle.current = next;
    // From here on there is a picture, also while the wheel is still turning.
    if (was <= SOMETHING && lengthOf(curve.strokes.at(-1)) > SOMETHING) setDrawn((count) => count + 1);
    const petal = whole / petalsOf(wheel);
    if (Math.floor(next / petal) !== Math.floor(before / petal)) onPetal(Math.max(1, Math.round(next / petal)));
    if (next === whole) {
      rests.current = true;
      keys.current.clear();
      setTurning(false);
      setPlaying(false);
      hand.current = null;
      setHeld(false);
      stopCoasting();
      setDrawn((count) => count + 1);
      onClosed();
    }
  };

  useGameLoop({
    runs: !isOff && (isPlaying || isHeld || isTurning || isCoasting),
    // Only what moves by itself is slower in a calm game. A finger is followed at once.
    speed: isHeld ? 1 : speed,
    step() {
      if (hand.current) {
        const pull = Math.max(-FASTEST * STEP, Math.min(FASTEST * STEP, hand.current.pull));
        hand.current.pull -= pull;
        if (pull !== 0) moveBy(pull);
      } else if (keys.current.size > 0) {
        moveBy([...keys.current].reduce((sum, key) => sum + WAYS[key], 0) * KEY_PACE * STEP);
      } else if (coast.current > 0) {
        const step = Math.min(coast.current, KEY_PACE * STEP);
        coast.current -= step;
        moveBy(step);
        if (coast.current <= 0) letGo();
      } else if (isPlaying) {
        moveBy((wholeWay(wheel) / secondsFor(wheel)) * STEP);
      }
    },
    draw: show,
  });

  const angleOf = ({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) => {
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    return Math.atan2(clientY - top - height / 2, clientX - left - width / 2);
  };
  const letGo = () => {
    hand.current = null;
    setHeld(false);
    stopCoasting();
    setDrawn((count) => count + 1);
  };
  const liftFinger = () => {
    const isTap = hand.current !== null && hand.current.way < 0.05;
    letGo();
    if (!isTap) return;
    coast.current = TAP_ROLL;
    setCoasting(true);
  };
  const letKeysGo = () => {
    keys.current.clear();
    setTurning(false);
    setDrawn((count) => count + 1);
  };

  // A menu opens while a finger holds the wheel: it lets go, and nothing jumps when the menu closes.
  useEffect(() => {
    if (!isOff) return;
    hand.current = null;
    setHeld(false);
    keys.current.clear();
    setTurning(false);
  }, [isOff]);

  return {
    isPlaying,
    /** Changes when the curves have changed. */
    drawn,
    curves,
    /** There is a line, or a sheet before this one. */
    canUndo: curves.current.some(({ strokes }) => strokes.length > 0) || sheets.current.length > 0,
    show,
    /** The canvas has another size, or something was taken away. */
    redraw() {
      drawAll(paper(), curves.current);
      show();
    },
    play(on: boolean) {
      rests.current = false;
      stopCoasting();
      setPlaying(on);
      setDrawn(drawn + 1);
    },
    undo() {
      const lines = curves.current.filter(({ strokes }) => strokes.length > 0);
      const curve = lines.at(-1);
      if (curve) {
        curve.strokes.pop();
        curves.current = curve.strokes.length > 0 ? lines : lines.slice(0, -1);
        // Where the line before this one ends. At its beginning the wheel would roll along that line once more, and nobody would see anything.
        angle.current = curves.current.at(-1)?.strokes.at(-1)?.to ?? 0;
      } else {
        const before = sheets.current.pop();
        if (!before) return;
        ({ curves: curves.current, angle: angle.current } = before);
      }
      setDrawn(drawn + 1);
    },
    /** A new sheet. It can be taken back as well: small fingers touch the wrong button. */
    clear() {
      sheets.current = [...sheets.current, { curves: curves.current, angle: angle.current }].slice(-MOST_SHEETS);
      curves.current = [];
      angle.current = 0;
      setDrawn(drawn + 1);
    },
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (isOff || hand.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setPlaying(false);
        rests.current = false;
        stopCoasting();
        hand.current = { last: angleOf(event), pull: 0, way: 0 };
        setHeld(true);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        if (!hand.current) return;
        const now = angleOf(event);
        // The short way around, also from the end of the circle to its beginning.
        const by = ((now - hand.current.last + 3 * Math.PI) % TURN) - Math.PI;
        hand.current = { last: now, pull: hand.current.pull + by, way: hand.current.way + Math.abs(by) };
      },
      onPointerUp: liftFinger,
      onPointerCancel: letGo,
      onBlur: letKeysGo,
      onKeyDown(event: KeyboardEvent<HTMLElement>) {
        if (event.key in WAYS) {
          event.preventDefault();
          if (isOff || (event.repeat && rests.current)) return;
          rests.current = false;
          setPlaying(false);
          keys.current.add(event.key);
          setTurning(true);
        } else if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          if (isOff || event.repeat) return;
          rests.current = false;
          setPlaying(!isPlaying);
        }
      },
      onKeyUp(event: KeyboardEvent<HTMLElement>) {
        if (keys.current.delete(event.key) && keys.current.size === 0) letKeysGo();
      },
    },
  };
}
