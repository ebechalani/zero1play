// Where things may be in the room. Whatever a child does, the result is a room that looks right:
// pictures hang on the wall, furniture stands on the floor, a cat lands on the sofa and not in the air,
// and nothing can leave the room. Everything here counts in units of the room, 1600 by 900.
import { ROOM } from '@zero1/art';
import type { RoomItem } from '@zero1/core';
import { ANCHORS, type Thing, type Top } from './things.ts';

export interface Placed {
  item: RoomItem;
  thing: Thing;
}
export interface Point {
  x: number;
  y: number;
}
interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** As many as a profile can keep. */
export const MOST_THINGS = 80;

/** The feet of everything that stands on the floor are between these two lines. */
const BACK = 612;
const FRONT = 884;
/** Rugs lie between these two, in front of the skirting board. */
const RUGS = { back: BACK - 8, front: ROOM.height + 6 };
/** The skirting board begins here. */
const WALL_END = 546;
const CEILING = 4;
const WINDOW: Box = { left: 250, top: 60, right: 614, bottom: 430 };
const SILL: Top = { left: 262, right: 602, y: 403 };
/** A thing let go this close to a table or a seat ends up on it. */
const CATCH = 44;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));
const round = (value: number) => Math.round(clamp(value, 0, 1) * 1e4) / 1e4;

export const spotOf = ({ x, y }: RoomItem): Point => ({ x: x * ROOM.width, y: y * ROOM.height });
export const moveTo = (item: RoomItem, { x, y }: Point): RoomItem => ({ ...item, x: round(x / ROOM.width), y: round(y / ROOM.height) });

/** What one sees of a thing, seen from its spot. */
export function shapeOf(thing: Thing, { scale, flip }: Pick<RoomItem, 'scale' | 'flip'>): Box {
  const unit = (thing.width * scale) / 512;
  const [ax, ay] = ANCHORS[thing.kind];
  const [left, top, right, bottom] = thing.box;
  const [a, b] = [(left - ax) * unit, (right - ax) * unit];
  return { left: flip ? -b : a, right: flip ? -a : b, top: (top - ay) * unit, bottom: (bottom - ay) * unit };
}

/** What one sees of a thing, where it is now. */
export function outlineOf({ thing, item }: Placed): Box {
  const { left, top, right, bottom } = shapeOf(thing, item);
  const { x, y } = spotOf(item);
  return { left: x + left, right: x + right, top: y + top, bottom: y + bottom };
}

/** How small and how large a thing can be. It has to fit a finger, and the wall, the floor or the space below the ceiling. */
export function sizesOf(thing: Thing): { min: number; max: number } {
  const [left, top, right, bottom] = thing.box;
  const [width, height] = [((right - left) * thing.width) / 512, ((bottom - top) * thing.width) / 512];
  const room = thing.kind === 'wall' ? WALL_END - CEILING : thing.kind === 'rug' ? RUGS.front - RUGS.back : BACK - CEILING;
  return { min: clamp(84 / Math.max(width, height), 0.4, 1), max: clamp(room / height, 1, 2) };
}

/* ---------- tables, seats and the window sill ---------- */

interface Surface extends Top {
  /** The furniture it belongs to. Null is the window sill. */
  owner: Placed | null;
}

function surfacesOf(room: readonly Placed[]): Surface[] {
  const surfaces: Surface[] = [{ ...SILL, owner: null }];
  for (const owner of room) {
    const { thing, item } = owner;
    const { x, y } = spotOf(item);
    const unit = (thing.width * item.scale) / 512;
    const [ax, ay] = ANCHORS[thing.kind];
    for (const top of thing.tops ?? []) {
      const [a, b] = [(top.left - ax) * unit, (top.right - ax) * unit];
      surfaces.push({ owner, left: x + (item.flip ? -b : a), right: x + (item.flip ? -a : b), y: y + (top.y - ay) * unit });
    }
  }
  return surfaces;
}

/** Large plants do not fit on small tables. */
function fits({ thing, item }: Placed, surface: Top) {
  const { left, right } = shapeOf(thing, item);
  return thing.small === true && right - left <= (surface.right - surface.left) * 1.3;
}

