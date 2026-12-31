// A small round piece of the picture, and the places where it could be.
import type { Rng } from '@zero1/core';
import { boxOf, distance, round, UNITS, type Spot, type Thing } from './scene.ts';

export interface Detail {
  /** The thing that the detail belongs to. */
  target: number;
  /** Half of the detail, as a share of the thing. */
  radius: number;
  /** Middles of details that are worth a look, from the middle of the thing and as shares of it. The stage chooses, because only the picture itself tells what can be seen there. */
  points: Spot[];
  /** For sharp eyes: it is the point that tells less, a patch of fur and not a face. */
  isTricky: boolean;
  /** The things that are marked as possible answers. Empty: it can be anywhere. */
  marks: number[];
  /** Quarters by which the detail is turned. */
  turns: number;
}

export interface DetailWish {
  /** How many places are marked. 0: none, the whole picture. */
  marks: number;
  /** From 0 (nearly the whole thing) to 1 (a small spot of it). */
  subtle: number;
  /** May it lie on its side? */
  canTurn: boolean;
}

/** Units between two marks, so that their rings hardly touch each other. When there is no room for that, they may come closer. */
const APART = 1.05;

/** Only the highest level is as subtle as this. */
const TRICKY = 0.65;

/** Is this point of the thing in front of everything else? */
function isOpen(things: readonly Thing[], index: number, { x, y }: Spot): boolean {
  const { x: middle, y: foot, size } = things[index];
  const [px, py] = [middle * UNITS.width + x * size, foot * UNITS.height - size / 2 + y * size];
  return things.slice(index + 1).every((front) => {
    const box = boxOf(front);
    return px < box.left || px > box.right || py < box.top || py > box.bottom;
  });
}

/** `asked` are the things that were looked for in the rounds before. They get their turn again when no other is left. */
export function planDetail(rng: Rng, things: readonly Thing[], wish: DetailWish, asked: ReadonlySet<string>): Detail {
  const all = rng.shuffle(things.map((_, index) => index));
  const target = all.find((index) => !asked.has(things[index].id)) ?? all[0];
  const radius = round(0.42 - 0.26 * wish.subtle);
  /** The smaller the detail, the further from the middle it can lie. */
  const range = 0.4 - radius * 0.75;
  const points: Spot[] = [];
  for (let i = 0; i < 40 && points.length < 8; i++) {
    const point = { x: round((rng.next() * 2 - 1) * range), y: round((rng.next() * 2 - 1) * range) };
    if (isOpen(things, target, point)) points.push(point);
  }
  if (points.length === 0) points.push({ x: 0, y: 0 });

  const marks = wish.marks > 0 ? [target] : [];
  for (const gap of [APART, APART * 0.8, APART * 0.6]) {
    for (const index of all) {
      if (marks.length >= wish.marks) break;
      if (!marks.includes(index) && marks.every((other) => distance(things[index], things[other]) >= gap)) marks.push(index);
    }
  }
  return { target, radius, points, isTricky: wish.subtle > TRICKY, marks: marks.sort((a, b) => a - b), turns: wish.canTurn ? rng.pick([1, 2, 3]) : 0 };
}
