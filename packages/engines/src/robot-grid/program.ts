// What a child does to a program: beads on a string, some of them inside a ring. Pure functions.
import { flatten, type Block, type Command } from './world.ts';

interface CommandBead {
  id: string;
  type: Command;
}
/** Repeats the beads inside of it. A ring holds no other rings: one level is plenty to discover loops. */
export interface Ring {
  id: string;
  type: 'repeat';
  times: number;
  body: CommandBead[];
}
export type Bead = CommandBead | Ring;
/** What lies on the shelf. */
export type NewBead = Command | 'repeat';

/** Before the bead with this number, on the string or inside a ring. */
export interface Place {
  ring: string | null;
  index: number;
}

export const TIMES = { min: 2, max: 9 } as const;

export interface Work {
  program: readonly Bead[];
  /** The ring that gets the next bead. Null: the end of the string. */
  into: string | null;
  past: readonly Pick<Work, 'program' | 'into'>[];
}
export type Edit =
  | { type: 'add'; bead: Bead; place: Place }
  | { type: 'move'; id: string; place: Place }
  /** Another bead takes the place of this one. */
  | { type: 'replace'; id: string; bead: CommandBead }
  | { type: 'remove'; id: string }
  | { type: 'times'; id: string; times: number }
  | { type: 'into'; ring: string | null }
  | { type: 'undo' }
  | { type: 'clear' }
  | { type: 'set'; program: readonly Bead[] };

const HISTORY = 100;

export const isRing = (bead: Bead | undefined): bead is Ring => bead?.type === 'repeat';
export const newRing = (id: string): Ring => ({ id, type: 'repeat', times: TIMES.min, body: [] });

/** How many places the program takes in the tray. A ring needs one for itself. */
export const count = (program: readonly Bead[]): number => program.reduce((sum, bead) => sum + 1 + (isRing(bead) ? bead.body.length : 0), 0);

export const find = (program: readonly Bead[], id: string): Bead | undefined => program.flatMap((bead) => (isRing(bead) ? [bead, ...bead.body] : bead)).find((bead) => bead.id === id);

export function placeOf(program: readonly Bead[], id: string): Place | null {
  const index = program.findIndex((bead) => bead.id === id);
  if (index >= 0) return { ring: null, index };
  for (const bead of program) {
    const inside = isRing(bead) ? bead.body.findIndex((inner) => inner.id === id) : -1;
    if (inside >= 0) return { ring: bead.id, index: inside };
  }
  return null;
}

/** The bead that `flatten` calls by this path. */
export function beadAt(program: readonly Bead[], [outer, inner]: number[]): Bead | undefined {
  const bead = program[outer];
  return inner === undefined || !isRing(bead) ? bead : bead.body[inner];
}

export const toBlocks = (program: readonly Bead[]): Block[] =>
  program.map((bead) => (isRing(bead) ? { type: 'repeat', times: bead.times, body: bead.body.map(({ type }) => ({ type })) } : { type: bead.type }));

/** Beads for a program of the logic. A repeat inside a repeat is written out. */
export const fromBlocks = (blocks: Block[], nextId: () => string): Bead[] =>
  blocks.map((block) =>
    block.type === 'repeat'
      ? { id: nextId(), type: 'repeat', times: block.times, body: flatten(block.body).map(({ command }) => ({ id: nextId(), type: command })) }
      : { id: nextId(), type: block.type },
  );

const splice = <T>(list: readonly T[], index: number, ...items: T[]) => [...list.slice(0, index), ...items, ...list.slice(index)];

function insert(program: readonly Bead[], { ring, index }: Place, bead: Bead): readonly Bead[] {
  if (ring === null) return splice(program, index, bead);
  if (isRing(bead)) return program;
  return program.map((each) => (isRing(each) && each.id === ring ? { ...each, body: splice(each.body, index, bead) } : each));
}

const without = (program: readonly Bead[], id: string): Bead[] =>
  program.flatMap((bead) => (bead.id === id ? [] : isRing(bead) ? { ...bead, body: bead.body.filter((inner) => inner.id !== id) } : bead));

/** Where the next bead goes: to the end of the ring that is being filled, or to the end of the string. */
export function nextPlace({ program, into }: Pick<Work, 'program' | 'into'>): Place {
  const ring = program.find(({ id }) => id === into);
  return isRing(ring) ? { ring: ring.id, index: ring.body.length } : { ring: null, index: program.length };
}

/** All places for one more bead, from first to last. */
export const places = (program: readonly Bead[]): Place[] => [
  ...program.flatMap((bead, index): Place[] => [{ ring: null, index }, ...(isRing(bead) ? Array.from({ length: bead.body.length + 1 }, (_, i) => ({ ring: bead.id, index: i })) : [])]),
  { ring: null, index: program.length },
];

export function edit(work: Work, action: Edit, room: number): Work {
  const { program, into, past } = work;
  const change = (next: readonly Bead[], ring = into): Work =>
    next === program ? work : { program: next, into: next.some(({ id }) => id === ring) ? ring : null, past: [...past.slice(-HISTORY), { program, into }] };

  switch (action.type) {
    case 'add': {
      const { bead, place } = action;
      if (count(program) >= room) return work;
      // Whoever takes a ring wants to fill it.
      return change(insert(program, place, bead), isRing(bead) ? bead.id : place.ring);
    }
    case 'move': {
      const [bead, from] = [find(program, action.id), placeOf(program, action.id)];
      if (!bead || !from || action.place.ring === bead.id || (action.place.ring !== null && isRing(bead))) return work;
      const { ring, index } = action.place;
      const target = from.ring === ring && from.index < index ? index - 1 : index;
      if (from.ring === ring && from.index === target) return work;
      return change(insert(without(program, bead.id), { ring, index: target }, bead));
    }
    case 'replace': {
      const place = placeOf(program, action.id);
      if (!place || find(program, action.id)?.type === action.bead.type) return work;
      return change(insert(without(program, action.id), place, action.bead));
    }
    case 'remove':
      return find(program, action.id) ? change(without(program, action.id)) : work;
    case 'times': {
      const times = Math.min(TIMES.max, Math.max(TIMES.min, action.times));
      const ring = find(program, action.id);
      if (!isRing(ring) || ring.times === times) return work;
      return change(program.map((bead) => (bead === ring ? { ...ring, times } : bead)));
    }
    case 'into':
      return { ...work, into: action.ring };
    case 'undo': {
      const last = past.at(-1);
      return last ? { ...last, past: past.slice(0, -1) } : work;
    }
    case 'clear':
      return program.length > 0 ? change([], null) : work;
    case 'set':
      return { program: action.program, into: null, past: [] };
  }
}
