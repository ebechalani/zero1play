import { useEffect, useEffectEvent } from 'react';

/** The digits of the keyboard choose a colour, wherever the focus is. 0 is the sponge. */
export function useDigits(count: number, onChoose: (kind: number) => void) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.target instanceof HTMLInputElement) return;
    // The place of the key counts, because some keyboards write other digits.
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(event.code)?.[1];
    if (digit !== undefined && Number(digit) <= count) onChoose(Number(digit));
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);
}
