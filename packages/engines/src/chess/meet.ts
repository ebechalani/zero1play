// One piece on a board with stars, rocks and guards: how it may move, the shortest way, and how such a board is made.
import { createRng, type Rng } from '@zero1/core';
import { boardOf, isGuarded, KINDS, reachOf, type Board, type Kind, type Numbers } from './board.ts';
import type { MeetRound } from './logic.ts';

export interface Field {
  size: number;
  piece: Kind;
  start: number;
  stars: number[];
  rocks: number[];
  /** Dark pieces. They never move, but nobody may stop where they could take. Whoever is not guarded can be taken. */
  guards: { at: number; kind: Kind }[];
}

/** Where the piece stands, and what is still there: a bit for each star, and after them one for each guard. */
export interface Spot {
  at: number;
  left: number;
}

const ROCK = 1;
const STAR = -1;
const boardFor = ({ size }: Field): Board => boardOf(size, size);
const starBits = ({ stars }: Field) => (1 << stars.length) - 1;
export const beginningOf = (field: Field): Spot => ({ at: field.start, left: (1 << (field.stars.length + field.guards.length)) - 1 });
export const isDone = (field: Field, { left }: Spot) => (left & starBits(field)) === 0;
export const starsLeft = ({ stars }: Field, { left }: Spot) => stars.filter((_, i) => left & (1 << i));
export const guardsLeft = ({ stars, guards }: Field, { left }: Spot) => guards.filter((_, i) => left & (1 << (stars.length + i)));

/** Everything that lies on the board but the piece itself. Guards look past stars, so they are left out for them. */
function thingsOn(field: Field, left: number, withStars: boolean): Numbers {
  const numbers = new Int8Array(field.size * field.size);
  for (const at of field.rocks) numbers[at] = ROCK;
  field.guards.forEach(({ at, kind }, i) => left & (1 << (field.stars.length + i)) && (numbers[at] = -KINDS.indexOf(kind) - 1));
  if (withStars) field.stars.forEach((at, i) => left & (1 << i) && (numbers[at] = STAR));
  return numbers;
}

/** Every place where a guard could take. */
export function guardedIn(field: Field, left: number): boolean[] {
  const seen = thingsOn(field, left, false);
  return Array.from(seen, (_, at) => isGuarded(boardFor(field), seen, at, 1));
}
/** The guards that look at a place. */
export const watchersOf = (field: Field, spot: Spot, place: number) =>
  guardsLeft(field, spot).filter(({ at, kind }) => reachOf(boardFor(field), thingsOn(field, spot.left, false), -KINDS.indexOf(kind) - 1, at).includes(place));

/** Where the piece could go if there were no guards. */
function reached(field: Field, { at, left }: Spot): number[] {
  const things = thingsOn(field, left, true);
  if (field.piece !== 'pawn') return reachOf(boardFor(field), things, KINDS.indexOf(field.piece) + 1, at).filter((to) => things[to] !== ROCK);
  // A pawn goes straight on and takes to the side.
  const next = at - field.size;
  return [...(things[next] === 0 ? [next] : []), ...reachOf(boardFor(field), things, 1, at).filter((to) => things[to]! < 0)];
}
export function movesFrom(field: Field, spot: Spot, guarded = guardedIn(field, spot.left)): number[] {
  return reached(field, spot).filter((to) => !guarded[to]);
}
/** The piece could go there, but a guard is looking. */
export const isForbidden = (field: Field, spot: Spot, to: number) => reached(field, spot).includes(to) && guardedIn(field, spot.left)[to]!;

export function stepTo(field: Field, { left }: Spot, to: number): Spot {
  const star = field.stars.indexOf(to);
  const guard = field.guards.findIndex(({ at }) => at === to);
  const gone = (star >= 0 ? 1 << star : 0) | (guard >= 0 ? 1 << (field.stars.length + guard) : 0);
  return { at: to, left: left & ~gone };
}

/** The shortest way to all stars that are left, or null when there is none any more, as for a pawn that has gone past one. */
export function wayFrom(field: Field, start: Spot): number[] | null {
  const width = 1 << (field.stars.length + field.guards.length);
  const before = new Int32Array(field.size * field.size * width).fill(-1);
  const idOf = ({ at, left }: Spot) => at * width + left;
  const guarded = new Map<number, boolean[]>();
  const queue: Spot[] = [start];
  before[idOf(start)] = idOf(start);
  for (let i = 0; i < queue.length; i++) {
    const spot = queue[i]!;
    if (isDone(field, spot)) {
      const way: number[] = [];
      for (let id = idOf(spot); before[id] !== id; id = before[id]!) way.unshift(Math.floor(id / width));
      return way;
    }
    if (!guarded.has(spot.left)) guarded.set(spot.left, guardedIn(field, spot.left));
    for (const to of movesFrom(field, spot, guarded.get(spot.left))) {
      const next = stepTo(field, spot, to);
      if (before[idOf(next)]! >= 0) continue;
      before[idOf(next)] = idOf(spot);
      queue.push(next);
    }
  }
  return null;
}

