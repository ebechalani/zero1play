// Rounds with pictures: some that share a fact, and one that does not. The pictures are chosen so that
// nobody can find another one that stands out by something else.
import { forLevel, type PlanContext, type Resource, type Rng } from '@zero1/core';
import { available, isPicture, targetsFor } from '../kit/pictures.ts';
import { FACTS, factsOf, isClear, isOther, type Known } from './facts.ts';
import type { OddConfig } from './logic.ts';
import { loner } from './loner.ts';

export interface Reason {
  /** `category`, or an attribute of the catalogue. */
  fact: string;
  value: string;
}

export interface PictureRound {
  by: 'kind' | 'sound';
  ids: string[];
  oddId: string;
  /** What the others have in common. `null` when only the teacher knows. */
  reason: Reason | null;
}

interface Thing {
  id: string;
  known: Known;
}
interface Group {
  members: Thing[];
  strangers: Thing[];
  reason: Reason | null;
}

/** So many different choices are looked at before the best one is taken. */
const TRIES = 40;
/** From here on another picture could just as well be the right answer. */
const UNFAIR = 10;

export const hasSound = (resource: Resource) => resource.sounds.length > 0;

const toThings = (ids: readonly string[], config: OddConfig, ctx: Pick<PlanContext, 'resource'>): Thing[] =>
  available(ids, ctx)
    .filter((resource) => isPicture(resource) && (config.by !== 'sound' || hasSound(resource)))
    .map((resource) => ({ id: resource.id, known: factsOf(resource) }));

function groupsBy(fact: string, things: readonly Thing[], fits: (value: string, other: string | undefined) => boolean, isGroup: (value: string) => boolean): Group[] {
  const values = new Set(things.flatMap(({ known }) => known[fact] ?? []));
  return [...values].filter(isGroup).map((value) => ({
    members: things.filter(({ known }) => known[fact] === value),
    strangers: things.filter(({ known }) => fits(value, known[fact])),
    reason: { fact, value },
  }));
}

/** What all of the teacher's pictures share and no stranger has. */
function reasonFor(items: readonly Thing[], others: readonly Thing[]): Reason | null {
  for (const fact of FACTS) {
    const value = items[0]?.known[fact];
    if (value === undefined || !isClear(fact, value)) continue;
    if (items.every(({ known }) => known[fact] === value) && others.every(({ known }) => isOther(fact, value, known[fact]))) return { fact, value };
  }
  return null;
}

/** How many other pictures stand out by something else, in tenths: a fact that nobody knows may be one, too. */
export function doubtsAbout(things: readonly Known[], odd: number, why: string | undefined): number {
  let doubts = 0;
  for (const fact of new Set(things.flatMap((known) => Object.keys(known)))) {
    if (fact === why) continue;
    const values = things.map((known) => known[fact]);
    const missing = values.flatMap((value, i) => (value === undefined ? i : []));
    if (missing.length === 0) {
      const other = loner(values as string[]);
      if (other !== null && other !== odd) doubts += UNFAIR;
    } else if (missing.length === 1 && missing[0] !== odd && new Set(values).size === 2) doubts += 1;
  }
  return doubts;
}

interface Choice {
  members: Thing[];
  odd: Thing;
  doubts: number;
}

/** The best of many choices: fair, with pictures that were not seen for a while, and as near or far as the level wants it. */
function choose({ members, strangers, reason }: Group, count: number, isNear: boolean, rng: Rng, seen: ReadonlyMap<string, number>): Choice {
  let best: Choice | null = null;
  let lowest = Infinity;
  for (let i = 0; i < TRIES; i++) {
    const some = rng.sample(members, count);
    const odd = rng.pick(strangers);
    const all = [...some, odd];
    const doubts = doubtsAbout(all.map(({ known }) => known), count, reason?.fact);
    const usual = all.reduce((sum, { id }) => sum + (seen.get(id) ?? 0), 0);
    const shared = Object.entries(odd.known).reduce((sum, [fact, value]) => sum + (value === undefined ? 0 : some.filter(({ known }) => known[fact] === value).length), 0) / count;
    const cost = doubts * 100 + usual * 2 + (isNear ? -shared : shared) + rng.next();
    if (cost < lowest) {
      lowest = cost;
      best = { members: some, odd, doubts };
    }
  }
  return best!;
}

