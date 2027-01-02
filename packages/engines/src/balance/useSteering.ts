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
  /** It came while the ball was still laughing. It counts as soon as the ball rolls again. */
  isEarly?: boolean;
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
  /** Every finger that is down. The newest one steers, and when it leaves, the one before it goes on. */
  const hands = useRef<Hand[]>([]);
  const keys = useRef(new Set<string>());
  const [isUsed, setUsed] = useState(false);

  useEffect(() => {
    const held = keys.current;
    const letGo = () => {
      held.clear();
      hands.current = [];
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

  const holding = (id: number) => hands.current.find(({ pointer, until }) => pointer === id && until === undefined);
  const handle = (on: Hand['on'], where: (event: PointerEvent<HTMLElement>) => Point) =>
    handlersOf(
      (event, isDown) => {
        if (!isActive || (isDown && event.button !== 0)) return;
        if (!isDown) {
          const held = holding(event.pointerId);
          if (held) held.at = where(event);
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        setUsed(true);
        const at = where(event);
        hands.current = [...hands.current.filter(({ until, pointer }) => until === undefined && pointer !== event.pointerId), { pointer: event.pointerId, on, at, since: event.timeStamp }];
        if (on === 'board' && world().phase === 'roll' && distance(at, seen(view, world().ball)) < ON_BALL) onTouchBall();
      },
      ({ pointerId, timeStamp }) => {
        const held = holding(pointerId);
        if (!held) return;
        if (on === 'board' && timeStamp - held.since < TAP && hands.current.length === 1) Object.assign(held, { until: world().time + tapLasts, isEarly: world().phase !== 'roll' });
        else hands.current = hands.current.filter((other) => other !== held);
      },
    );

  return {
    isUsed,
    read({ ball, speed, time, phase }) {
      const tap = hands.current.find(({ until }) => until !== undefined);
      if (tap?.isEarly) {
        if (phase !== 'roll') return null;
        Object.assign(tap, { until: time + tapLasts, isEarly: false });
      }
      // What a tap began ends at its place, after a while, in a hole, or when somebody uses the keys.
      if (tap && (time > tap.until! || phase !== 'roll' || keys.current.size > 0 || distance(tap.at, seen(view, ball)) < BALL)) hands.current = [];
      const held = hands.current.at(-1);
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
