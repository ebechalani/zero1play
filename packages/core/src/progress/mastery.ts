import type { Attempt, Catalog, Difficulty } from '../schema/index.ts';
import { groupBy, independentAccuracy, inOrder, timeOf } from './plays.ts';

export type MasteryState = 'new' | 'learning' | 'practising' | 'mastered';

export interface SkillMastery {
  skillId: string;
  state: MasteryState;
  /** 0 to 1. Grows with good results and with how much there is to go by. */
  value: number;
  lastPlayedAt: string | null;
  /** Plays that trained this skill. */
  attempts: number;
}

/** Adds the number of separate occasions on which the skill went well, which drives spaced repetition. */
export interface SkillRecord extends SkillMastery {
  occasions: number;
}

/** Each play counts a fifth less than the one after it. */
const RECENCY = 0.8;
const LEVEL_WEIGHT: Record<Difficulty, number> = { 1: 1, 2: 1.4, 3: 1.8 };
/** Weight needed before results are fully trusted: about four good plays at level one, two at level three. */
const ENOUGH = 3;
const PRACTISING = 0.5;
const MASTERED = 0.8;
/** Plays closer together than this belong to the same sitting. A gap needs no calendar, so no time zone either. */
const SITTING_MS = 6 * 60 * 60 * 1000;

function countOccasions(successes: readonly Attempt[]): number {
  let count = 0;
  let start = -Infinity;
  for (const play of successes) {
    const time = timeOf(play.finishedAt);
    if (time - start < SITTING_MS) continue;
    count += 1;
    start = time;
  }
  return count;
}

function readSkill(skillId: string, plays: readonly Attempt[]): SkillRecord {
  let weight = 0;
  let sum = 0;
  plays.toReversed().forEach((play, age) => {
    // An unfinished play is real evidence, but half as much of it.
    const counts = RECENCY ** age * LEVEL_WEIGHT[play.difficulty] * (play.completed ? 1 : 0.5);
    weight += counts;
    sum += counts * independentAccuracy(play);
  });
  const value = Math.round((sum / weight) * Math.min(1, weight / ENOUGH) * 1000) / 1000;
  const occasions = countOccasions(plays.filter((play) => play.completed && independentAccuracy(play) >= 0.7));
  const state = value >= MASTERED && occasions >= 2 ? 'mastered' : value >= PRACTISING ? 'practising' : 'learning';
  return { skillId, state, value, lastPlayedAt: plays.at(-1)!.finishedAt, attempts: plays.length, occasions };
}

/** Every skill that one child has played, by skill id. Expects plays in order, oldest first. */
export function skillRecords(plays: readonly Attempt[]): Map<string, SkillRecord> {
  const trained = plays.flatMap((play) => [...new Set(play.skills)].map((skillId) => ({ skillId, play })));
  const groups = groupBy(trained, ({ skillId }) => skillId);
  return new Map([...groups].map(([skillId, group]) => [skillId, readSkill(skillId, group.map(({ play }) => play))]));
}

/**
 * How well one child knows each skill of the catalogue, in the order of the
 * catalogue. Skills that were removed from it have no name to show and are left out.
 */
export function skillMastery(attempts: readonly Attempt[], catalog: Pick<Catalog, 'skills'>): SkillMastery[] {
  const records = skillRecords(inOrder(attempts));
  return catalog.skills.map(({ id }) => {
    const record = records.get(id);
    if (!record) return { skillId: id, state: 'new', value: 0, lastPlayedAt: null, attempts: 0 };
    const { occasions: _, ...mastery } = record;
    return mastery;
  });
}
