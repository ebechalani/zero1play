import type { Activity, Attempt, Catalog, WorldId } from '../schema/index.ts';
import { skillMastery, type SkillMastery } from './mastery.ts';
import { bestStars, DAY_MS, groupBy, inOrder, starCount, timeOf } from './plays.ts';

export interface WorldSummary {
  /** Null for activities that belong to no world of the map. */
  worldId: string | null;
  /** Published activities, and how many of them were finished at least once. */
  activities: number;
  completed: number;
  /** Best results, out of `maxStars`. */
  stars: number;
  maxStars: number;
  timeMs: number;
  lastPlayedAt: string | null;
}

export interface MissedResource {
  resourceId: string;
  /** Plays in which it was missed. */
  times: number;
  lastMissedAt: string;
}

export interface DayOverview {
  /** Calendar day on this device, `2026-12-26`. */
  date: string;
  plays: number;
  completed: number;
  timeMs: number;
}

export interface ProgressSummary {
  /** Enabled worlds in the order of the map, then activities outside of them when there are any. */
  worlds: WorldSummary[];
  /** Includes activities and worlds that no longer exist: what a child did still counts. */
  totals: {
    plays: number;
    /** Different activities finished at least once. */
    completed: number;
    stars: number;
    timeMs: number;
    /** Share of all questions that were right the first time. Null before the first question. */
    accuracy: number | null;
  };
  /** Best first. */
  strongest: SkillMastery[];
  /** Played, but not yet secure. The one that needs most help first. */
  developing: SkillMastery[];
  /** Pictures worth revising, the most often missed first. */
  missed: MissedResource[];
  /** Seven days, oldest first, ending today. */
  week: DayOverview[];
}

export interface SummaryInput {
  /** Plays of one child. */
  attempts: readonly Attempt[];
  activities: readonly Activity[];
  catalog: Pick<Catalog, 'worlds' | 'skills'>;
  /** Last day of the week overview. Without it, the week of the latest play is shown. */
  now?: string;
}

const TOP_SKILLS = 5;
const TOP_MISSED = 12;
/** Where children find what a grown-up made on this device. */
const CLASSROOM: WorldId = 'my-classroom';

export function summarise({ attempts, activities, catalog, now }: SummaryInput): ProgressSummary {
  const plays = inOrder(attempts);
  const finished = plays.filter((play) => play.completed);
  const questions = total(plays, (play) => play.questions);
  const played = skillMastery(plays, catalog).filter((skill) => skill.state !== 'new');
  const secure = (skill: SkillMastery) => skill.state === 'mastered' || skill.state === 'practising';
  return {
    worlds: worldSummaries(plays, activities, catalog),
    totals: {
      plays: plays.length,
      completed: new Set(finished.map((play) => play.activityId)).size,
      stars: starCount(finished),
      timeMs: total(plays, (play) => play.durationMs),
      accuracy: questions > 0 ? total(plays, (play) => play.firstTry) / questions : null,
    },
    strongest: played.filter(secure).sort((a, b) => b.value - a.value).slice(0, TOP_SKILLS),
    developing: played.filter((skill) => !secure(skill)).sort((a, b) => a.value - b.value).slice(0, TOP_SKILLS),
    missed: oftenMissed(plays).slice(0, TOP_MISSED),
    week: weekOverview(plays, now ?? plays.at(-1)?.finishedAt),
  };
}

function total(plays: readonly Attempt[], value: (play: Attempt) => number): number {
  return plays.reduce((sum, play) => sum + value(play), 0);
}

function worldSummaries(plays: readonly Attempt[], activities: readonly Activity[], catalog: SummaryInput['catalog']): WorldSummary[] {
  const stars = bestStars(plays);
  const summaryOf = (worldId: string | null, own: readonly Activity[]): WorldSummary => {
    const ids = new Set(own.map((activity) => activity.id));
    const ownPlays = plays.filter((play) => ids.has(play.activityId));
    return {
      worldId,
      activities: own.length,
      completed: new Set(ownPlays.filter((play) => play.completed).map((play) => play.activityId)).size,
      stars: own.reduce((sum, activity) => sum + (stars.get(activity.id) ?? 0), 0),
      maxStars: own.reduce((sum, activity) => sum + (activity.rules.scoring === 'none' ? 1 : 3), 0),
      timeMs: total(ownPlays, (play) => play.durationMs),
      lastPlayedAt: ownPlays.at(-1)?.finishedAt ?? null,
    };
  };

  const worlds = catalog.worlds.filter((world) => world.enabled).sort((a, b) => a.order - b.order);
  const known = new Set(worlds.map((world) => world.id));
  const byWorld = groupBy(
    activities.filter((activity) => activity.status === 'published'),
    ({ worldId }) => (known.has(worldId ?? CLASSROOM) ? (worldId ?? CLASSROOM) : null),
  );
  const elsewhere = byWorld.get(null);
  const onTheMap = worlds.map(({ id }) => summaryOf(id, byWorld.get(id) ?? []));
  return elsewhere ? [...onTheMap, summaryOf(null, elsewhere)] : onTheMap;
}

/** A later play of the same activity without the mistake takes one miss away, so what was learned leaves the list. */
function oftenMissed(plays: readonly Attempt[]): MissedResource[] {
  const open = new Map<string, MissedResource & { left: number }>();
  for (const group of groupBy(plays, (play) => play.activityId).values()) {
    const left = new Map<string, number>();
    for (const play of group) {
      for (const [id, misses] of left) if (play.completed && !play.missed.includes(id)) left.set(id, Math.max(0, misses - 1));
      for (const id of new Set(play.missed)) left.set(id, (left.get(id) ?? 0) + 1);
    }
    for (const [id, misses] of left) {
      const missedIn = group.filter((play) => play.missed.includes(id));
      const before = open.get(id);
      const lastMissedAt = missedIn.at(-1)!.finishedAt;
      open.set(id, {
        resourceId: id,
        times: missedIn.length + (before?.times ?? 0),
        lastMissedAt: before && timeOf(before.lastMissedAt) > timeOf(lastMissedAt) ? before.lastMissedAt : lastMissedAt,
        left: misses + (before?.left ?? 0),
      });
    }
  }
  return [...open.values()]
    .filter(({ left }) => left > 0)
    .sort((a, b) => b.left - a.left || timeOf(b.lastMissedAt) - timeOf(a.lastMissedAt))
    .map(({ resourceId, times, lastMissedAt }) => ({ resourceId, times, lastMissedAt }));
}

/** `2026-12-26` in the time zone of the device, because a day is where the child is. */
export function localDay(time: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${time.getFullYear()}-${two(time.getMonth() + 1)}-${two(time.getDate())}`;
}

function weekOverview(plays: readonly Attempt[], until: string | undefined): DayOverview[] {
  const end = new Date(until ?? '');
  if (Number.isNaN(end.getTime())) return [];
  const recent = plays.filter((play) => end.getTime() - timeOf(play.finishedAt) < 8 * DAY_MS);
  const byDay = groupBy(recent, (play) => localDay(new Date(play.finishedAt)));
  return Array.from({ length: 7 }, (_, index) => {
    // Counting calendar days, not hours, keeps the week right when the clocks change.
    const date = localDay(new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6 + index));
    const day = byDay.get(date) ?? [];
    return { date, plays: day.length, completed: day.filter((play) => play.completed).length, timeMs: total(day, (play) => play.durationMs) };
  });
}
