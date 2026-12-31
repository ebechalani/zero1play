import { useEffect, useEffectEvent, useState } from 'react';

/** Milliseconds: one hop on a short way, one on a long way, and to look around where it is not right. */
const SLOW = 430;
const FAST = 190;
const LOOK = 1300;

export interface HopsOptions {
  start: number;
  /** The first and the last stone: nobody jumps further. */
  first: number;
  last: number;
  /** Calm mode: the friend is there at once. */
  isCalm: boolean;
  isPaused: boolean;
  speed: number;
  onHop(stone: number): void;
  /** It has done all its jumps. True: it may stay here. */
  onArrive(stone: number): boolean;
}

export interface Hops {
  /** Where the friend stands. */
  at: number;
  phase: 'waits' | 'jumps' | 'looks';
  /** The way it has jumped so far. */
  from: number;
  dir: 1 | -1;
  done: number;
  go(jumps: number, dir: 1 | -1): void;
}

type Way = Pick<Hops, 'at' | 'phase' | 'from' | 'dir' | 'done'> & { jumps: number };

/** The friend jumps as many times as somebody said. Where that is not the right stone it looks around and jumps back. */
export function useHops({ start, first, last, isCalm, isPaused, speed, onHop, onArrive }: HopsOptions): Hops {
  const [way, setWay] = useState<Way>({ at: start, phase: 'waits', from: start, dir: 1, done: 0, jumps: 0 });
  const next = useEffectEvent(() => {
    const { at, phase, from, dir, done, jumps } = way;
    if (phase === 'looks') return setWay({ ...way, at: from, phase: 'waits', done: 0 });
    const isEdge = at + dir < first || at + dir > last;
    if (done < jumps && !isEdge) {
      onHop(at + dir);
      return setWay({ ...way, at: at + dir, done: done + 1 });
    }
    setWay({ ...way, phase: onArrive(at) ? 'waits' : 'looks' });
  });
  const pace = Math.max(FAST, SLOW - way.jumps * 22);
  useEffect(() => {
    if (way.phase === 'waits' || isPaused) return;
    const timer = setTimeout(next, (way.phase === 'looks' ? LOOK : isCalm ? 0 : way.done === 0 ? pace * 0.5 : pace) / speed);
    return () => clearTimeout(timer);
  }, [way, isPaused, isCalm, speed, pace]);

  return { ...way, go: (jumps, dir) => setWay({ at: way.at, phase: 'jumps', from: way.at, dir, done: 0, jumps }) };
}