/** What a thing stands on, if that is not the floor. */
function supportOf(one: Placed, room: readonly Placed[]): Surface | undefined {
  if (!one.thing.small) return undefined;
  const { x, y } = spotOf(one.item);
  return surfacesOf(room.filter((other) => other !== one)).findLast((surface) => Math.abs(surface.y - y) < 1.5 && x > surface.left - 1.5 && x < surface.right + 1.5);
}

const standingOn = (owner: Placed, room: readonly Placed[]) => (owner.thing.tops ? room.filter((one) => supportOf(one, room)?.owner === owner) : []);

/** Where a point of a drawing is in the room. */
export function pointOf({ thing, item }: Placed, [px, py]: readonly [number, number, ...unknown[]]): Point {
  const { x, y } = spotOf(item);
  const unit = (thing.width * item.scale) / 512;
  const [ax, ay] = ANCHORS[thing.kind];
  return { x: x + (px - ax) * unit * (item.flip ? -1 : 1), y: y + (py - ay) * unit };
}
/** Where somebody sits on a thing. */
export const seatOf = (one: Placed): Point | null => (one.thing.seat ? pointOf(one, one.thing.seat) : null);

/** The nearest place on the floor where a figure can stand. */
export const walkable = ({ x, y }: Point): Point => ({ x: clamp(x, 110, ROOM.width - 110), y: clamp(y, BACK + 20, FRONT) });

/* ---------- changes ---------- */

/** The nearest place that is allowed, for a thing that was let go somewhere. */
export function settle(one: Placed, room: readonly Placed[]): RoomItem {
  const { item, thing } = one;
  const { min, max } = sizesOf(thing);
  const sized = { ...item, scale: clamp(item.scale, min, max) };
  const shape = shapeOf(thing, sized);
  const wanted = spotOf(item);
  const x = clamp(wanted.x, -shape.left, ROOM.width - shape.right);
  const { y } = wanted;
  if (thing.kind === 'wall') return moveTo(sized, { x, y: clamp(y, CEILING - shape.top, WALL_END - shape.bottom) });
  if (thing.kind === 'rug') return moveTo(sized, { x, y: clamp(y, RUGS.back - shape.top, RUGS.front - shape.bottom) });

  const others = room.filter((other) => other.item.id !== item.id);
  const hangs = thing.kind === 'free' && y < WALL_END;
  const caught = surfacesOf(others)
    .filter((surface) => fits({ thing, item: sized }, surface) && x > surface.left - 24 && x < surface.right + 24)
    // In the air, a thing falls onto what is below it.
    .filter((surface) => Math.abs(surface.y - y) <= CATCH || (y < BACK && surface.y > y && !hangs))
    .sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y))[0];
  if (caught) return moveTo(sized, { x: clamp(x, caught.left, caught.right), y: caught.y });
  if (hangs) return moveTo(sized, { x, y: Math.max(y, CEILING - shape.top) });

  const foot = clamp(y, BACK, FRONT);
  // Let go in front of something large, it stands before it, and does not vanish behind it.
  const own = { left: x + shape.left, right: x + shape.right, top: foot + shape.top, bottom: foot };
  const covers = others.filter((other) => isStanding(other, others) && spotOf(other.item).y > foot && overlap(own, outlineOf(other)) > 0.6);
  return moveTo(sized, { x, y: Math.max(foot, ...covers.map((other) => spotOf(other.item).y)) });
}