const canBeFair = (group: Group, { rng, difficulty }: PlanContext, { levels }: OddConfig) =>
  choose(group, Math.min(forLevel(levels, difficulty).things - 1, group.members.length), false, rng, new Map()).doubts < UNFAIR;

/** Every group that can be made here. The facts of the level come first; when they give nothing, whatever the pictures share. */
function groupsFor(config: OddConfig, ctx: PlanContext): { groups: Group[]; isAsWished: boolean } {
  const items = toThings(config.items, config, ctx);
  const others = toThings(config.others.filter((id) => !config.items.includes(id)), config, ctx).filter(({ id }) => items.every((item) => item.id !== id));
  if (others.length > 0) return { groups: items.length < 2 ? [] : [{ members: items, strangers: others, reason: reasonFor(items, others) }], isAsWished: true };

  const { facts } = forLevel(config.levels, ctx.difficulty);
  const wished = config.by === 'sound' ? ['category'] : facts.length > 0 ? facts : FACTS;
  const isGame = (least: number) => (group: Group) => group.members.length >= least && group.strangers.length > 0;
  const clear = (names: readonly string[]) => names.flatMap((fact) => groupsBy(fact, items, (value, other) => isOther(fact, value, other), (value) => isClear(fact, value)));
  const isFair = (group: Group) => canBeFair(group, ctx, config);

  const asWished = clear(wished).filter(isGame(3)).filter(isFair);
  if (asWished.length > 0) return { groups: asWished, isAsWished: true };
  const clearOnes = clear(FACTS).filter(isGame(3)).filter(isFair);
  if (clearOnes.length > 0) return { groups: clearOnes, isAsWished: false };
  const names = new Set(items.flatMap(({ known }) => Object.keys(known)));
  const any = [...names].flatMap((fact) => groupsBy(fact, items, (value, other) => other !== undefined && other !== value, () => true)).filter(isGame(2));
  const fairOnes = any.filter(isFair);
  return { groups: fairOnes.length > 0 ? fairOnes : any, isAsWished: false };
}

/** What to tell the teacher about these pictures: no game at all, a game by other facts, or one with two right answers. */
export function troubleWith(config: OddConfig, ctx: PlanContext): 'none' | 'too-few' | 'other-facts' | 'unfair' {
  const { groups, isAsWished } = groupsFor(config, ctx);
  if (groups.length === 0) return 'too-few';
  if (!groups.some((group) => canBeFair(group, ctx, config))) return 'unfair';
  return isAsWished ? 'none' : 'other-facts';
}

export function planPictures(config: OddConfig, ctx: PlanContext): PictureRound[] {
  const { rng, rules, difficulty } = ctx;
  const level = forLevel(config.levels, difficulty);
  const rounds = rules.rounds ?? level.rounds;
  const { groups } = groupsFor(config, ctx);
  // One fact after the other, so that the question changes from round to round.
  const facts = [...new Set(groups.map(({ reason }) => reason?.fact))];
  const queues = new Map(facts.map((fact) => [fact, targetsFor(rng, groups.filter(({ reason }) => reason?.fact === fact), rounds, rules.shuffle)]));
  const seen = new Map<string, number>();
  return targetsFor(rng, facts, rounds, rules.shuffle).map((fact): PictureRound => {
    const group = queues.get(fact)!.shift()!;
    const { members, odd } = choose(group, Math.min(level.things - 1, group.members.length), level.near === 'near', rng, seen);
    const all = [...members, odd];
    for (const { id } of all) seen.set(id, (seen.get(id) ?? 0) + 1);
    return { by: config.by === 'sound' ? 'sound' : 'kind', ids: rng.shuffle(all).map(({ id }) => id), oddId: odd.id, reason: group.reason };
  });
}
