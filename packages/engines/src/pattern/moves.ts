// How beads move. All of it is over soon, and nothing here moves for those who asked for calm.
import type { StageEnv } from '@zero1/engine-sdk';

type Pace = Pick<StageEnv, 'reducedMotion' | 'speed'>;

/** Milliseconds: how long a bead takes to appear, and how long at most until the last one begins. */
const APPEAR = 320;
const NEXT = 38;
const LAST = 480;

/** The beads appear on the string one after the other, and then there is something to choose from. */
export function enter(table: HTMLElement, { reducedMotion, speed }: Pace) {
  if (reducedMotion) return;
  const beads = [...table.querySelectorAll<HTMLElement>('[data-bead], [data-choice]')];
  const step = Math.min(NEXT, LAST / beads.length);
  const appear = (element: Element, delay: number, frames: Keyframe[]) => element.animate(frames, { duration: APPEAR / speed, delay: delay / speed, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)', fill: 'backwards' });
  beads.forEach((bead, i) => {
    // Nobody can touch what is not to be seen yet.
    appear(bead, i * step, [{ opacity: 0, transform: 'scale(0.6)', pointerEvents: 'none' }, { opacity: 1, pointerEvents: 'auto', offset: 0.5 }, { transform: 'none', pointerEvents: 'auto' }]);
    const { bead: index } = bead.dataset;
    const halo = index && table.querySelector(`[data-halo="${index}"]`);
    if (halo) appear(halo, i * step, [{ opacity: 0 }, {}]);
  });
}

const HOP: Keyframe[] = [
  { transform: 'none' },
  { transform: 'scale(1.07, 0.91)', offset: 0.18 },
  { transform: 'translateY(-24%) scale(0.96, 1.05)', offset: 0.5 },
  { transform: 'scale(1.05, 0.94)', offset: 0.84 },
  { transform: 'none' },
];

/** Milliseconds. A slow hop still has to land before the next round. */
export const hopTime = (speed: number) => Math.min(400 / speed, 480);

/** A bead hops and lights up. Without motion it only lights up. */
export function hop(bead: Element | null | undefined, { reducedMotion, speed }: Pace) {
  const light = bead?.querySelector('[data-light]');
  light?.animate(reducedMotion ? { opacity: [1, 1] } : { opacity: [0, 1, 0] }, { duration: hopTime(speed) });
  if (!reducedMotion) bead?.animate(HOP, { duration: hopTime(speed), easing: 'ease-out' });
}

/** A bead flies in a bow from one place to another, where it already belongs. */
export function fly(from: Element | null, bead: Element | null, { reducedMotion, speed }: Pace) {
  if (reducedMotion || !from || !bead) return;
  const [a, b] = [from.getBoundingClientRect(), bead.getBoundingClientRect()];
  // The stage may be shown smaller or bigger than it is.
  const zoom = b.width / (bead as HTMLElement).offsetWidth;
  const [x, y] = [(a.x + a.width / 2 - b.x - b.width / 2) / zoom, (a.y + a.height / 2 - b.y - b.height / 2) / zoom];
  bead.setAttribute('data-flying', '');
  bead.animate([{ transform: `translate(${x}px, ${y}px) scale(${a.width / b.width})` }, { transform: `translate(${x * 0.45}px, ${y * 0.4 - b.width * 0.25}px) scale(1.12)`, offset: 0.55 }, { transform: 'none' }], {
    duration: 560 / speed,
    easing: 'ease-in-out',
  }).onfinish = () => bead.removeAttribute('data-flying');
}
