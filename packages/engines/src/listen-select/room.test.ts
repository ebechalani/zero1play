import { describe, expect, it } from 'vitest';
import { HANG, planAnswer, planStage, type Plan, type Wishes } from './room.ts';

/** What the player leaves for a stage: phones upright and lying, tablets, laptops, whiteboards. */
const STAGES = [[344, 359], [374, 576], [634, 314], [771, 492], [1029, 664], [1548, 971]] as const;
const COUNTS = [2, 3, 4, 5, 6, 7, 8, 9];
/** Capsules for a long word on one line and on two. */
const feet = (scale: number) => [{ width: 180 * scale, height: 31 * scale }, { width: 125 * scale, height: 52 * scale }];
const wish = (change: Partial<Wishes>): Wishes => ({ width: 771, height: 492, count: 4, scale: 1, dir: 'ltr', feet: feet(1), ...change });

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const boxAt = (x: number, top: number, width: number, height: number): Box => ({ left: x - width / 2, right: x + width / 2, top, bottom: top + height });
const meet = (a: Box, b: Box) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
/** Distance between a box and the middle of something round. */
const apart = ({ left, right, top, bottom }: Box, { x, y }: { x: number; y: number }) => Math.hypot(Math.max(0, left - x, x - right), Math.max(0, top - y, y - bottom));

/** Everything is on the stage, and nothing lies on another thing. */
function expectTidy({ ring, foot, disc, spots }: Plan, { width, height, count, label }: Wishes) {
  const capsule = boxAt(ring.x, ring.y + ring.size / 2 - foot.height * (1 - HANG), foot.width, foot.height);
  const names = label ? spots.map(({ x, y }) => boxAt(x, y + disc / 2, label.width, label.height)) : [];
  const round = [...spots.map((spot) => ({ ...spot, size: disc })), ring];
  expect(spots).toHaveLength(count);
  for (const box of [...round.map(({ x, y, size }) => boxAt(x, y - size / 2, size, size)), ...names, capsule]) {
    expect(Math.max(-box.left, box.right)).toBeLessThan(width / 2 + 0.5);
    expect(Math.max(-box.top, box.bottom)).toBeLessThan(height / 2 + 0.5);
  }
  round.forEach((a, i) => {
    for (const b of round.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan((a.size + b.size) / 2);
  });
  for (const spot of spots) expect(apart(capsule, spot)).toBeGreaterThan(disc / 2);
  names.forEach((name, i) => {
    expect(meet(name, capsule)).toBe(false);
    expect(apart(name, ring)).toBeGreaterThan(ring.size / 2);
    spots.forEach((spot, j) => i !== j && expect(apart(name, spot)).toBeGreaterThan(disc / 2));
    for (const other of names.slice(i + 1)) expect(meet(name, other)).toBe(false);
  });
}

describe('listen-select: room for the toy and its pictures', () => {
  it.each(COUNTS)('has a place for %i pictures in every window', (count) => {
    for (const [width, height] of STAGES) for (const scale of [1, 1.6]) {
      const wishes = wish({ width, height, count, scale, feet: feet(scale) });
      const plan = planStage(wishes)!;
      expectTidy(plan, wishes);
      expect(plan.disc).toBeGreaterThan(64);
      expect(plan.ring.size).toBeGreaterThan(60);
    }
  });
  it.each(COUNTS)('leaves room for the names of %i pictures, or says that there is none', (count) => {
    let found = 0;
    for (const [width, height] of STAGES) for (const label of [{ width: 120, height: 24 }, { width: 190, height: 40 }]) {
      const wishes = wish({ width, height, count, label });
      const plan = planStage(wishes);
      if (!plan) continue;
      found++;
      expectTidy(plan, wishes);
    }
    expect(found).toBeGreaterThan(6);
  });
  it('lies the other way round for readers from right to left', () => {
    for (const [width, height] of STAGES) for (const count of COUNTS) {
      const [a, b] = (['ltr', 'rtl'] as const).map((dir) => planStage(wish({ width, height, count, dir }))!);
      expect(b.spots.map(({ x }) => x + 0)).toEqual(a.spots.map(({ x }) => 0 - x));
      expect(b.ring.x + 0).toBe(0 - a.ring.x);
      expect(b.disc).toBe(a.disc);
    }
  });
  it('stands in the middle, and at the side only when everything gets much bigger', () => {
    expect(COUNTS.map((count) => planStage(wish({ count }))!.ring.x + 0)).toEqual(COUNTS.map(() => 0));
    expect(planStage(wish({ width: 634, height: 314, count: 3 }))!.ring.x).toBeLessThan(0);
  });
  it('has a place for everything even in a window that is tiny for a moment', () => {
    for (const [width, height] of [[40, 300], [300, 40], [120, 120], [13, 13]]) for (const count of [2, 9]) {
      const wishes = wish({ width, height, count, scale: 1.6, feet: feet(1.6) });
      expectTidy(planStage(wishes)!, wishes);
    }
    expect(planStage(wish({ width: 0 }))).toBeNull();
  });
});

describe('listen-select: the answer', () => {
  it('fits, also above the button with which the player goes on', () => {
    for (const [width, height] of STAGES) for (const covered of [0, 92]) for (const scale of [1, 1.6]) {
      // Ten letters on one line, or five on two.
      const { ring, foot } = planAnswer({ width, height: height - covered, scale }, (letters) => [{ width: 7 * letters, height: 1.7 * letters }, { width: 4.5 * letters, height: 2.9 * letters }]);
      expect(ring + foot.height * HANG).toBeLessThanOrEqual(height - covered + 0.5);
      expect(Math.max(ring, foot.width)).toBeLessThanOrEqual(width);
      expect(ring).toBeGreaterThan(150);
    }
  });
});
