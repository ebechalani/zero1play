// Puts things into a landscape so that it looks right: birds and clouds in the air, houses at the
// back, small things in front, and nothing hidden behind something else.
import type { Resource, Rng } from '@zero1/core';

/** A thing in the picture. `x` is its middle and `y` its lower edge, as shares of the picture; `size` counts in units. */
export interface Thing {
  id: string;
  x: number;
  y: number;
  size: number;
  /** It hangs in the air, floats in water or drifts in space, so it throws no shadow. */
  floats: boolean;
}
export interface Spot {
  x: number;
  y: number;
}

/**
 * A picture is planned with 4 × 3 units. On the screen it may be wider or higher: places move apart
 * with it and sizes follow the shorter side, so things can only get more room, never less.
 */
export const UNITS = { width: 4, height: 3 } as const;
/** Pixels of one unit in a picture of this size. */
export const unitOf = (width: number, height: number) => Math.min(width / UNITS.width, height / UNITS.height);

/** From the back to the front: where feet stand, and how much larger things look there. */
const ROWS = [
  { y: 0.72, scale: 0.92 },
  { y: 0.845, scale: 1.02 },
  { y: 0.97, scale: 1.12 },
] as const;
/** The lower end of the sky. */
const HORIZON = 0.52;
/** Things may stand a little in front of each other, that makes the picture deep. More would hide them. */
const HIDDEN = 0.16;
/** Drawings leave some room at the edges of their square. */
const MARGIN = 0.06;

/* ---------- Facts ---------- */

const has = ({ tags }: Resource, ...words: string[]) => words.some((word) => tags.includes(word));

/** In the air: whatever flies or belongs to the sky. A bird on its two legs is drawn standing. */
function isInTheAir(thing: Resource): boolean {
  const { movement, legs, travels, wheels } = thing.attributes;
  if (wheels && wheels !== '0' && travels !== 'air') return false;
  return (movement === 'fly' && legs !== '2') || travels === 'air' || travels === 'space' || has(thing, 'sky', 'air');
}
const isWater = (place: Resource | undefined) => place !== undefined && has(place, 'underwater');
const isSpace = (place: Resource | undefined) => place !== undefined && has(place, 'space', 'planets');

/** Does it hang free in this place, or does it stand on the ground? */
export function floatsIn(thing: Resource, place: Resource | undefined): boolean {
  return isInTheAir(thing) || (isWater(place) && thing.attributes.movement === 'swim');
}

/** So many things make a picture. */
const ENOUGH = 6;

/**
 * Whales belong into the sea, and cows neither there nor into space. When there are enough things
 * that belong here, only they come. Otherwise everything is welcome: it is only a game.
 */
export function guestsOf(pool: readonly Resource[], place: Resource | undefined): readonly Resource[] {
  const isOfTheSea = ({ attributes }: Resource) => attributes.habitat === 'sea' || attributes.movement === 'swim';
  const isOfSpace = (thing: Resource) => thing.attributes.travels === 'space' || has(thing, 'space');
  const belongs = (thing: Resource) => {
    if (isWater(place)) return isOfTheSea(thing);
    if (isOfTheSea(thing)) return false;
    return isSpace(place) ? isOfSpace(thing) || thing.attributes.living !== 'living' : !isOfSpace(thing) || has(thing, 'sky');
  };
  const guests = pool.filter(belongs);
  return guests.length >= Math.min(ENOUGH, pool.length) ? guests : pool;
}

/** Whether nobody would be surprised to see it far away, or close by. */
type Bulk = 'large' | 'usual' | 'small';
function bulkOf(thing: Resource): Bulk {
  const { room, wheels, legs, movement } = thing.attributes;
  if ((room === 'outdoors' && !wheels) || has(thing, 'landscape', 'building', 'park', 'fir tree', 'tower', 'big', 'tall')) return 'large';
  if (legs === '6' || movement === 'crawl' || ['fruits', 'vegetables', 'food'].includes(thing.category) || has(thing, 'garden', 'baby animal', 'autumn')) return 'small';
  return 'usual';
}
const BULK: Record<Bulk, { scale: number; rows: readonly (typeof ROWS)[number][] }> = {
  large: { scale: 1.25, rows: [ROWS[0], ROWS[0], ROWS[1]] },
  usual: { scale: 1, rows: ROWS },
  small: { scale: 0.8, rows: [ROWS[1], ROWS[2], ROWS[2]] },
};

/* ---------- Room ---------- */

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
/** What a thing covers, in units. */
export function boxOf({ x, y, size }: Pick<Thing, 'x' | 'y' | 'size'>): Box {
  const [middle, bottom, inset] = [x * UNITS.width, y * UNITS.height, size * MARGIN];
  return { left: middle - size / 2 + inset, right: middle + size / 2 - inset, top: bottom - size + inset, bottom: bottom - inset };
}
export function overlap(a: Box, b: Box): number {
  return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
}
const areaOf = (box: Box) => (box.right - box.left) * (box.bottom - box.top);
export const middleOf = ({ x, y, size }: Pick<Thing, 'x' | 'y' | 'size'>) => ({ x: x * UNITS.width, y: y * UNITS.height - size / 2 });
export const distance = (a: Pick<Thing, 'x' | 'y' | 'size'>, b: Pick<Thing, 'x' | 'y' | 'size'>) => {
  const [p, q] = [middleOf(a), middleOf(b)];
  return Math.hypot(p.x - q.x, p.y - q.y);
};