/** One step with an arrow key. Upwards from the back of the floor leads onto the next table. */
export function nudge(one: Placed, room: readonly Placed[], dx: number, dy: number): RoomItem {
  const { item, thing } = one;
  const { x, y } = spotOf(item);
  if (thing.kind === 'wall' || thing.kind === 'rug') return settle({ thing, item: moveTo(item, { x: x + dx, y: y + dy }) }, []);
  const on = supportOf(one, room);
  const shape = shapeOf(thing, item);
  const to = (nextX: number, nextY: number) => moveTo(item, { x: clamp(nextX, -shape.left, ROOM.width - shape.right), y: nextY });
  const down = on?.owner ? spotOf(on.owner.item).y : BACK;
  if (on && dy === 0 && x + dx >= on.left && x + dx <= on.right) return to(x + dx, y);
  if (on && dy >= 0) return to(x + dx, clamp(down, BACK, FRONT));
  if (thing.kind === 'free' && y <= WALL_END) return y + dy > WALL_END ? to(x + dx, BACK) : to(x + dx, Math.max(y + dy, CEILING - shape.top));
  if (y + dy >= BACK) return to(x + dx, Math.min(y + dy, FRONT));
  const above = surfacesOf(room.filter((other) => other !== one))
    .filter((surface) => surface.y < y - 1.5 && fits(one, surface) && x >= surface.left && x <= surface.right)
    .sort((a, b) => b.y - a.y)[0];
  if (above) return to(x, above.y);
  return thing.kind === 'free' ? to(x + dx, WALL_END) : to(x + dx, on ? y : BACK);
}

/** Exchanges one thing for its moved, turned or resized self. What stands on it comes along. */
export function replace(room: readonly Placed[], next: RoomItem): RoomItem[] {
  const before = room.find(({ item }) => item.id === next.id);
  if (!before) return room.map(({ item }) => item);
  const riders = new Set(standingOn(before, room).map(({ item }) => item.id));
  const [from, to] = [spotOf(before.item), spotOf(next)];
  const grown = next.scale / before.item.scale;
  const turned = next.flip === before.item.flip ? 1 : -1;
  return room.map(({ item }) => {
    if (item === before.item) return next;
    if (!riders.has(item.id)) return item;
    const { x, y } = spotOf(item);
    return moveTo(item, { x: to.x + (x - from.x) * grown * turned, y: to.y + (y - from.y) * grown });
  });
}

/** Takes one thing out. What stood on it comes down to the floor. */
export function takeOut(room: readonly Placed[], id: string): RoomItem[] {
  const gone = room.find(({ item }) => item.id === id);
  if (!gone) return room.map(({ item }) => item);
  const riders = new Set(standingOn(gone, room).map(({ item }) => item.id));
  return room.filter((one) => one !== gone).map(({ item }) => (riders.has(item.id) ? moveTo(item, { x: spotOf(item).x, y: spotOf(gone.item).y }) : item));
}

/* ---------- what is in front of what ---------- */

const isStanding = ({ thing, item }: Placed, room: readonly Placed[]) =>
  thing.kind === 'floor' || (thing.kind === 'free' && (spotOf(item).y >= BACK - 2 || supportOf({ thing, item }, room) !== undefined));

/** A z-index: first the wall, then the window sill, the rugs, and then the floor from the back to the front. */
export function depthOf(one: Placed, room: readonly Placed[]): number {
  const index = room.indexOf(one);
  if (one.thing.kind === 'rug') return depth(2, 0, index);
  if (!isStanding(one, room)) return depth(0, 0, index);
  const on = supportOf(one, room);
  if (!on) return depth(3, spotOf(one.item).y, index);
  return on.owner ? depth(3, spotOf(on.owner.item).y, room.indexOf(on.owner), 1 + index) : depth(1, 0, index);
}
/** In front of everything on the same line of the floor, for the child and the companion. */
export const depthOnFloor = (y: number) => depth(3, y, MOST_THINGS);
/** Before a seat and everything on it. */
export const depthOnSeat = (seat: Placed, room: readonly Placed[]) => depthOf(seat, room) + MOST_THINGS + 10;

const depth = (level: number, y: number, index: number, rider = 0) => level * 1e8 + Math.round(y * 10) * 1e4 + index * 100 + rider;
const levelOf = (value: number) => Math.floor(value / 1e8);
/** Whether something with this depth hangs on the wall. */
export const isOnWall = (depth: number) => levelOf(depth) === 0;

/** Share of the first box that the second one covers. */
function overlap(a: Box, b: Box): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return width > 0 && height > 0 ? (width * height) / ((a.right - a.left) * (a.bottom - a.top)) : 0;
}

