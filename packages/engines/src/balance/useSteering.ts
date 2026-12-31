// Everything that can tilt the board: the joystick, a finger on the board, the arrow keys and the tablet itself.
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { BALL, distance, type Point } from './board.ts';
import { seen, type View } from './layout.ts';
import type { World } from './world.ts';

const KEYS: Record<string, Point> = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } };
/** The knob is all the way out at this share of the size of the joystick. */
export const TRAVEL = 0.26;
/** A finger this many places away from the ball tilts the board as far as it goes. */
const AWAY = 1.1;
/** So much a finger holds the ball back that already comes. Otherwise it would roll past it. */
const HOLD = 0.2;
/** Milliseconds. A shorter touch of the board is a tap, and the ball goes there by itself. */
const TAP = 260;
/** A finger this close touches the ball itself. */
const ON_BALL = 0.42;

interface Hand {
  pointer: number;
  /** On the joystick: how far it is pushed. On the board: the place below the finger, as it is seen. */
  on: 'stick' | 'board';
  at: Point;
  since: number;
  /** A tap that is over: the time of the world at which it ends. */
  until?: number;
}

export interface Steering {
  /** Somebody has steered in this round. */
  isUsed: boolean;
  /** How the hand holds the board, as it is seen. Null when nobody does. */
  read(world: World): Point | null;
  stick: ReturnType<typeof handlersOf>;
  board: ReturnType<typeof handlersOf>;
}

const handlersOf = (move: (event: PointerEvent<HTMLElement>, isDown: boolean) => void, leave: (event: PointerEvent<HTMLElement>) => void) => ({
  onPointerDown: (event: PointerEvent<HTMLElement>) => move(event, true),
  onPointerMove: (event: PointerEvent<HTMLElement>) => move(event, false),
  onPointerUp: leave,
  onPointerCancel: leave,
  onLostPointerCapture: leave,
});

interface SteeringOptions {
  view: View;
  isActive: boolean;
  /** The world as it is now. */
  world(): World;
  /** The place below a finger, as it is seen. */
  placeAt(x: number, y: number): Point;
  readTilt(): Point | null;
  /** So many seconds a tap pulls the ball. */
  tapLasts: number;
  onTouchBall(): void;
}

export function useSteering({ view, isActive, world, placeAt, readTilt, tapLasts, onTouchBall }: SteeringOptions): Steering {
  const hand = useRef<Hand | null>(null);
  const keys = useRef(new Set<string>());
  const [isUsed, setUsed] = useState(false);

  useEffect(() => {
    const held = keys.current;
    const letGo = () => {
      held.clear();
      hand.current = null;
    };
    if (!isActive) return letGo();
    const press = (event: KeyboardEvent) => {
      const { target } = event;
      if (!(event.key in KEYS) || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (target instanceof Element && target.closest('input, textarea, select, [role="dialog"], [role="menu"]')) return;
      event.preventDefault();
      held.add(event.key);
      setUsed(true);
    };
    const release = (event: KeyboardEvent) => held.delete(event.key);
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', letGo);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', letGo);
    };
  }, [isActive]);

  const handle = (on: Hand['on'], where: (event: PointerEvent<HTMLElement>) => Point) =>
    handlersOf(
      (event, isDown) => {
        if (!isActive || (isDown ? event.button !== 0 : hand.current?.pointer !== event.pointerId || hand.current.until !== undefined)) return;
        if (isDown) {
          event.currentTarget.setPointerCapture(event.pointerId);
          setUsed(true);
        }
        const at = where(event);
        hand.current = { pointer: event.pointerId, on, at, since: isDown ? event.timeStamp : hand.current!.since };
        if (isDown && on === 'board' && world().phase === 'roll' && distance(at, seen(view, world().ball)) < ON_BALL) onTouchBall();
      },
      ({ pointerId, timeStamp }) => {
        const held = hand.current;
        if (held?.pointer !== pointerId || held.until !== undefined) return;
        if (on === 'board' && timeStamp - held.since < TAP) held.until = world().time + tapLasts;
        else hand.current = null;
      },
    );

  return {
    isUsed,
    read({ ball, speed, time, phase }) {
      const { until, at: tapped } = hand.current ?? {};
      // What a tap began ends at its place, after a while, in a hole, or when somebody uses the keys.
      if (until !== undefined && (time > until || phase !== 'roll' || keys.current.size > 0 || distance(tapped!, seen(view, ball)) < BALL)) hand.current = null;
      const held = hand.current;
      if (held?.on === 'stick') return held.at;
      if (held) {
        const at = seen(view, ball);
        const ahead = seen(view, { x: ball.x + speed.x, y: ball.y + speed.y });
        return { x: (held.at.x - at.x) / AWAY - (ahead.x - at.x) * HOLD, y: (held.at.y - at.y) / AWAY - (ahead.y - at.y) * HOLD };
      }
      if (keys.current.size > 0) return [...keys.current].reduce((sum, key) => ({ x: sum.x + KEYS[key]!.x, y: sum.y + KEYS[key]!.y }), { x: 0, y: 0 });
      return readTilt();
    },
    stick: handle('stick', ({ currentTarget, clientX, clientY }) => {
      const { left, top, width } = currentTarget.getBoundingClientRect();
      return { x: (clientX - left - width / 2) / (width * TRAVEL), y: (clientY - top - width / 2) / (width * TRAVEL) };
    }),
    board: handle('board', ({ clientX, clientY }) => placeAt(clientX, clientY)),
  };
}
