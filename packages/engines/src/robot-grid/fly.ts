import type { StageEnv } from '@zero1/engine-sdk';

/** Milliseconds. */
const FLIGHT = 460;

/** A bead of the answer comes flying from its command on the shelf to the place on the string where it already belongs. */
export function fly(from: Element | null, bead: HTMLElement | null, { reducedMotion, speed }: Pick<StageEnv, 'reducedMotion' | 'speed'>) {
  if (reducedMotion || !from || !bead) return;
  const [a, b] = [from.getBoundingClientRect(), bead.getBoundingClientRect()];
  // The stage may be shown smaller or bigger than it is.
  const zoom = b.width / bead.offsetWidth;
  const [x, y] = [(a.x + a.width / 2 - b.x - b.width / 2) / zoom, (a.y + a.height / 2 - b.y - b.height / 2) / zoom];
  bead.dataset.flying = '';
  bead.animate(
    [{ transform: `translate(${x}px, ${y}px) scale(${a.width / b.width})` }, { transform: `translate(${x * 0.4}px, ${y * 0.4 - b.height * 0.3}px) scale(1.15)`, offset: 0.6 }, { transform: 'none' }],
    { duration: FLIGHT / speed, easing: 'ease-in-out' },
  ).onfinish = () => delete bead.dataset.flying;
}
