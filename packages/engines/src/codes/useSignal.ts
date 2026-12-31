// Plays shorts and longs, as a lamp and as a tone.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';

/** Milliseconds of a short signal. A long one takes three times as long, and there is one short pause between two. */
const SHORT = [260, 220, 200] as const;
/** The tone of the telegraph. */
export const TONE = 76;

export interface Signal {
  isLit: boolean;
  /** Which part is heard now, or -1. */
  at: number;
  play(): void;
}

/** `sign` is played by itself whenever it is a new one and somebody can listen. */
export function useSignal(sign: string, isListening: boolean, env: StageEnv, api: StageApi): Signal {
  const [at, setAt] = useState(-1);
  const [isLit, setLit] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setAt(-1);
    setLit(false);
  };
  const play = (delay = 0) => {
    stop();
    const unit = SHORT[env.difficulty - 1] / env.speed;
    const later = (ms: number, act: () => void) => void timers.current.push(setTimeout(act, ms));
    let time = delay;
    [...sign].forEach((beat, i) => {
      const length = beat === '-' ? 3 * unit : unit;
      later(time, () => {
        setAt(i);
        setLit(true);
        api.note(TONE, { instrument: 'flute', seconds: length / 1000, volume: 0.8 });
      });
      later(time + length, () => setLit(false));
      time += length + unit;
    });
    later(time, () => setAt(-1));
  };

  const start = useEffectEvent(() => play(500 / env.speed));
  useEffect(() => {
    if (sign && isListening) start();
    return () => timers.current.forEach(clearTimeout);
  }, [sign, isListening]);
  return { isLit, at, play: () => play() };
}
