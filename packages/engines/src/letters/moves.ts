// How letters move. All of it is over soon, and nothing moves for those who asked for calm.
import type { StageEnv } from '@zero1/engine-sdk';

/** A letter flies in a small bow from its tile to the place in the word where it already stands. */
export function fly(from: DOMRect, letter: Element | null | undefined, { reducedMotion, speed }: Pick<StageEnv, 'reducedMotion' | 'speed'>) {
  if (reducedMotion || !letter) return;
  const to = letter.getBoundingClientRect();
  // The stage may be shown smaller or bigger than it is.
  const zoom = to.width / Math.max(1, (letter as HTMLElement).offsetWidth) || 1;
  const [x, y] = [(from.x + from.width / 2 - to.x - to.width / 2) / zoom, (from.y + from.height / 2 - to.y - to.height / 2) / zoom];
  letter.animate(
    [{ transform: `translate(${x}px, ${y}px) scale(1.15)` }, { transform: `translate(${x * 0.4}px, ${y * 0.4 - 24}px) scale(1.3)`, offset: 0.55 }, { transform: 'none' }],
    { duration: 420 / speed, easing: 'ease-in-out' },
  );
}
