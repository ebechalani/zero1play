// Buttons that are held: by several fingers at once, by a mouse, by the arrow keys and Space, or by a screen reader.
import { useEffect, useEffectEvent, useRef, type KeyboardEvent, type PointerEvent, type RefObject, type SyntheticEvent } from 'react';
import type { Control, Held } from './flight.ts';

const KEYS: Record<string, Control> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
/** A press without a finger and without a key, as screen readers make it, holds for so many milliseconds. */
const PULSE = 450;
/** Steps of the clock for which the shortest tap holds at least. On a slow computer it would be over before anybody looked. */
const TAP = 12;

export interface Hands {
  held: RefObject<Held>;
  /** What is held now, for one step of the clock. */
  read(): Held;
  /** For the button of one control. */
  bind(control: Control): object;
}

export interface HandsOptions {
  /** Its `data-held` names the buttons that are down, for the look of them. */
  root: RefObject<HTMLElement | null>;
  /** What this machine has. Keys for anything else do nothing. */
  controls: readonly Control[];
  /** What the space bar does. */
  space: Control | null;
  disabled: boolean;
  onDown(control: Control): void;
}

export function useHands({ root, controls, space, disabled, onDown }: HandsOptions): Hands {
  const held = useRef<Held>({});
  /** For how many steps a new press still counts, whatever the finger does. */
  const fresh = useRef(new Map<Control, number>());
  /** Which finger or key holds what. */
  const by = useRef(new Map<string, Control>());

  const tell = () => {
    held.current = Object.fromEntries([...by.current.values()].map((control) => [control, true]));
    if (root.current) root.current.dataset.held = Object.keys(held.current).join(' ');
  };
  const grab = (who: string, control: Control) => {
    if (disabled || by.current.get(who) === control) return;
    by.current.set(who, control);
    fresh.current.set(control, TAP);
    tell();
    onDown(control);
  };
  const letGo = (who: string) => by.current.delete(who) && tell();
  const letAllGo = useEffectEvent(() => {
    by.current.clear();
    fresh.current.clear();
    tell();
  });

  const keyDown = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select, [role="dialog"], dialog')) return;
    // Space and Enter belong to the button that has the focus, wherever that is.
    if (event.key === ' ' && target?.closest('button, a, summary')) return;
    const control = event.key === ' ' ? space : KEYS[event.key];
    if (!control || !controls.includes(control)) return;
    event.preventDefault();
    if (!event.repeat) grab(event.code, control);
  });
  const keyUp = useEffectEvent((event: globalThis.KeyboardEvent) => void letGo(event.code));

  useEffect(() => {
    if (disabled) return;
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', letAllGo);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', letAllGo);
      letAllGo();
    };
  }, [disabled]);

  const lift = ({ pointerId }: PointerEvent) => void letGo(`finger ${pointerId}`);
  const hush = (event: SyntheticEvent) => event.preventDefault();
  const read = () => {
    const now = { ...held.current };
    for (const [control, steps] of fresh.current) {
      now[control] = true;
      if (steps > 1) fresh.current.set(control, steps - 1);
      else fresh.current.delete(control);
    }
    return now;
  };
  return {
    held,
    read,
    bind: (control) => ({
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.button > 0) return;
        // From here on this finger belongs to the button, also when it slips off.
        event.currentTarget.setPointerCapture(event.pointerId);
        grab(`finger ${event.pointerId}`, control);
      },
      onPointerUp: lift,
      onPointerCancel: lift,
      onLostPointerCapture: lift,
      // The focus stays where it was, so that Space keeps its meaning after a click. And a long press opens no menu.
      onMouseDown: hush,
      onContextMenu: hush,
      onClick(event: { detail: number }) {
        if (event.detail !== 0) return;
        grab('screen reader', control);
        setTimeout(() => letGo('screen reader'), PULSE);
      },
      onKeyDown(event: KeyboardEvent) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) grab(event.code, control);
      },
      // Some browsers make a click of it when Space is let go. That would be a second press.
      onKeyUp: (event: KeyboardEvent) => event.key === ' ' && event.preventDefault(),
    }),
  };
}
