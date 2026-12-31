import { useLayoutEffect, useRef, type RefObject } from 'react';
import type { Resource } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';

/** What was found leaps out of the landscape and flies into the glass that asked for it. */
export function Fetched({ resource, from, to, speed, onThere }: { resource: Resource | undefined; from: DOMRect; to: RefObject<HTMLElement | null>; speed: number; onThere(): void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const [body, goal] = [ref.current!, to.current!.getBoundingClientRect()];
    const start = body.getBoundingClientRect();
    const at = (x: number, y: number, size: number, turn = 0) => ({ transform: `translate(${x - start.x - start.width / 2}px, ${y - start.y - start.height / 2}px) scale(${size / start.width}) rotate(${turn}deg)` });
    const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
    const [toX, toY] = [goal.x + goal.width / 2, goal.y + goal.height / 2];
    const large = Math.max(from.width * 1.5, start.width);
    const flight = body.animate(
      [
        { ...at(x, y, from.width), easing: 'ease-out' },
        { ...at(x, y - from.height * 0.5, large, -8), offset: 0.3, easing: 'ease-in-out' },
        { ...at(x, y - from.height * 0.4, large, 8), offset: 0.55, easing: 'ease-in' },
        at(toX, toY, goal.width * 0.72),
      ],
      { duration: 1000 / speed, fill: 'forwards' },
    );
    flight.finished.then(onThere, () => {});
    return () => flight.cancel();
    // It flies once. Nothing of this changes on the way.
  }, []);
  return (
    <span className="ptr-fetched" ref={ref} aria-hidden>
      <Picture resource={resource} still alt="" />
    </span>
  );
}
