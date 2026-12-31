// What is different in one of the two pictures.
import type { Resource, Rng } from '@zero1/core';
import { boxOf, distance, findPlace, floatsIn, overlap, round, type Composition, type Thing } from './scene.ts';

export const KINDS = ['gone', 'other', 'turn', 'size', 'move', 'color'] as const;
export type Kind = (typeof KINDS)[number];

export type Edit =
  | { kind: 'gone' }
  /** Another thing stands there. */
  | { kind: 'other'; id: string }
  | { kind: 'turn' }
  | { kind: 'size'; size: number }
  | { kind: 'move'; x: number; y: number }
  /** Degrees around the circle of colours. */
  | { kind: 'color'; hue: number };

export interface Change {
  /** Which of the things, counted from the back. */
  at: number;
  /** The picture in which it is changed. In the other one everything stays as it was planned. */
  side: 0 | 1;
  edit: Edit;
  /**
   * Turned around, a ball looks the same, and a white cloud has no colour to change. Only the picture
   * itself can tell, and it is not there yet when a round is planned. This is done instead then, and on paper.
   */
  plain?: Edit;
}

/** Numbers, letters and flags would be wrong when they are turned around or coloured. */
const HAS_ONE_LOOK = ['number', 'letter', 'flag', 'symbol'];
/** Units between two changes. On the smallest phone that is still a finger. */
export const APART = 0.72;
/** The kinds that need a look at the picture. */
export const NEEDS_LOOK: readonly Kind[] = ['turn', 'color'];
/** Everybody finds these first. */
const EASY: readonly Kind[] = ['gone', 'other', 'color'];

export interface ChangesWish {
  count: number;
  kinds: readonly Kind[];
  /** From 0 (clear) to 1 (small changes, and things that look alike). */
  subtle: number;
}

interface Scenery extends Composition {
  pool: readonly Resource[];
  place: Resource | undefined;
}

/** The kinds in a mixed order: each one comes before any comes again, and never more than half of them are only a colour. */
function kindsFor(rng: Rng, { count, kinds, subtle }: ChangesWish): Kind[] {
  const usable = kinds.some((kind) => kind !== 'color') ? kinds : (['gone', ...kinds] as const);
  const list: Kind[] = [];
  while (list.length < count) {
    const batch = rng.shuffle(usable);
    if (subtle < 0.3) batch.sort((a, b) => Number(EASY.includes(b)) - Number(EASY.includes(a)));
    list.push(...batch);
  }
  list.length = count;
  const other = usable.filter((kind) => kind !== 'color');
  let colors = 0;
  return list.map((kind) => (kind === 'color' && (colors += 1) > Math.floor(count / 2) ? rng.pick(other) : kind));
}

