// How wagons move on their own, and what a train sounds like. Nothing here moves for those who asked for calm.
import type { StageApi, StageEnv } from '@zero1/engine-sdk';

type Pace = Pick<StageEnv, 'reducedMotion' | 'speed'>;

const HOP: Keyframe[] = [
  { transform: 'none' },
  { transform: 'scale(1.06, 0.92)', offset: 0.2 },
  { transform: 'translateY(-14%) scale(0.97, 1.04)', offset: 0.52 },
  { transform: 'scale(1.04, 0.95)', offset: 0.84 },
  { transform: 'none' },
];
export function hop(wagon: Element | null | undefined, { reducedMotion, speed }: Pace) {
  if (!reducedMotion) wagon?.animate(HOP, { duration: 420 / speed, easing: 'ease-out' });
}

/** The locomotive pushes: the wagon hits the next one and rolls back a little. */
export function couple(wagon: Element | null | undefined, { reducedMotion, speed }: Pace, ahead: number) {
  if (reducedMotion) return;
  const roll = (share: number) => `translateX(${share * ahead * 100}%)`;
  wagon?.animate([{ transform: 'none' }, { transform: roll(0.05), offset: 0.3 }, { transform: roll(-0.025), offset: 0.65 }, { transform: 'none' }], { duration: 380 / speed, easing: 'ease-out' });
}

/** A wagon flies in a bow from its place in the shed to the rails, where it already stands. */
export function fly(from: DOMRect | undefined, wagon: HTMLElement | null, { reducedMotion, speed }: Pace, ms: number) {
  if (reducedMotion || !from || !wagon) return;
  const to = wagon.getBoundingClientRect();
  // The stage may be shown smaller or bigger than it is.
  const zoom = to.width / wagon.offsetWidth || 1;
  const [x, y] = [(from.x + from.width / 2 - to.x - to.width / 2) / zoom, (from.y + from.height / 2 - to.y - to.height / 2) / zoom];
  wagon.dataset.flying = '';
  wagon.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` }, { transform: `translate(${x * 0.45}px, ${y * 0.4 - to.height * 0.2}px) scale(1.08)`, offset: 0.55 }, { transform: 'none' }], {
    duration: ms / speed,
    easing: 'ease-in-out',
  }).onfinish = () => delete wagon.dataset.flying;
}

type Note = StageApi['note'];
export const whistle = (note: Note) => [81, 85].forEach((pitch) => note(pitch, { instrument: 'flute', seconds: 0.5, volume: 0.55 }));
/** Two wagons click together. */
export const click = (note: Note) => note(64, { instrument: 'woodblock', seconds: 0.1, volume: 0.9 });
/** Milliseconds from one puff to the next, faster and faster. */
const PUFFS = [0, 300, 560, 780, 970, 1130, 1270];
/** Returns what stops it. */
export function chuff(note: Note, speed: number, count = PUFFS.length): () => void {
  const timers = PUFFS.slice(0, count).map((at) => setTimeout(() => note(60, { instrument: 'shaker', seconds: 0.12, volume: 0.5 }), at / speed));
  return () => timers.forEach(clearTimeout);
}
