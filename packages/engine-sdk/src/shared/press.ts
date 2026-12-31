// Two fingers that tap at the same moment are no click for a browser, and at a big board two
// children often do. So a touch counts as soon as it ends. Everything else is an ordinary click.
import { useRef, type MouseEvent, type PointerEvent } from 'react';

/** Milliseconds within which a click still belongs to the touch before it. */
const ECHO = 500;

/** The click of a key or a screen reader. No finger has made it, so it is never the echo of a touch. */
export const isKeyClick = ({ detail }: { detail: number }): boolean => detail === 0;

/** The finger has not slipped off. */
function isInside({ currentTarget, clientX, clientY }: PointerEvent): boolean {
  const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
  return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
}

/** What a button of a game needs to hear every tap, also when many fingers play together. */
export function usePress<Button extends HTMLElement>(onPress: (button: Button) => void) {
  const touchedAt = useRef(-Infinity);
  return {
    onClick(event: MouseEvent<Button>) {
      if (isKeyClick(event) || event.timeStamp - touchedAt.current > ECHO) onPress(event.currentTarget);
    },
    onPointerUp(event: PointerEvent<Button>) {
      if (event.pointerType !== 'touch' || !isInside(event)) return;
      touchedAt.current = event.timeStamp;
      onPress(event.currentTarget);
    },
  };
}