/** `count` changes, or as many as there is room for. */
export function planChanges(rng: Rng, scenery: Scenery, wish: ChangesWish): Change[] {
  const { things, pool, place, floor } = scenery;
  const byId = new Map(pool.map((resource) => [resource.id, resource]));
  const changes: Change[] = [];
  /** Every place that a ring will close around. */
  const taken: Thing[] = [];
  const used = new Set(things.map(({ id }) => id));
  const isFree = (thing: Thing) => taken.every((other) => distance(thing, other) >= APART);
  /** How much of a thing is covered by those in front of it. */
  const hidden = (index: number) => things.slice(index + 1).reduce((sum, front) => sum + overlap(boxOf(things[index]), boxOf(front)), 0);

  const make = (kind: Kind, thing: Thing): Edit | null => {
    const others = things.filter((other) => other !== thing);
    const resource = byId.get(thing.id)!;
    switch (kind) {
      case 'gone':
        return { kind };
      case 'turn':
        return HAS_ONE_LOOK.includes(resource.kind) ? null : { kind };
      case 'color':
        return HAS_ONE_LOOK.includes(resource.kind) ? null : { kind, hue: rng.pick([120, 150, 180, 210, 240]) };
      case 'size':
        return { kind, size: round(thing.size * (0.56 + 0.12 * wish.subtle)) };
      case 'other': {
        const fitting = pool.filter((other) => other.id !== thing.id && floatsIn(other, place) === thing.floats);
        const fresh = fitting.filter(({ id }) => !used.has(id));
        const choices = rng.shuffle(fresh.length > 0 ? fresh : fitting);
        const isAlike = (other: Resource) => Number(other.category === resource.category);
        if (wish.subtle > 0.6) choices.sort((a, b) => isAlike(b) - isAlike(a));
        return choices.length > 0 ? { kind, id: choices[0].id } : null;
      }
      case 'move': {
        const found = findPlace(rng, thing, thing.floats ? [floor] : [thing.y], others, (next) => distance(next, thing) >= Math.max(APART, thing.size * 0.9) && distance(next, thing) <= 2.2 && isFree(next));
        return found && { kind, x: round(found.x), y: round(found.y) };
      }
    }
  };

  // The clearest things first; those that are partly covered only when they are needed.
  const order = rng.shuffle(things.map((_, index) => index)).sort((a, b) => Number(hidden(a) > 0.04) - Number(hidden(b) > 0.04));
  const plainKinds = wish.kinds.filter((kind) => !NEEDS_LOOK.includes(kind) && kind !== 'move');
  for (const kind of kindsFor(rng, wish)) {
    for (const index of order) {
      const thing = things[index];
      if (changes.some(({ at }) => at === index) || !isFree(thing)) continue;
      let edit = make(kind, thing);
      // A thing without room to move gets smaller, and so on.
      edit ??= make(plainKinds.length > 0 ? rng.pick(plainKinds) : 'gone', thing) ?? { kind: 'gone' };
      const plain = NEEDS_LOOK.includes(edit.kind) ? (make(plainKinds.length > 0 ? rng.pick(plainKinds) : 'gone', thing) ?? { kind: 'gone' }) : undefined;
      for (const one of [edit, plain]) if (one?.kind === 'other') used.add(one.id);
      changes.push({ at: index, side: rng.pick([0, 1] as const), edit, ...(plain && { plain }) });
      taken.push(thing);
      if (edit.kind === 'move') taken.push({ ...thing, x: edit.x, y: edit.y });
      break;
    }
  }
  return changes;
}

/* ---------- The two pictures ---------- */

/** A thing as it is shown: perhaps turned around, or in another colour. */
export interface Shown extends Thing {
  /** The same number in both pictures. */
  at: number;
  isTurned?: boolean;
  hue?: number;
}

/** One of the two pictures. */
export function pictureOf(things: readonly Thing[], changes: readonly Pick<Change, 'at' | 'side' | 'edit'>[], side: 0 | 1): Shown[] {
  const shown = things.flatMap((thing, at): Shown[] => {
    const edit = changes.find((change) => change.at === at && change.side === side)?.edit;
    switch (edit?.kind) {
      case 'gone':
        return [];
      case 'other':
        return [{ ...thing, at, id: edit.id }];
      case 'turn':
        return [{ ...thing, at, isTurned: true }];
      case 'size':
        // In the air it shrinks around its middle, on the ground it goes on standing.
        return [{ ...thing, at, size: edit.size, ...(thing.floats && { y: round(thing.y - (thing.size - edit.size) / 6) }) }];
      case 'move':
        return [{ ...thing, at, x: edit.x, y: edit.y }];
      case 'color':
        return [{ ...thing, at, hue: edit.hue }];
      default:
        return [{ ...thing, at }];
    }
  });
  return shown.sort((a, b) => a.y - b.y);
}

/** Where a change can be seen: one place, or two when something has moved. */
export function placesOf(things: readonly Thing[], { at, edit }: Pick<Change, 'at' | 'edit'>): Thing[] {
  const thing = things[at];
  return edit.kind === 'move' ? [thing, { ...thing, x: edit.x, y: edit.y }] : [thing];
}

/** The change at a point of the picture, or -1. `reach` is how far beside it a finger may come down, in shares of the units. */
export function changeAt(things: readonly Thing[], changes: readonly Pick<Change, 'at' | 'edit'>[], point: { x: number; y: number }, scale: { x: number; y: number; unit: number }, reach: number): number {
  let [best, nearest] = [-1, Infinity];
  changes.forEach((change, index) => {
    for (const { x, y, size } of placesOf(things, change)) {
      const half = Math.max(reach, (size * scale.unit) / 2);
      const [dx, dy] = [Math.abs(point.x - x * scale.x), Math.abs(point.y - (y * scale.y - (size * scale.unit) / 2))];
      if (dx > half || dy > half || Math.hypot(dx, dy) >= nearest) continue;
      [best, nearest] = [index, Math.hypot(dx, dy)];
    }
  });
  return best;
}
