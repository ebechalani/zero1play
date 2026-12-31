import { useEffect, useEffectEvent } from 'react';

/** The digits of the keyboard choose a colour, wherever the focus is. 0 is the sponge, when there is one. */
export function useDigits(most: number, least: number, onChoose: (colour: number) => void) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || event.target instanceof HTMLInputElement) return;
    // The place of the key counts, because some keyboards write other digits.
    const digit = Number(/^(?:Digit|Numpad)(\d)$/.exec(event.code)?.[1] ?? -1);
    if (digit >= least && digit <= most) onChoose(digit);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);
}
