import { useRef, type PointerEvent } from 'react';
import type { StageApi } from '@zero1/engine-sdk';
import { VIEW } from './Clock.tsx';
import { handAt, hourAngle, minuteAngle, turnBetween, turnHand, type Hand } from './times.ts';

interface Grip {
  pointer: number;
  hand: Hand;
  angle: number;
  /** Degrees since the hand was taken, also after whole turns. */
  turned: number;
  /** Where the hands would come to rest now. */
  rest: number;
}

/** Outside of this the finger touches the table, and inside of it a small movement would mean half a turn. */
const RADIUS = { most: 132, least: 9 };
/** A tap that turned the hand no further than this only says hello. */
const TAP = 4;

interface Options {
  time: number;
  step: number;
  isStill: boolean;
  speed: number;
  isCalm: boolean;
  api: StageApi;
  onTurn(time: number): void;
  /** The clock was only touched. */
  onTap(): void;
}

/** The hands of a clock follow the finger around the middle, the short one goes along with the long one, and both come to rest on a step. */
export function useHands({ time, step, isStill, speed, isCalm, api, onTurn, onTap }: Options) {
  const grip = useRef<Grip | null>(null);

  const place = ({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) => {
    const { left, top, width } = currentTarget.getBoundingClientRect();
    const unit = width / VIEW.width;
    const [x, y] = [(clientX - left) / unit + VIEW.x, (clientY - top) / unit + VIEW.y];
    return { angle: (Math.atan2(x, -y) * 180) / Math.PI, distance: Math.hypot(x, y) };
  };
  const show = ({ style }: HTMLElement, hour: number, minute: number) => {
    style.setProperty('--hour', `${hour}deg`);
    style.setProperty('--minute', `${minute}deg`);
  };
  const letGo = (event: PointerEvent<HTMLElement>, isDropped: boolean) => {
    const held = grip.current;
    if (!held || held.pointer !== event.pointerId) return;
    grip.current = null;
    const clock = event.currentTarget;
    delete clock.dataset.held;
    const rest = isDropped && !isStill ? held.rest : time;
    // React does not know that the finger moved them.
    show(clock, hourAngle(rest), minuteAngle(rest));
    if (rest !== time) return onTurn(rest);
    if (!isDropped || isStill || Math.abs(held.turned) > TAP) return;
    onTap();
    if (!isCalm) clock.querySelector(`.ck-hand-${held.hand} > .ck-hand`)?.animate([0, 7, -5, 3, 0].map((turn) => ({ transform: `rotate(${turn}deg)` })), { duration: 420 / speed });
  };

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      const { angle, distance } = place(event);
      if (isStill || grip.current || distance > RADIUS.most || event.button > 0) return;
      const hand = handAt(time, angle, distance);
      grip.current = { pointer: event.pointerId, hand, angle, turned: 0, rest: time };
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.held = hand;
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const held = grip.current;
      if (!held || held.pointer !== event.pointerId) return;
      if (isStill) return letGo(event, false);
      const { angle, distance } = place(event);
      if (distance < RADIUS.least) return;
      held.turned += turnBetween(held.angle, angle);
      held.angle = angle;
      const rest = turnHand(time, held.hand, held.turned, step);
      if (rest !== held.rest) api.note(held.hand === 'hour' ? 72 : 84, { instrument: 'tick', volume: 0.6 });
      held.rest = rest;
      const live = time + held.turned / 6;
      if (held.hand === 'minute') show(event.currentTarget, hourAngle(live), minuteAngle(live));
      else show(event.currentTarget, hourAngle(time) + held.turned, minuteAngle(time));
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => letGo(event, true),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => letGo(event, false),
    // For example when a menu comes between. After an ordinary end nothing is held any more.
    onLostPointerCapture: (event: PointerEvent<HTMLElement>) => letGo(event, false),
  };
}
