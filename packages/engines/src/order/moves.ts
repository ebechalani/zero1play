// What cards are called on the table, and how they move. All of it is over soon, and nothing here moves for those who asked for calm.
import type { StageEnv } from '@zero1/engine-sdk';

export const cardId = (index: number) => `card-${index}`;
export const placeId = (index: number) => `place-${index}`;

type Pace = Pick<StageEnv, 'reducedMotion' | 'speed'>;

/** Milliseconds: how long a card takes to appear, and how long at most until the last one begins. */
const APPEAR = 340;
const LAST = 420;

/** First comes what carries the cards, then the cards appear one after the other. */
export function enter(table: HTMLElement, { reducedMotion, speed }: Pace) {
  if (reducedMotion) return;
  const cards = [...table.querySelectorAll<HTMLElement>('[data-card]')];
  cards.forEach((card, i) => {
    const frames: Keyframe[] = [{ opacity: 0, transform: 'translateY(30%) scale(0.6)', pointerEvents: 'none' }, { opacity: 1, pointerEvents: 'auto', offset: 0.5 }, { transform: 'none', pointerEvents: 'auto' }];
    card.animate(frames, { duration: APPEAR / speed, delay: (i * Math.min(60, LAST / cards.length)) / speed, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)', fill: 'backwards' });
  });
}

const HOP: Keyframe[] = [
  { transform: 'none' },
  { transform: 'scale(1.06, 0.92)', offset: 0.18 },
  { transform: 'translateY(-16%) scale(0.97, 1.04)', offset: 0.5 },
  { transform: 'scale(1.04, 0.95)', offset: 0.84 },
  { transform: 'none' },
];

export function hop(element: Element | null | undefined, { reducedMotion, speed }: Pace) {
  if (!reducedMotion) element?.animate(HOP, { duration: 380 / speed, easing: 'ease-out' });
}

/** Milliseconds. Also in a slow game the last card of a solution lands before the player goes on. */
const FLIGHT = { usual: 560, longest: 750 };

/** A card flies in a bow from where it was to where it already lies. `from` is measured before it moves. */
export function fly(from: DOMRect | undefined, card: Element | null, { reducedMotion, speed }: Pace) {
  if (reducedMotion || !from || !card) return;
  const to = card.getBoundingClientRect();
  // The stage may be shown smaller or bigger than it is.
  const zoom = to.width / (card as HTMLElement).offsetWidth || 1;
  const [x, y] = [(from.x + from.width / 2 - to.x - to.width / 2) / zoom, (from.y + from.height / 2 - to.y - to.height / 2) / zoom];
  const bow = `translate(${x * 0.45}px, ${y * 0.4 - to.height * 0.25}px) scale(1.08)`;
  card.setAttribute('data-flying', '');
  card.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: bow, offset: 0.55 }, { transform: 'none' }], { duration: Math.min(FLIGHT.longest, FLIGHT.usual / speed), easing: 'ease-in-out' }).onfinish = () => card.removeAttribute('data-flying');
}