/** A pawn never turns around, so its stars lie to the left and to the right of one way up the board. */
function pawnField(rng: Rng, { size, stars }: MeetRound): Field {
  const count = Math.min(stars, size - 2);
  const steps = rng.shuffle(Array.from({ length: size - 1 }, (_, i) => i < count));
  const start = (size - 1) * size + rng.int(1, size - 2);
  let at = start;
  const places: number[] = [];
  for (const takes of steps) {
    const x = at % size;
    const aside = x === 0 ? 1 : x === size - 1 ? -1 : rng.pick([-1, 1]);
    at += -size + (takes ? aside : 0);
    if (takes) places.push(at);
  }
  return { size, piece: 'pawn', start, stars: places, rocks: [], guards: [] };
}

const GUARDS: readonly Kind[] = ['rook', 'bishop', 'knight'];
const TRIES = 12;
/** Beside a pawn most places for a guard would close its only way. */
const GUARD_TRIES = 60;

/** Guards beside a pawn that still leave it a way to all the stars. */
function withGuards(rng: Rng, field: Field, count: number): Field {
  let best = field;
  for (let tries = 0; tries < GUARD_TRIES * count && best.guards.length < count; tries++) {
    const at = rng.int(0, field.size * field.size - 1);
    if (at === field.start || field.stars.includes(at) || best.guards.some((guard) => guard.at === at)) continue;
    const next = { ...best, guards: [...best.guards, { at, kind: rng.pick(GUARDS) }] };
    if (!guardedIn(next, -1)[field.start] && wayFrom(next, beginningOf(next))) best = next;
  }
  return best;
}

/** The board of a round. The same round always gives the same one, and every star on it can be collected. */
export function makeField(round: MeetRound): { field: Field; best: number } {
  const rng = createRng(round.seed);
  const { size, piece } = round;
  if (piece === 'pawn') {
    const field = withGuards(rng, pawnField(rng, round), round.guards);
    return { field, best: wayFrom(field, beginningOf(field))!.length };
  }
  const all = Array.from({ length: size * size }, (_, at) => at);
  // A king walks slowly, so it gets less to do.
  const stars = piece === 'king' ? Math.min(round.stars, 4) : round.stars;
  /** Neither one star with every move, nor a long march. */
  const wanted = Math.round(stars * (piece === 'king' ? 2 : 1.6));
  let found: { field: Field; best: number } | null = null;
  for (let tries = 0; tries < TRIES || !found; tries++) {
    // After many tries without luck there is less in the way.
    const ease = Math.floor(tries / TRIES);
    const places = rng.shuffle(all);
    const bare: Field = {
      size, piece, start: places.pop()!, stars: [],
      guards: Array.from({ length: Math.max(0, round.guards - ease) }, () => ({ at: places.pop()!, kind: rng.pick(GUARDS) })),
      rocks: Array.from({ length: Math.max(0, round.rocks - 2 * ease) }, () => places.pop()!),
    };
    const field = { ...bare, stars: scatter(rng, bare, stars) };
    if (field.stars.length < stars) continue;
    const best = wayFrom(field, beginningOf(field))?.length;
    if (best === undefined) continue;
    if (!found || Math.abs(best - wanted) < Math.abs(found.best - wanted)) found = { field, best };
    if (found.best === wanted) break;
  }
  return found;
}

/** Stars where the piece can come, and not all of them side by side. Fewer than asked for when there is not enough room. */
function scatter(rng: Rng, bare: Field, count: number): number[] {
  const guarded = guardedIn(bare, (1 << bare.guards.length) - 1);
  if (guarded[bare.start]) return [];
  const seen = new Set([bare.start]);
  for (const at of seen) for (const to of movesFrom(bare, { at, left: (1 << bare.guards.length) - 1 }, guarded)) seen.add(to);
  seen.delete(bare.start);
  for (const { at } of bare.guards) seen.delete(at);
  return rng.sample([...seen], count);
}
