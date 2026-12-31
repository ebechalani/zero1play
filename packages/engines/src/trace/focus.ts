import { useLayoutEffect, useRef } from 'react';

/** Somebody who plays with keys was on the board when the last round ended. */
let hasKeys = false;

/** Whoever plays with keys does not have to look for the board again in every round. */
export function useSameFocus<Element extends HTMLElement>() {
  const ref = useRef<Element>(null);
  useLayoutEffect(() => {
    const board = ref.current!;
    if (hasKeys && document.activeElement === document.body) board.focus({ preventScroll: true });
    hasKeys = false;
    return () => {
      hasKeys = board.matches(':focus-visible');
    };
  }, []);
  return ref;
}
