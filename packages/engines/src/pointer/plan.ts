// What happens in each round. Every way to play has a kind of round of its own.
import type { Difficulty, PlanContext, Resource } from '@zero1/core';
import { available, targetsFor } from '../kit/pictures.ts';
import type { Mode, PointerConfig } from './logic.ts';

export type Side = 'left' | 'right';
export type Gait = 'fly' | 'swim' | 'hop' | 'walk' | 'crawl' | 'float';
export type CoverMode = 'wipe' | 'tap' | 'double';

export interface TouchRound {
  mode: 'touch';
  friends: { id: string; gait: Gait }[];
  /** So many are on the stage together. */
  atOnce: number;
  seed: number;
}
export interface CoverRound {
  mode: CoverMode;
  id: string;
  patches: number;
  /** This share of the patches lies double and wants to be wiped twice. */
  thick: number;
  seed: number;
}
export interface SidesRound {
  mode: 'sides';
  /** What the signs of the two baskets show. */
  signs: Record<Side, string[]>;
  things: { id: string; side: Side }[];
  /** Before this thing the two signs change places. Null: they stay. */
  swapAt: number | null;
}
export interface ZoomRound {
  mode: 'zoom';
  ids: string[];
  /** Small things that nobody has asked for. */
  others: string[];
  scene: number;
  seed: number;
}
export interface HandsRound {
  mode: 'both-hands';
  throws: number;
  /** Milliseconds that may lie between the two hands. */
  within: number;
  ball: number;
}
export type PointerRound = TouchRound | CoverRound | SidesRound | ZoomRound | HandsRound;

/** The games without a teacher's own numbers. `grows` is what every further round adds. */
export const OWN: Record<Mode, Record<Difficulty, { count: number; rounds: number; grows: number }>> = {
  touch: { 1: { count: 3, rounds: 3, grows: 1 }, 2: { count: 5, rounds: 3, grows: 1 }, 3: { count: 7, rounds: 3, grows: 1 } },
  wipe: { 1: { count: 12, rounds: 3, grows: 4 }, 2: { count: 24, rounds: 4, grows: 4 }, 3: { count: 40, rounds: 4, grows: 5 } },
  tap: { 1: { count: 6, rounds: 3, grows: 2 }, 2: { count: 12, rounds: 4, grows: 1 }, 3: { count: 20, rounds: 4, grows: 2 } },
  double: { 1: { count: 4, rounds: 3, grows: 1 }, 2: { count: 8, rounds: 3, grows: 2 }, 3: { count: 15, rounds: 3, grows: 3 } },
  sides: { 1: { count: 6, rounds: 2, grows: 1 }, 2: { count: 8, rounds: 3, grows: 1 }, 3: { count: 10, rounds: 3, grows: 1 } },
  zoom: { 1: { count: 2, rounds: 2, grows: 1 }, 2: { count: 3, rounds: 3, grows: 0 }, 3: { count: 4, rounds: 3, grows: 1 } },
  'both-hands': { 1: { count: 3, rounds: 3, grows: 0 }, 2: { count: 4, rounds: 3, grows: 1 }, 3: { count: 5, rounds: 3, grows: 1 } },
};
export const MOST = { count: 12, patches: 56 };
export const isCover = (mode: Mode): mode is CoverMode => mode === 'wipe' || mode === 'tap' || mode === 'double';

const GAITS: readonly string[] = ['fly', 'swim', 'hop', 'walk', 'crawl'] satisfies Gait[];
/** Nothing alive hangs in the air for no reason: what nobody has told about its way of moving goes on its feet, or has wings. */
export function gaitOf({ kind, subcategory, attributes }: Resource): Gait {
  if (GAITS.includes(attributes.movement)) return attributes.movement as Gait;
  if (kind !== 'animal' && kind !== 'character') return 'float';
  return subcategory === 'insects' ? 'fly' : 'walk';
}

