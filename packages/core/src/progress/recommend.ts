import type { Activity, Attempt, Catalog, Difficulty, Profile, SavedSession } from '../schema/index.ts';
import { canChangeLevel, chooseLevel, stepLevel } from './adapt.ts';
import { skillRecords } from './mastery.ts';
import { DAY_MS, groupBy, inOrder, judgePlays, timeOf, type JudgedPlay } from './plays.ts';

export type SuggestionKind = 'continue' | 'next' | 'practice' | 'challenge' | 'review';

export interface Suggestion {
  activityId: string;
  kind: SuggestionKind;
  difficulty: Difficulty;
}

export interface RecommendInput {
  activities: readonly Activity[];
  attempts: readonly Attempt[];
  sessions: readonly SavedSession[];
  profile: Pick<Profile, 'id' | 'level' | 'age' | 'lang'>;
  catalog: Pick<Catalog, 'worlds'>;
  now: string;
  /** Longest list to return. */
  limit?: number;
}

/** A suggestion whose level is still to be chosen, unless the reason for it already decides it. */
interface Draft {
  activity: Activity;
  kind: SuggestionKind;
  level?: Difficulty;
}

/** Everything the reasons below want to know about the child. */
interface Child {
  profile: RecommendInput['profile'];
  now: number;
  /** Oldest first. */
  plays: Attempt[];
  /** Activities that suit this child. */
  playable: Activity[];
  finished: ReadonlySet<string>;
  judged(activity: Activity): JudgedPlay[];
  lastPlayed(activity: Activity): number;
}

/** What needs care comes first, then something new, with a challenge in between. */
const MIX = ['practice', 'review', 'next', 'challenge', 'next'] as const;

/**
 * Days until a skill should come back, by the number of occasions on which it
 * went well. Each success makes the memory last longer.
 */
const REVIEW_AFTER_DAYS = [2, 5, 12, 25, 45];

/**
 * What this child could play now, best first. Unfinished activities lead, then
 * practice after a struggle, fading skills, new activities and challenges take
 * turns, and well-known activities fill the list when little else is left.
 */
export function recommend(input: RecommendInput): Suggestion[] {
  const closed = new Set(input.catalog.worlds.filter((world) => !world.enabled).map((world) => world.id));
  const open = input.activities.filter((one) => one.status === 'published' && !(one.worldId && closed.has(one.worldId)));
  const child = readChild(input, open);

  const queues = { practice: practice(child), review: fading(child), next: nextUp(child, input.catalog), challenge: challenges(child) };
  const mixed: Draft[] = [];
  while (MIX.some((kind) => queues[kind].length > 0)) mixed.push(...MIX.flatMap((kind) => queues[kind].splice(0, 1)));

  return vary(oncePerActivity([...unfinished(input.sessions, open, child), ...mixed, ...favourites(child)]), input.limit ?? 12).map(
    ({ activity, kind, level }) => ({
      activityId: activity.id,
      kind,
      difficulty: level ?? chooseLevel({ activity, attempts: child.plays, profile: child.profile }).difficulty,
    }),
  );
}

function readChild({ attempts, profile, now }: RecommendInput, open: readonly Activity[]): Child {
  const plays = inOrder(attempts.filter((play) => play.profileId === profile.id));
  const byActivity = groupBy(plays, (play) => play.activityId);
  const judged = new Map([...byActivity].map(([id, group]) => [id, judgePlays(group)]));
  const lastPlayed = new Map([...byActivity].map(([id, group]) => [id, timeOf(group.at(-1)!.finishedAt)]));
  return {
    profile,
    now: timeOf(now),
    plays,
    playable: forAge(open.filter((one) => profile.lang === null || one.languages.includes(profile.lang)), profile.age),
    finished: new Set(plays.filter((play) => play.completed).map((play) => play.activityId)),
    judged: (activity) => judged.get(activity.id) ?? [],
    lastPlayed: (activity) => lastPlayed.get(activity.id) ?? 0,
  };
}

/** Activities made for this age, or the nearest ones when there are none. */
function forAge(activities: readonly Activity[], age: number | null): Activity[] {
  if (age === null) return [...activities];
  const distance = ({ ageRange: [from, to] }: Activity) => Math.max(from - age, age - to, 0);
  const nearest = Math.min(...activities.map(distance));
  return activities.filter((activity) => distance(activity) === nearest);
}

/** Most recent first. */
function unfinished(sessions: readonly SavedSession[], open: readonly Activity[], child: Child): Draft[] {
  const byId = new Map(open.map((activity) => [activity.id, activity]));
  return sessions
    .filter((session) => session.profileId === child.profile.id)
    .sort((a, b) => timeOf(b.updatedAt) - timeOf(a.updatedAt))
    .flatMap((session): Draft[] => {
      const activity = byId.get(session.activityId);
      // A saved round only fits the version it was made with, and is over once the activity was finished.
      if (activity?.version !== session.activityVersion) return [];
      if (child.plays.some((play) => play.completed && play.activityId === activity.id && timeOf(play.finishedAt) >= timeOf(session.updatedAt))) return [];
      return [{ activity, kind: 'continue', level: canChangeLevel(activity, child.profile) ? session.difficulty : undefined }];
    });
}

