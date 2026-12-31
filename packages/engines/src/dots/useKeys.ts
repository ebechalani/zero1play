// Keys for those who play without a finger: typing the number or the letter chooses its dot.
import { useEffect, useEffectEvent, useRef } from 'react';

/** Two digits belong to one number when they follow each other within so many milliseconds. */
const TOGETHER = 1500;

const digit = (key: string) => (/^[٠-٩]$/.test(key) ? String('٠١٢٣٤٥٦٧٨٩'.indexOf(key)) : key);
/** The keys of an Arabic keyboard also write an alif with a hamza. */
const letter = (key: string) => key.toUpperCase().replace(/[أإآ]/, 'ا');

interface Typing {
  isActive: boolean;
  labels: readonly (number | string)[];
  /** The dot whose turn it is. */
  next: number;
  onChoose(dot: number): void;
}

/** What a key means: a dot, or the beginning of a number, or nothing. `typed` are the digits so far. */
export function readKey(key: string, typed: string, labels: readonly (number | string)[], next: number): { dot: number | null; typed: string } {
  const nothing = { dot: null, typed: '' };
  if (typeof labels[0] === 'string') {
    const dot = labels.findIndex((label) => letter(String(label)) === letter(key));
    return dot >= 0 ? { dot, typed: '' } : nothing;
  }
  if (!/^\d$/.test(digit(key))) return nothing;
  const names = labels.map(String);
  const text = typed + digit(key);
  if (names[next] === text) return { dot: next, typed: '' };
  if (names[next]?.startsWith(text)) return { dot: null, typed: text };
  const dot = names.indexOf(text);
  const isBeginning = names.some((name) => name !== text && name.startsWith(text));
  if (dot >= 0 && !isBeginning) return { dot, typed: '' };
  if (isBeginning) return { dot: null, typed: text };
  // Another number begins with this digit.
  return typed === '' ? nothing : readKey(key, '', labels, next);
}

export function useTyping({ isActive, labels, next, onChoose }: Typing) {
  const typed = useRef({ text: '', at: -Infinity });
  const type = useEffectEvent((event: KeyboardEvent) => {
    const { key, repeat, ctrlKey, metaKey, altKey, target, timeStamp } = event;
    if (!isActive || labels.length === 0 || repeat || ctrlKey || metaKey || altKey || [...key].length !== 1) return;
    if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable]')) return;
    const { dot, typed: text } = readKey(key, timeStamp - typed.current.at < TOGETHER ? typed.current.text : '', labels, next);
    typed.current = { text, at: timeStamp };
    if (dot !== null) onChoose(dot);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => type(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);
}
