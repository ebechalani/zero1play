import { useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { dialHour, hourOf, minuteOf, type Hand } from './times.ts';

interface Options {
  answer: number;
  /** Morning and afternoon are not the same. */
  isDay: boolean;
  env: StageEnv;
  api: StageApi;
  onRight(): void;
  onWrong(value: number): void;
}

/** A time that a child has set is right in two ways: its hours and its minutes. */
export function useCheck({ answer, isDay, env, api, onRight, onWrong }: Options) {
  const [isSolved, setSolved] = useState(false);
  const [misses, setMisses] = useState(0);
  const isOver = isSolved || env.reveal;
  const wrongIn = (value: number): Hand[] => {
    const hour = isDay ? hourOf : dialHour;
    return [...(hour(value) === hour(answer) ? [] : ['hour' as const]), ...(minuteOf(value) === minuteOf(answer) ? [] : ['minute' as const])];
  };
  return {
    isSolved, isOver, misses, wrongIn,
    /** After two misses the first help comes by itself. */
    help: Math.max(env.hint, misses >= 2 ? 1 : 0),
    check(value: number) {
      if (isOver || env.paused) return;
      const wrong = wrongIn(value);
      // One sound for both: the last one that matters is heard.
      api.attempt({ question: 'hour', correct: !wrong.includes('hour'), quiet: !wrong.includes('hour') });
      api.attempt({ question: 'minute', correct: !wrong.includes('minute'), quiet: wrong[0] === 'hour' || (wrong.length > 0 && !wrong.includes('minute')) });
      if (wrong.length === 0) {
        setSolved(true);
        return onRight();
      }
      setMisses(misses + 1);
      onWrong(value);
    },
  };
}
