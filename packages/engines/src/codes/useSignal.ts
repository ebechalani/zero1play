// Plays shorts and longs, as a lamp and as a tone.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';

/** Milliseconds of a short signal. A long one takes three times as long, and there is one short pause between two. */
const SHORT = [260, 220, 200] as const;
/** Milliseconds before a new signal. */
const BEFORE = 500;
/** The tone of the telegraph. */
export const TONE = 76;

export interface Signal {
  isLit: boolean;
  /** Which part is heard now, or -1. */
  at: number;
  play(): void;
}

/** `sign` is played by itself whenever it is a new one and somebody can listen. `turn` tells two equal signs in a row from each other. */
export function useSignal(sign: string, turn: number, isListening: boolean, env: StageEnv, api: StageApi): Signal {
  const [at, setAt] = useState(-1);
  const [isLit, setLit] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setAt(-1);
    setLit(false);
  };
  const play = () => {
    stop();
    const unit = SHORT[env.difficulty - 1] / env.speed;
    const later = (ms: number, act: () => void) => void timers.current.push(setTimeout(act, ms));
    let time = 0;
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

  /** Who listens is a child who cannot read: first the friend asks, then the signal comes. Saying nothing means waiting for the end of whatever is being said. */
  const start = useEffectEvent((isGone: () => boolean) => {
    const begin = async () => {
      await api.say('');
      if (!isGone()) play();
    };
    timers.current.push(setTimeout(() => void begin(), BEFORE / env.speed));
  });
  useEffect(() => {
    if (!sign || !isListening) return;
    let isGone = false;
    start(() => isGone);
    return () => {
      isGone = true;
      stop();
    };
  }, [sign, turn, isListening]);
  /** A touch plays it again, as long as there is something to find out. */
  return { isLit, at, play: () => isListening && play() };
}