/** After a struggle: the same activity one level easier, or another one that trains the same skill. */
function practice(child: Child): Draft[] {
  const struggled = child.playable
    .filter((activity) => child.judged(activity).at(-1)?.verdict === 'hard')
    .sort((a, b) => child.lastPlayed(b) - child.lastPlayed(a));
  const taken = new Set(struggled);
  return struggled.map((activity): Draft => {
    const level = child.judged(activity).at(-1)!.play.difficulty;
    if (level > 1 && canChangeLevel(activity, child.profile)) return { activity, kind: 'practice', level: stepLevel(level, -1) };
    const other = child.playable
      .filter((one) => !taken.has(one) && !one.mastery && one.difficulty <= activity.difficulty && sharesSkill(one, activity))
      .sort((a, b) => a.difficulty - b.difficulty || child.lastPlayed(a) - child.lastPlayed(b))[0];
    if (other) taken.add(other);
    return { activity: other ?? activity, kind: 'practice' };
  });
}

function sharesSkill(a: Activity, b: Activity): boolean {
  return a.skills.some((skill) => b.skills.includes(skill));
}

/** Skills that went well but were not used for a while, the most overdue first. One activity may cover several. */
function fading(child: Child): Draft[] {
  const due = [...skillRecords(child.plays).values()]
    .filter((skill) => skill.occasions > 0)
    .map(({ skillId, occasions, lastPlayedAt }) => {
      const days = REVIEW_AFTER_DAYS[Math.min(occasions, REVIEW_AFTER_DAYS.length) - 1];
      return { skillId, overdue: (child.now - timeOf(lastPlayedAt!)) / (days * DAY_MS) };
    })
    .filter(({ overdue }) => overdue >= 1)
    .sort((a, b) => b.overdue - a.overdue);

  const chosen: Activity[] = [];
  for (const { skillId } of due) {
    if (chosen.some((activity) => activity.skills.includes(skillId))) continue;
    const candidates = child.playable.filter((activity) => activity.skills.includes(skillId));
    const known = candidates.filter((activity) => child.finished.has(activity.id)).sort((a, b) => child.lastPlayed(a) - child.lastPlayed(b));
    const activity = known[0] ?? candidates.find((one) => !one.mastery);
    if (activity) chosen.push(activity);
  }
  return chosen.map((activity) => ({ activity, kind: 'review' }));
}

/**
 * New activities in the order of their world. Worlds take turns, starting with
 * the one the child is in, then what a grown-up made on this device.
 */
function nextUp(child: Child, catalog: RecommendInput['catalog']): Draft[] {
  const fresh = child.playable
    .filter((activity) => !activity.mastery && !child.finished.has(activity.id))
    .sort((a, b) => a.order - b.order || a.difficulty - b.difficulty);
  const map = catalog.worlds.toSorted((a, b) => a.order - b.order).map((world) => world.id as string | null);
  const places = [child.plays.at(-1)?.worldId, null, ...map];
  const place = (worldId: string | null) => (places.includes(worldId) ? places.indexOf(worldId) : places.length);
  const worlds = [...groupBy(fresh, (activity) => activity.worldId)].sort(([a], [b]) => place(a) - place(b)).map(([, list]) => list);

  const drafts: Draft[] = [];
  while (drafts.length < fresh.length) drafts.push(...worlds.flatMap((list) => list.splice(0, 1)).map((activity) => ({ activity, kind: 'next' as const })));
  return drafts;
}

/** The final activity of a world once the rest is done, and one level more where the last play went easily. */
function challenges(child: Child): Draft[] {
  const finals = child.playable.filter(
    (final) =>
      final.mastery &&
      !child.finished.has(final.id) &&
      child.playable.every((one) => one.worldId !== final.worldId || one.mastery || child.finished.has(one.id)),
  );
  const harder = child.playable
    .filter((activity) => {
      const judged = child.judged(activity);
      const latest = judged.at(-1);
      if (latest?.verdict !== 'easy' || latest.play.difficulty === 3 || !canChangeLevel(activity, child.profile)) return false;
      const failedAbove = judged.some(({ play, verdict }) => play.difficulty > latest.play.difficulty && verdict === 'hard');
      return !failedAbove || chooseLevel({ activity, attempts: child.plays, profile: child.profile }).reason === 'too-easy';
    })
    .sort((a, b) => child.lastPlayed(b) - child.lastPlayed(a))
    .map((activity) => ({ activity, level: stepLevel(child.judged(activity).at(-1)!.play.difficulty, 1) }));
  return [...finals.map((activity) => ({ activity })), ...harder].map((draft) => ({ ...draft, kind: 'challenge' }));
}

/** Finished activities, the longest ago first. */
function favourites(child: Child): Draft[] {
  return child.playable
    .filter((activity) => child.finished.has(activity.id))
    .sort((a, b) => child.lastPlayed(a) - child.lastPlayed(b))
    .map((activity) => ({ activity, kind: 'review' }));
}

function oncePerActivity(drafts: readonly Draft[]): Draft[] {
  const seen = new Set<Activity>();
  return drafts.filter(({ activity }) => !seen.has(activity) && seen.add(activity));
}

/** Keeps the order, but pulls another kind of game forward before the same engine appears a third time in a row. */
function vary(drafts: readonly Draft[], limit: number): Draft[] {
  const waiting = [...drafts];
  const out: Draft[] = [];
  while (waiting.length > 0 && out.length < limit) {
    const [before, last] = out.slice(-2).map(({ activity }) => activity.engine.id);
    const tired = before !== undefined && before === last ? last : null;
    const index = waiting.findIndex(({ activity }) => activity.engine.id !== tired);
    out.push(...waiting.splice(Math.max(0, index), 1));
  }
  return out;
}
