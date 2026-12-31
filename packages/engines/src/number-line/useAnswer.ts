import { useEffect, useRef, useState } from 'react';
import { useKeys, type StageEnv } from '@zero1/engine-sdk';
import { readTyped, typedAs, type Line } from './line.ts';

/** Milliseconds that a wrong number stays, shaking its head. */
const LOOK = 1200;

export interface AnswerOptions {
  env: StageEnv;
  /** The number that is asked for, or null while nothing is: something moves, or all is done. */
  answer: number | null;
  /** Other numbers that are right as well, such as the one of the other empty house. */
  also?: readonly number[];
  per?: Line['per'];
  /** Tells whether it was right. */
  onAnswer(value: number, tile: HTMLElement | null): boolean;
}

export interface Answering {
  /** What has been written so far: digits and a comma. */
  typed: string;
  /** A wrong number, for a moment. */
  refused: number | null;
  /** 1 shows the numbers around, 2 the answer. After two misses the first help comes by itself. */
  help: number;
  give(value: number, tile: HTMLElement | null): void;
  press(sign: string): void | false;
  erase(): void;
  enter(): void;
}

/** A number is chosen or written, on the screen or with the keys of a keyboard. It is checked as soon as it is right, or as long as the answer. */
export function useAnswer({ env, answer, also = [], per = 1, onAnswer }: AnswerOptions): Answering {
  const [typed, setTyped] = useState('');
  const [refused, setRefused] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const isClosed = answer === null || env.paused || env.reveal;

  const give = (value: number, tile: HTMLElement | null) => {
    if (isClosed) return;
    setTyped('');
    clearTimeout(timer.current);
    if (onAnswer(value, tile)) {
      setRefused(null);
      setMisses(0);
      return;
    }
    setMisses(misses + 1);
    setRefused(value);
    timer.current = setTimeout(() => setRefused(null), LOOK / env.speed);
  };
  const check = (text: string) => {
    const value = readTyped(text, per);
    if (value === null) setTyped('');
    else give(value, null);
  };
  const press = (sign: string): void | false => {
    if (isClosed) return;
    // A number does not begin with a zero, except 0,7.
    const next = typed === '0' && sign !== ',' ? sign : typed + sign;
    if (readTyped(next, per) === null) return false;
    setRefused(null);
    const right = [answer, ...also].map((value) => typedAs(value, per));
    // 10 can still become 102 when that number is right, too.
    if (right.includes(next) || (next.length >= Math.max(...right.map(({ length }) => length)) && !next.endsWith(','))) check(next);
    else setTyped(next);
  };
  const erase = () => {
    setRefused(null);
    setTyped((before) => before.slice(0, -1));
  };
  const enter = () => typed !== '' && check(typed);
  useKeys({ lang: env.lang, paused: isClosed, signs: 'digits', onSign: press, onDelete: erase, onEnter: enter });
  return { typed, refused, help: Math.max(env.hint, misses >= 2 ? 1 : 0), give, press, erase, enter };
}
