// The beam swings to where the weights pull it. Everything is written straight to the elements, 60 times a second.
import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { useGameLoop, type StageEnv } from '@zero1/engine-sdk';
import type { Machine } from './layout.ts';
import { settle } from './swing.ts';

/** The needle turns further than the beam, so that a small difference can be seen. */
const NEEDLE = 3.2;
/** Degrees per second that a push gives. */
const PUSH = 46;

export function useSwing(goal: number, machine: Machine | null, { reducedMotion, speed }: Pick<StageEnv, 'reducedMotion' | 'speed'>) {
  const beam = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLSpanElement>(null);
  const friend = useRef<HTMLSpanElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  /** A round begins with a level beam, and then what stands there pulls it down. */
  const swing = useRef({ angle: 0, speed: 0 });
  const [isMoving, setMoving] = useState(false);

  const draw = () => {
    if (!machine) return;
    const { angle, speed: turning } = swing.current;
    const turn = (angle * Math.PI) / 180;
    const [dx, dy] = [machine.arm * (1 - Math.cos(turn)), machine.arm * Math.sin(turn)];
    // Hanging back a little when the beam moves quickly.
    const sway = turning * 0.035;
    const write = (element: HTMLElement | null, transform: string) => void (element && (element.style.transform = transform));
    write(beam.current, `rotate(${angle}deg)`);
    write(needle.current, `rotate(${angle * NEEDLE}deg)`);
    write(friend.current, `rotate(${angle * 0.5}deg)`);
    write(left.current, `translate(${dx}px, ${-dy}px) rotate(${sway}deg)`);
    write(right.current, `translate(${-dx}px, ${dy}px) rotate(${sway}deg)`);
  };
  const step = () => {
    if (settle(swing.current, goal)) setMoving(false);
  };

  const follow = useEffectEvent(() => {
    if (reducedMotion) swing.current = { angle: goal, speed: 0 };
    else if (swing.current.angle !== goal) setMoving(true);
    draw();
  });
  useLayoutEffect(() => follow(), [goal, machine, reducedMotion]);
  // It comes to rest by itself, also when a menu opens meanwhile.
  useGameLoop({ runs: isMoving && !reducedMotion, speed, step, draw });

  return {
    parts: { beam, needle, friend, left, right },
    /** Somebody touched it: -1 pushes the left side down, 1 the right one. */
    push(side: number) {
      if (reducedMotion) return;
      swing.current.speed += side * PUSH;
      setMoving(true);
    },
  };
}
export type Swinging = ReturnType<typeof useSwing>;
