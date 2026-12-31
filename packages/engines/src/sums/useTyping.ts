import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@zero1/core';
import { DIGITS, useKeys } from '@zero1/engine-sdk';

export interface TypingOptions {
  lang: Lang;
  speed: number;
  /** The number that is asked for, or null while nothing is. */
  answer: number | null;
  onNumber(value: number): void;
}

/** Milliseconds that a wrong number stays, shaking its head. */
const LOOK = 700;

/** Writes a number, digit by digit. It is checked as soon as it is as long as the answer, or with Enter. */
export function useTyping({ lang, speed, answer, onNumber }: TypingOptions) {
  const [typed, setTyped] = useState('');
  const [refused, setRefused] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const check = (digits: string) => {
    if (digits === '') return;
    setTyped('');
    const value = Number(digits);
    onNumber(value);
    if (value === answer) return setRefused(null);
    setRefused(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setRefused(null), LOOK / speed);
  };
  const press = (digit: string): void | false => {
    if (answer === null) return;
    if (!DIGITS.includes(digit)) return false;
    setRefused(null);
    // A number does not begin with a zero.
    const digits = typed === '0' ? digit : typed + digit;
    if (digits.length >= String(answer).length) check(digits);
    else setTyped(digits);
  };
  const erase = () => {
    setRefused(null);
    setTyped((before) => before.slice(0, -1));
  };
  const enter = () => check(typed);
  useKeys({ lang, paused: answer === null, signs: 'digits', onSign: press, onDelete: erase, onEnter: enter });
  return { typed, refused, press, erase, enter };
}
