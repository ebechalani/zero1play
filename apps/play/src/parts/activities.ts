import { useMemo, useSyncExternalStore } from 'react';
import { bestStars, LANGS, recommend, type Activity, type Attempt, type Lang, type Library, type LocalizedText, type Mission, type Sequence, type Suggestion, type World } from '@zero1/core';
import { useActiveProfile, useApp, usePlayLang, useProgress, useWorkshop, type Zero1App } from '@zero1/runtime';
import { inBrowsingOrder } from '@zero1/studio/activity-filter.ts';

/** The world in which children find what their teacher made. */
export const CLASSROOM = 'my-classroom';

/** The library, and a new render whenever its content changes. */
export function useLibraryContent(): Library {
  const { library } = useApp();
  useSyncExternalStore(library.subscribe, () => library.revision);
  return library;
}

/** An activity from the library or from this device. */
export function useActivity(id: string): Activity | undefined {
  const library = useLibraryContent();
  const own = useWorkshop((state) => state.activities.find((activity) => activity.id === id));
  return own ?? library.activity(id);
}

/** A story from the library or from this device. */
export function useStoryOf(id: string): Mission | undefined {
  const library = useLibraryContent();
  const own = useWorkshop((state) => state.stories.find((story) => story.id === id));
  return own ?? library.missions().find((story) => story.id === id);
}

const inOrder = (a: Activity, b: Activity) => Number(a.mastery) - Number(b.mastery) || a.order - b.order || a.id.localeCompare(b.id);

/** What a world offers in a language, along its path. */
export function worldActivities(app: Pick<Zero1App, 'library' | 'workshop'>, worldId: string, lang: Lang): Activity[] {
  if (worldId === CLASSROOM) return app.workshop.getState().activities.filter((activity) => activity.status === 'published');
  return app.library
    .activities()
    .filter((activity) => activity.worldId === worldId && activity.status === 'published' && activity.languages.includes(lang))
    .sort(inOrder);
}

export interface Stop {
  activity: Activity;
  /** One that is not done yet is `next`. The others come `later`. */
  state: 'done' | 'next' | 'later';
  stars: number;
  /** One of the newest games, and this child has not finished it yet. */
  isNew: boolean;
}

/**
 * The path through a world or a lesson. In a world the child chooses: every game can be played, and
 * the next one only glows. In a lesson the teacher has chosen: the steps open one after the other.
 * A world begins with games for the youngest. Somebody who is `age` years old goes on with the first
 * open game for that age.
 */
export function pathOf(activities: Activity[], attempts: readonly Attempt[], age: number | null = null): Stop[] {
  const best = bestStars(attempts);
  const isDone = (activity: Activity) => best.has(activity.id);
  const open = activities.filter((activity) => !isDone(activity));
  const next = (age !== null && open.find(({ ageRange: [from, to] }) => from <= age && age <= to)) || open[0];
  return activities.map((activity) => ({
    activity,
    stars: best.get(activity.id) ?? 0,
    state: isDone(activity) ? 'done' : activity === next ? 'next' : 'later',
    isNew: activity.isNew && !isDone(activity),
  }));
}

export function useWorldPath(worldId: string): Stop[] {
  const app = useApp();
  const library = useLibraryContent();
  const lang = usePlayLang();
  const attempts = useProgress((state) => state.attempts);
  const own = useWorkshop((state) => state.activities);
  const age = useActiveProfile()?.age ?? null;
  return useMemo(
    () => pathOf(worldActivities(app, worldId, lang), attempts, age),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision and the own activities stand for what the app returns
    [app, library.revision, worldId, lang, attempts, age, own],
  );
}

export interface WorldProgress {
  world: World;
  done: number;
  count: number;
  /** So many of its games carry the sign "New". */
  fresh: number;
}

