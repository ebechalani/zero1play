import type { Activity, Attempt, Difficulty, Profile } from '../schema/index.ts';
import { inOrder, judgePlays, type JudgedPlay } from './plays.ts';

/** Why a level was chosen, so the interface can explain it to a grown-up. */
export type LevelReason = 'grown-up' | 'fixed' | 'start' | 'too-easy' | 'too-hard' | 'steady';

export interface LevelChoice {
  difficulty: Difficulty;
  reason: LevelReason;
}

export interface LevelInput {
  activity: Pick<Activity, 'id' | 'engine' | 'skills' | 'difficulty' | 'adaptive' | 'ageRange'>;
  /** May contain plays of other children and activities; they are told apart here. */
  attempts: readonly Attempt[];
  profile: Pick<Profile, 'id' | 'level' | 'age' | 'freeLevels'>;
  /** Nothing can be right or wrong there, so nothing can be too easy. */
  isFree?: boolean;
}

export function stepLevel(level: Difficulty, by: 1 | -1): Difficulty {
  return Math.min(3, Math.max(1, level + by)) as Difficulty;
}

/** May this child play at another level in this activity? In free play nothing adapts, so its switch means nothing. */
export function canChangeLevel(activity: Pick<Activity, 'adaptive'>, profile: Pick<Profile, 'level'>, isFree = false): boolean {
  return (activity.adaptive || isFree) && profile.level === 'auto';
}

/**
 * The level for the next play. Moves one step at a time, and only when the last
 * plays agree with each other, so one lucky or unlucky play changes nothing.
 */
export function chooseLevel({ activity, attempts, profile, isFree = false }: LevelInput): LevelChoice {
  if (profile.level !== 'auto') return { difficulty: profile.level, reason: 'grown-up' };

  const own = attempts.filter((play) => play.profileId === profile.id);
  if (isFree) {
    // Only the children themselves know how they like to paint or to write.
    const last = profile.freeLevels?.[activity.id] ?? inOrder(own.filter((play) => play.activityId === activity.id)).at(-1)?.difficulty;
    return last ? { difficulty: last, reason: 'steady' } : { difficulty: activity.difficulty, reason: 'start' };
  }
  if (!activity.adaptive) return { difficulty: activity.difficulty, reason: 'fixed' };

  const judged = judgePlays(inOrder(own.filter((play) => play.activityId === activity.id)));
  const latest = judged.at(-1);
  if (!latest) return { difficulty: startLevel(activity, profile, own), reason: 'start' };

  const level = latest.play.difficulty;
  const sinceChange = judged.slice(judged.findLastIndex(({ play }) => play.difficulty !== level) + 1);
  if (level > 1 && isTooHard(sinceChange)) return { difficulty: stepLevel(level, -1), reason: 'too-hard' };

  // A level that was too much before asks for more proof the second time.
  const failedAbove = judged.some(({ play, verdict }) => play.difficulty > level && verdict === 'hard');
  if (level < 3 && isTooEasy(sinceChange, failedAbove ? 3 : 2)) return { difficulty: stepLevel(level, 1), reason: 'too-easy' };
  return { difficulty: level, reason: 'steady' };
}

/** The latest play was a struggle, and so was another one shortly before it. */
function isTooHard(plays: readonly JudgedPlay[]): boolean {
  return plays.at(-1)?.verdict === 'hard' && plays.slice(-3).filter(({ verdict }) => verdict === 'hard').length >= 2;
}

function isTooEasy(plays: readonly JudgedPlay[], needed: number): boolean {
  return plays.length >= needed && plays.slice(-needed).every(({ verdict }) => verdict === 'easy');
}

/**
 * A first meeting starts at the activity's own level. Similar games move that by
 * at most one step, and never above a level the child has already shown.
 */
function startLevel(activity: LevelInput['activity'], profile: LevelInput['profile'], own: readonly Attempt[]): Difficulty {
  const level = activity.difficulty;
  const similar = inOrder(
    own.filter((play) => play.engineId === activity.engine.id && play.skills.some((skill) => activity.skills.includes(skill))),
  )
    // One by one, because the time that different activities take cannot be compared.
    .flatMap((play) => judgePlays([play]))
    .slice(-2);
  if (similar.length === 2) {
    if (similar.every(({ play, verdict }) => verdict === 'easy' && play.difficulty > level)) return stepLevel(level, 1);
    if (similar.every(({ play, verdict }) => verdict === 'hard' && play.difficulty <= level)) return stepLevel(level, -1);
  }
  if (profile.age !== null && profile.age < activity.ageRange[0]) return stepLevel(level, -1);
  if (profile.age !== null && profile.age > activity.ageRange[1]) return stepLevel(level, 1);
  return level;
}
