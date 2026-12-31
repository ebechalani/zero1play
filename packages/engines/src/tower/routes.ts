// The ways that rings fly, as legs for flights.ts.
import type { Leg, Pose } from './flights.ts';
import { halfHeight, type Plan, type RingShape } from './layout.ts';

/** Where a ring rests: `place` counts from the bottom. Rings of one tower are equally high. */
export const restAt = ({ xs, floor, ring }: Plan, pole: number, place: number): Pose => ({ x: xs[pole], y: floor - ring.step * (place + 0.5) });
export const hoverAt = ({ xs, hover }: Plan, pole: number): Pose => ({ x: xs[pole], y: hover });

/** Pixels that take a millisecond, on a stage of usual size. */
const speedOf = (plan: Plan) => Math.max(0.6, (plan.floor - plan.hover) / 330);
const time = (plan: Plan, distance: number, from: number, to: number) => Math.min(to, Math.max(from, Math.abs(distance) / speedOf(plan)));

/** Up, until the ring is free of its stick. */
export const up = (plan: Plan, now: Pose, pole: number, layer: number): Leg[] => [
  { to: hoverAt(plan, pole), ms: time(plan, now.y - plan.hover, 110, 230), ease: 'cubic-bezier(0.3, 1.25, 0.6, 1)', layer },
];

/** From wherever it is, over the sticks to another one. */
export function over(plan: Plan, now: Pose, pole: number): Leg[] {
  const x = plan.xs[pole];
  const legs: Leg[] = [];
  const isLow = now.y > plan.hover + 4;
  const home = plan.xs.findIndex((other) => Math.abs(other - now.x) < 3);
  // A ring that is around a stick has to go up first. One that somebody held before the sticks takes the short way.
  if (isLow && home >= 0 && home !== pole) legs.push({ to: { x: now.x, y: plan.hover }, ms: time(plan, now.y - plan.hover, 90, 200), ease: 'ease-out' });
  const far = Math.abs(x - now.x);
  if (far > 1 || (isLow && legs.length === 0)) legs.push({ to: { x, y: plan.hover }, ms: time(plan, Math.max(far, now.y - plan.hover), 90, 300), ease: 'cubic-bezier(0.45, 0, 0.4, 1)' });
  return legs;
}

/** Down along the stick. It lands with some weight and comes to rest. */
export function down(plan: Plan, pole: number, place: number, landed: () => void): Leg[] {
  const rest = restAt(plan, pole, place);
  const sink = plan.ring.step * 0.09;
  return [
    { to: rest, ms: time(plan, rest.y - plan.hover, 120, 250), ease: 'cubic-bezier(0.55, 0.05, 0.9, 0.6)', layer: place, arrived: landed },
    { to: { ...rest, y: rest.y + sink, squash: 0.18 }, ms: 65, ease: 'ease-out' },
    { to: { ...rest, y: rest.y - sink * 0.5, squash: -0.06 }, ms: 95 },
    { to: rest, ms: 80 },
  ];
}

/** A big ring on a small one: it sits there askew, giggles, slips off and goes home. */
export function slip(plan: Plan, pole: number, place: number, big: RingShape, small: RingShape, giggle: () => void): Leg[] {
  const side = pole === 2 ? -1 : 1;
  const top = restAt(plan, pole, place);
  const lean = (turn: number, x = 0): Pose => ({ x: top.x + side * x, y: top.y - halfHeight(big) * 0.1, turn: side * turn });
  const off = (big.width + small.width) * 0.22;
  return [
    { to: lean(0), ms: time(plan, top.y - plan.hover, 120, 240), ease: 'cubic-bezier(0.55, 0.05, 0.9, 0.6)', layer: place, arrived: giggle },
    { to: lean(9), ms: 110 },
    { to: lean(-8), ms: 130 },
    { to: lean(7), ms: 120 },
    { to: { x: top.x + side * off, y: top.y - plan.ring.step * 0.2, turn: side * 24 }, ms: 190, free: true, ease: 'ease-in' },
    { to: { x: top.x + side * off * 1.2, y: plan.hover, turn: 0 }, ms: 220, free: true, ease: 'ease-out' },
  ];
}