/** Things that hide a part of this one, and that it could stand before. */
function hiding(one: Placed, room: readonly Placed[]): Placed[] {
  const own = depthOf(one, room);
  const riders = standingOn(one, room);
  return room.filter((other) => {
    if (other === one || riders.includes(other)) return false;
    const theirs = depthOf(other, room);
    return theirs > own && levelOf(theirs) === levelOf(own) && overlap(outlineOf(one), outlineOf(other)) > 0;
  });
}
export const isInFront = (one: Placed, room: readonly Placed[]) => hiding(one, room).length === 0;

/** Brings a thing before everything that hides it. On the floor it takes a step forward for that. */
export function toFront(room: readonly Placed[], id: string): RoomItem[] {
  const one = room.find(({ item }) => item.id === id);
  if (!one) return room.map(({ item }) => item);
  const { item } = one;
  const { x, y } = spotOf(item);
  const steps = levelOf(depthOf(one, room)) === 3 && !supportOf(one, room);
  const foot = steps ? Math.max(y, ...hiding(one, room).map((other) => spotOf((supportOf(other, room)?.owner ?? other).item).y)) : y;
  const next = replace(room, moveTo(item, { x, y: foot }));
  return [...next.filter((other) => other.id !== id), ...next.filter((other) => other.id === id)];
}

/** Somebody who stands there cannot be seen well behind the furniture. */
export function isHidden({ x, y }: Point, room: readonly Placed[]): boolean {
  const own = { left: x - 100, right: x + 100, top: y - 220, bottom: y };
  return room.some((other) => isStanding(other, room) && spotOf(other.item).y > y && overlap(own, outlineOf(other)) > 0.3);
}

/** A place where a new thing covers as little as possible, in the part of the room that is on the screen. */
export function freeSpot(thing: Thing, room: readonly Placed[], { from, to }: { from: number; to: number } = { from: 0, to: ROOM.width }): Point {
  const shape = shapeOf(thing, { scale: 1, flip: false });
  const onWall = thing.kind === 'wall';
  const obstacles = room.filter((other) => other.thing.kind === thing.kind || (thing.kind !== 'rug' && other.thing.kind !== 'rug' && (onWall || isStanding(other, room)))).map(outlineOf);
  if (onWall) obstacles.push(WINDOW);
  const rows = onWall ? [0, 1, 2, 3, 4].map((row) => CEILING + 30 - shape.top + row * 60).filter((y) => y + shape.bottom <= WALL_END) : thing.kind === 'rug' ? [760] : [760, 840, 690, 640];
  const middle = clamp((from + to) / 2, -shape.left, ROOM.width - shape.right);
  let best: Point = { x: middle, y: rows[0] ?? WALL_END - shape.bottom };
  let least = Infinity;
  rows.forEach((y, row) => {
    for (let x = Math.max(from, 0) - shape.left; x <= Math.min(to, ROOM.width) - shape.right; x += 40) {
      const own = { left: x + shape.left, right: x + shape.right, top: y + shape.top, bottom: y + shape.bottom };
      const cost = obstacles.reduce((sum, box) => sum + overlap(own, box) + overlap(box, own), 0) + Math.abs(x - middle) / 8000 + row / 100;
      if (cost < least) [best, least] = [{ x, y }, cost];
    }
  });
  return best;
}

/** A room as it was stored, made fit to be shown: things whose drawing or size has changed find a place again. */
export function tidy(room: readonly Placed[]): RoomItem[] {
  return room.map((one) => {
    const { item, thing } = one;
    const { min, max } = sizesOf(thing);
    const shape = shapeOf(thing, item);
    const { x, y } = spotOf(item);
    const isInside = x + shape.left >= -2 && x + shape.right <= ROOM.width + 2 && item.scale >= min && item.scale <= max;
    const isAtHome =
      thing.kind === 'wall' ? y + shape.top >= CEILING - 2 && y + shape.bottom <= WALL_END + 2
      : thing.kind === 'rug' ? y + shape.top >= RUGS.back - 2 && y + shape.bottom <= RUGS.front + 2
      : (y >= BACK - 2 && y <= FRONT + 2) || supportOf(one, room) !== undefined || (thing.kind === 'free' && y <= WALL_END + 2);
    return isInside && isAtHome ? item : settle(one, room);
  });
}