export function planRounds(config: PointerConfig, ctx: PlanContext): PointerRound[] {
  const { rng, rules, difficulty } = ctx;
  const { mode } = config;
  const pictures = mode === 'both-hands' ? [] : available(config.items, ctx);
  if (mode !== 'both-hands' && pictures.length < LEAST[mode]) return [];
  const own = OWN[mode][difficulty];
  const { count, patches, rounds, within } = config.levels[difficulty];
  const chosen = isCover(mode) ? patches : count;
  const total = rules.rounds ?? rounds ?? own.rounds;
  const many = (index: number) => chosen ?? Math.min(own.count + own.grows * index, isCover(mode) ? MOST.patches : MOST.count);
  const each = <Round>(make: (index: number) => Round) => Array.from({ length: total }, (_, index) => make(index));
  const seed = () => rng.int(1, 1e9);

  switch (mode) {
    case 'touch': {
      const counts = each(many);
      const queue = targetsFor(rng, pictures, counts.reduce((a, b) => a + b, 0), rules.shuffle);
      return counts.map((n, index) => ({
        mode,
        friends: queue.splice(0, n).map((picture) => ({ id: picture.id, gait: gaitOf(picture) })),
        atOnce: Math.min(n, difficulty + 1 + Math.min(index, 1)),
        seed: seed(),
      }));
    }
    case 'wipe':
    case 'tap':
    case 'double':
      return targetsFor(rng, pictures, total, rules.shuffle).map(({ id }, index) => ({
        mode, id, patches: many(index), seed: seed(),
        // There is only one door in each frame.
        thick: mode === 'wipe' && config.blanket !== 'doors' ? [0, 0.25, 0.4][difficulty - 1] : 0,
      }));
    case 'sides':
      return each((index) => sidesRound(pictures, many(index), ctx));
    case 'zoom': {
      const first = rng.int(0, 2);
      const queue = targetsFor(rng, pictures, total * MOST.count, rules.shuffle);
      return each((index) => {
        // Nothing is looked for twice in the same scene.
        const ids: string[] = [];
        while (ids.length < Math.min(many(index), pictures.length)) {
          const at = queue.findIndex(({ id }) => !ids.includes(id));
          ids.push(queue.splice(at, 1)[0].id);
        }
        const others = rng.sample(pictures.filter(({ id }) => !ids.includes(id)), [0, 1, 3][difficulty - 1]).map(({ id }) => id);
        return { mode, ids, others, scene: (first + index) % 3, seed: seed() };
      });
    }
    case 'both-hands': {
      const ball = rng.int(0, 2);
      return each((index) => ({ mode, throws: many(index), within, ball: (ball + index) % 3 }));
    }
  }
}

/** Fewer pictures than this are no game. */
export const LEAST: Record<Exclude<Mode, 'both-hands'>, number> = { touch: 1, wipe: 1, tap: 1, double: 1, sides: 2, zoom: 1 };

/** Things that belong together, such as fruits or farm animals. */
export function families(pictures: readonly Resource[]): Resource[][] {
  const byKind = new Map<string, Resource[]>();
  for (const picture of pictures) {
    const kind = picture.subcategory ?? picture.category;
    byKind.set(kind, [...(byKind.get(kind) ?? []), picture]);
  }
  return [...byKind.values()].filter((family) => family.length > 1);
}

/** The first level has one kind of thing for each basket. Later there are families, and in the end the baskets change places. */
function sidesRound(pictures: Resource[], count: number, { rng, difficulty }: PlanContext): SidesRound {
  const related = families(pictures);
  let groups: Resource[][];
  if (difficulty === 1) groups = rng.sample(pictures, 2).map((picture) => [picture]);
  else if (related.length > 1) groups = rng.sample(related, 2).map((family) => rng.shuffle(family));
  else {
    const mixed = rng.sample(pictures, 4);
    const half = Math.ceil(mixed.length / 2);
    groups = [mixed.slice(0, half), mixed.slice(half)];
  }
  const lines = groups.map((group) => targetsFor(rng, group, count));
  const things = sidesFor(count, rng).map((side) => ({ id: lines[side === 'left' ? 0 : 1].shift()!.id, side }));
  const swapAt = difficulty === 3 && count > 2 ? Math.ceil(count / 2) : null;
  if (swapAt !== null) for (const thing of things.slice(swapAt)) thing.side = thing.side === 'left' ? 'right' : 'left';
  const signs = (group: Resource[]) => group.slice(0, 3).map(({ id }) => id);
  return { mode: 'sides', signs: { left: signs(groups[0]), right: signs(groups[1]) }, things, swapAt };
}

/** As many on the left as on the right, and never the same side more than three times in a row. */
function sidesFor(count: number, rng: PlanContext['rng']): Side[] {
  // An odd one goes to either side.
  const first = rng.int(0, 1);
  const sides = Array.from({ length: count }, (_, i): Side => (i % 2 === first ? 'left' : 'right'));
  for (let tries = 0; tries < 40; tries++) {
    const mixed = rng.shuffle(sides);
    if (!mixed.some((side, i) => i > 2 && mixed.slice(i - 3, i).every((other) => other === side))) return mixed;
  }
  return sides;
}