/** Is there room for it beside the others? Between things in the air there is always a gap. */
export function hasRoom(thing: Thing, others: readonly Thing[]): boolean {
  const box = boxOf(thing);
  if (box.left < 0 || box.right > UNITS.width || box.top < 0) return false;
  return others.every((other) => {
    const rival = boxOf(other);
    const most = thing.floats || other.floats ? 0 : HIDDEN * Math.min(areaOf(box), areaOf(rival));
    return overlap(box, rival) <= most;
  });
}

/** A free place for something of this size, far from the others, or null. */
export function findPlace(rng: Rng, { id, size, floats }: Pick<Thing, 'id' | 'size' | 'floats'>, rows: readonly number[], others: readonly Thing[], isGood: (thing: Thing) => boolean = () => true): Thing | null {
  let best: Thing | null = null;
  let widest = -1;
  const edge = (size / 2) * (1 - MARGIN);
  for (let i = 0; i < 30; i++) {
    const x = (edge + rng.next() * (UNITS.width - 2 * edge)) / UNITS.width;
    const y = floats ? size / UNITS.height + rng.next() * (rows[0] - size / UNITS.height) : rng.pick(rows) + (rng.next() - 0.5) * 0.03;
    const thing = { id, x, y, size, floats };
    if (!hasRoom(thing, others) || !isGood(thing)) continue;
    const gap = Math.min(9, ...others.map((other) => distance(thing, other) - (other.size + size) / 2));
    if (gap > widest) [best, widest] = [thing, gap];
  }
  return best;
}

/* ---------- The whole picture ---------- */

export interface Composition {
  things: Thing[];
  /** How low things may hang: the horizon, or almost the ground of the sea. */
  floor: number;
}

/** Chooses `count` things. Everything comes once before anything comes twice, and never too much hangs in the sky. */
function choose(rng: Rng, pool: readonly Resource[], place: Resource | undefined, count: number, isDeep: boolean): Resource[] {
  const inAir = rng.shuffle(pool.filter((thing) => floatsIn(thing, place)));
  const onGround = rng.shuffle(pool.filter((thing) => !floatsIn(thing, place)));
  const most = isDeep || onGround.length === 0 ? count : Math.min(5, Math.round(count * 0.4));
  const chosen = inAir.slice(0, onGround.length === 0 ? count : Math.max(Math.min(most, inAir.length), 0));
  const share = isDeep ? Math.min(chosen.length, count - Math.min(onGround.length, Math.floor(count / 3))) : chosen.length;
  chosen.length = share;
  chosen.push(...onGround.slice(0, count - chosen.length));
  // Not enough on the ground: more from the air, and then a second one of what there is.
  chosen.push(...inAir.filter((thing) => !chosen.includes(thing)).slice(0, count - chosen.length));
  const again = isDeep ? rng.shuffle(pool) : onGround.length > 0 ? onGround : inAir;
  for (let i = 0; chosen.length < count && again.length > 0; i++) chosen.push(again[i % again.length]);
  return chosen;
}

/** So often everything is set anew before it gets smaller. */
const TRIALS = 10;

/** Sets a number of things into a place. The same chance always gives the same picture. */
export function compose(rng: Rng, pool: readonly Resource[], place: Resource | undefined, count: number): Composition {
  const isDeep = isWater(place) || isSpace(place) || pool.every((thing) => floatsIn(thing, place));
  const floor = isDeep ? 0.93 : HORIZON;
  const chosen = choose(rng, pool, place, count, isDeep).map((resource) => ({ resource, floats: floatsIn(resource, place), bulk: BULK[bulkOf(resource)] }));
  // Large things look for their place first.
  chosen.sort((a, b) => b.bulk.scale - a.bulk.scale);
  // Things get smaller until all of them have found one.
  for (let trial = 0; ; trial++) {
    const size = 1.2 * 0.95 ** Math.floor(trial / TRIALS);
    const things: Thing[] = [];
    for (const { resource, floats, bulk } of chosen) {
      const row = rng.pick(bulk.rows);
      const wanted = floats ? size * (isDeep ? 0.98 : 0.86) : size * bulk.scale * row.scale;
      // In the sky there is only so much height.
      const room = floats && !isDeep ? Math.min(wanted, 1.05) : wanted;
      const thing = findPlace(rng, { id: resource.id, size: round(room), floats }, floats ? [floor] : [row.y], things);
      if (!thing) break;
      things.push({ ...thing, x: round(thing.x), y: round(thing.y) });
    }
    // Whatever is further down stands in front.
    if (things.length === chosen.length) return { things: things.sort((a, b) => a.y - b.y), floor };
  }
}

export const round = (value: number) => Math.round(value * 1000) / 1000;