/** Every world that is switched on, in order, and how far the child is in it. */
export function useWorlds(): WorldProgress[] {
  const app = useApp();
  const library = useLibraryContent();
  const lang = usePlayLang();
  const attempts = useProgress((state) => state.attempts);
  const own = useWorkshop((state) => state.activities);
  return useMemo(() => {
    const best = bestStars(attempts);
    return library.catalog.worlds
      .filter((world) => world.enabled)
      .sort((a, b) => a.order - b.order)
      .map((world) => {
        const activities = worldActivities(app, world.id, lang);
        const open = activities.filter((activity) => !best.has(activity.id));
        return { world, count: activities.length, done: activities.length - open.length, fresh: open.filter((activity) => activity.isNew).length };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision and the own activities stand for what the app returns
  }, [app, library, library.revision, lang, attempts, own]);
}

/** What the active child could play now, best first. */
export function useSuggestions(limit = 6): (Suggestion & { activity: Activity })[] {
  const library = useLibraryContent();
  const lang = usePlayLang();
  const profile = useActiveProfile();
  const attempts = useProgress((state) => state.attempts);
  const sessions = useProgress((state) => state.sessions);
  return useMemo(() => {
    if (!profile) return [];
    const activities = library.activities().filter((activity) => activity.languages.includes(lang) && activity.worldId !== null);
    return recommend({ activities, attempts, sessions, profile, catalog: library.catalog, now: new Date().toISOString(), limit }).flatMap((suggestion) => {
      const activity = library.activity(suggestion.activityId);
      return activity ? [{ ...suggestion, activity }] : [];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
  }, [library, library.revision, lang, profile, attempts, sessions, limit]);
}

/**
 * What comes after an activity, depending on where the child came from. A child may begin anywhere on an
 * island, so at the end of its path comes whatever was not played there yet. A lesson ends with its last game.
 */
export function activityAfter(app: Pick<Zero1App, 'library' | 'workshop'>, activity: Activity, from: string | null, lang: Lang, attempts: readonly Attempt[] = []): Activity | null {
  const [path, query] = (from ?? '').split('?');
  const [, place, id] = path.split('/').map(decodeURIComponent);
  // The list of all games can show a single pack or only the newest games, too.
  const search = new URLSearchParams(place === 'browse' ? query : '');
  const packId = place === 'packs' ? id : search.get('pack');
  let list: Activity[] = [];
  if (place === 'lesson') list = lessonActivities(app, id);
  else if (packId) list = packActivities(app.library, packId, lang);
  else if (search.has('new')) list = newestActivities(app.library, lang);
  else if (place === 'worlds' && id) list = worldActivities(app, id, lang);
  else if (activity.worldId) list = worldActivities(app, activity.worldId, lang);
  const index = list.findIndex((entry) => entry.id === activity.id);
  if (index < 0) return null;
  if (list[index + 1] || place === 'lesson') return list[index + 1] ?? null;
  const best = bestStars(attempts);
  return list.find((entry) => entry !== list[index] && !best.has(entry.id)) ?? null;
}

type Shelves = Pick<Zero1App, 'library' | 'workshop'>;

/** A lesson from this device or from the library. */
export const lessonOf = (app: Shelves, lessonId: string): Sequence | undefined =>
  app.workshop.lesson(lessonId) ?? app.library.sequences().find((entry) => entry.id === lessonId);

export interface LessonStep {
  activity: Activity;
  /** What the teacher wants to say there. */
  note?: LocalizedText;
}
/** The games of a lesson that are on this device. */
export function lessonSteps(app: Shelves, lessonId: string): LessonStep[] {
  return (lessonOf(app, lessonId)?.steps ?? []).flatMap(({ activityId, note }) => {
    const activity = app.workshop.activity(activityId) ?? app.library.activity(activityId);
    return activity ? [{ activity, note }] : [];
  });
}
export const lessonActivities = (app: Shelves, lessonId: string): Activity[] => lessonSteps(app, lessonId).map(({ activity }) => activity);

export interface ReadyLesson {
  lesson: Sequence;
  activities: Activity[];
  /** In these languages all of its games can be played. */
  languages: Lang[];
}
/** The lessons of the library that can be played here, those in the chosen language first. */
export function useReadyLessons(): ReadyLesson[] {
  const app = useApp();
  const library = useLibraryContent();
  const lang = usePlayLang();
  return useMemo(() => {
    const all = library
      .sequences()
      .filter((lesson) => lesson.status === 'published')
      .map((lesson) => {
        const activities = lessonActivities(app, lesson.id);
        return { lesson, activities, languages: LANGS.filter((one) => activities.every(({ languages }) => languages.includes(one))) };
      })
      .filter(({ activities }) => activities.length > 0);
    return [...all.filter(({ languages }) => languages.includes(lang)), ...all.filter(({ languages }) => !languages.includes(lang))];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
  }, [app, library, library.revision, lang]);
}

/** What a teacher's own version of a lesson begins with. */
export const copyOfLesson = ({ title, description, steps, color, ageRange }: Sequence) => ({ title, description, steps, color, ageRange });

/** The newest games of all worlds and packs, in the order of the list that shows them. */
export const newestActivities = (library: Library, lang: Lang): Activity[] =>
  library
    .activities()
    .filter((activity) => activity.isNew && activity.status === 'published' && activity.languages.includes(lang))
    .sort(inBrowsingOrder(library, lang));

export function packActivities(library: Library & { packsOf?(activityId: string): string[] }, packId: string, lang: Lang): Activity[] {
  return library
    .activities()
    .filter((activity) => library.packsOf?.(activity.id).includes(packId) && activity.languages.includes(lang))
    .sort(inOrder);
}
