import { useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from 'react';
import { useLocale } from '@zero1/i18n';

/**
 * For the keyboard a wall of tiles is one stop: the arrows go from tile to tile, Home and End to its ends. Every child
 * of the list holds one button, and `stop` is the place of the one that can be reached with Tab.
 */
export function useTileKeys<T extends HTMLElement>(): { list: RefObject<T | null>; stop: number; keys: { onKeyDown(event: KeyboardEvent): void; onFocus(event: FocusEvent): void } } {
  const { dir } = useLocale();
  const list = useRef<T>(null);
  const [stop, setStop] = useState(0);
  const tiles = () => [...list.current!.children] as HTMLElement[];
  const at = (target: EventTarget) => tiles().findIndex((tile) => tile.contains(target as Node));
  const onKeyDown = (event: KeyboardEvent) => {
    const all = tiles();
    const index = at(event.target);
    if (index === -1) return;
    const secondRow = all.findIndex((tile) => tile.offsetTop !== all[0].offsetTop);
    const columns = secondRow === -1 ? all.length : secondRow;
    const forward = dir === 'ltr' ? 1 : -1;
    const steps: Partial<Record<string, number>> = { ArrowRight: forward, ArrowLeft: -forward, ArrowDown: columns, ArrowUp: -columns, Home: -index, End: all.length - 1 - index };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    all[index + step]?.querySelector('button')?.focus();
  };
  return { list, stop, keys: { onKeyDown, onFocus: ({ target }) => setStop(Math.max(0, at(target))) } };
}
