// Everything that can play an instrument: many fingers at once, a mouse, the keys of a computer and
// a screen reader. A sound comes with the touch and not with its end, or it would be too late.
import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { isTaken, type KeyMap } from './keys.ts';

export interface HandsOptions {
  /** A key or bar was struck. `time` is when, in milliseconds like `event.timeStamp`. */
  onPlay(pitch: number, time: number): void;
  /** Nothing can be played, for example while a menu is open. */
  disabled?: boolean;
  /** A finger that glides over the keys plays all of them. Default true. */
  glides?: boolean;
  /** Keys of the computer that play as well, whatever has the focus. */
  keyMap?: KeyMap | null;
  /** The pitches that this instrument has, in the order of the arrow keys. */
  pitches: readonly number[];
}

const pitchAt = (box: Element, target: Element | null) => {
  const key = target?.closest<HTMLElement>('[data-pitch]');
  return key && box.contains(key) ? Number(key.dataset.pitch) : null;
};

/** Put `hands` on the box around the keys, and `data-pitch` on every key. */
export function useHands<Box extends HTMLElement>({ onPlay, disabled = false, glides = true, keyMap = null, pitches }: HandsOptions) {
  /** Which finger or key of the computer is on which pitch. */
  const [down, setDown] = useState<ReadonlyMap<string, number>>(new Map());
  const held = useRef(new Map<string, number>());
  /** The one key that Tab reaches. From there the arrows lead to the others. */
  const [stop, setStop] = useState<number | null>(null);

  const hold = (finger: string, pitch: number | null) => {
    if (pitch === null) held.current.delete(finger);
    else held.current.set(finger, pitch);
    setDown(new Map(held.current));
  };
  const strike = (finger: string, pitch: number, time: number) => {
    hold(finger, pitch);
    onPlay(pitch, time);
  };

  const keyDown = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || isTaken(event)) return;
    const pitch = keyMap?.(event);
    if (pitch === undefined || !pitches.includes(pitch)) return;
    event.preventDefault();
    if (!event.repeat) strike(event.code, pitch, event.timeStamp);
  });
  const keyUp = useEffectEvent((event: globalThis.KeyboardEvent) => held.current.has(event.code) && hold(event.code, null));
  const letGo = useEffectEvent(() => {
    held.current.clear();
    setDown(new Map());
  });
  const listens = keyMap !== null && !disabled;
  useEffect(() => {
    if (!listens) return;
    window.addEventListener('keydown', keyDown, true);
    window.addEventListener('keyup', keyUp, true);
    window.addEventListener('blur', letGo);
    return () => {
      window.removeEventListener('keydown', keyDown, true);
      window.removeEventListener('keyup', keyUp, true);
      window.removeEventListener('blur', letGo);
    };
  }, [listens]);

  const lift = ({ pointerId }: PointerEvent) => hold(`finger ${pointerId}`, null);
  return {
    isDown: (pitch: number) => !disabled && [...down.values()].includes(pitch),
    tabIndexOf: (pitch: number) => (pitch === (stop ?? pitches[0]) ? 0 : -1),
    hands: {
      onPointerDown(event: PointerEvent<Box>) {
        const pitch = pitchAt(event.currentTarget, event.target as Element);
        if (disabled || event.button > 0 || pitch === null) return;
        // From here on every movement of this finger comes to the box, wherever it goes.
        event.currentTarget.setPointerCapture(event.pointerId);
        strike(`finger ${event.pointerId}`, pitch, event.timeStamp);
      },
      onPointerMove({ currentTarget, pointerId, clientX, clientY, timeStamp }: PointerEvent<Box>) {
        const finger = `finger ${pointerId}`;
        const before = held.current.get(finger);
        if (disabled || !glides || before === undefined) return;
        const pitch = pitchAt(currentTarget, document.elementFromPoint(clientX, clientY));
        if (pitch !== null && pitch !== before) strike(finger, pitch, timeStamp);
      },
      onPointerUp: lift,
      onPointerCancel: lift,
      /** Screen readers press without a pointer. */
      onClick(event: MouseEvent<Box>) {
        const pitch = pitchAt(event.currentTarget, event.target as Element);
        if (!disabled && event.detail === 0 && pitch !== null) onPlay(pitch, event.timeStamp);
      },
      onKeyDown(event: KeyboardEvent<Box>) {
        const pitch = pitchAt(event.currentTarget, event.target as Element);
        if (pitch === null) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!disabled && !event.repeat) strike(event.code, pitch, event.timeStamp);
          return;
        }
        const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
        if (way === undefined) return;
        event.preventDefault();
        const next = pitches[pitches.indexOf(pitch) + way];
        if (next === undefined) return;
        setStop(next);
        event.currentTarget.querySelector<HTMLElement>(`[data-pitch="${next}"]`)?.focus();
      },
      onKeyUp(event: KeyboardEvent<Box>) {
        // Some browsers would click when the space bar goes up, and the note would sound twice.
        if (event.key === ' ') event.preventDefault();
        if (held.current.has(event.code)) hold(event.code, null);
      },
    },
  };
}
