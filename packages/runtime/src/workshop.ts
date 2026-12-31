// The teacher's own work: activities, lessons and stories that live on this device.
import {
  activityFiles,
  CORE_PACK_ID,
  duplicateActivity,
  freezeActivity,
  freezeStory,
  importActivities,
  newId,
  nowIso,
  sha256,
  storyActivityIds,
  storyFiles,
  toBytes,
  withSnapshots,
  type Activity,
  type ActivityFile,
  type ActivityRevision,
  type ContentManager,
  type EngineLogic,
  type FileRef,
  type FileWarning,
  type Lang,
  type Library,
  type LocalizedText,
  type Mime,
  type Mission,
  type Resource,
  type Sequence,
  type StoredBlob,
  type WriteOp,
  type ZeroStorage,
} from '@zero1/core';
import { filesIn } from '@zero1/core/file/file-refs.ts';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { fillGaps, packFinder, type MissingResource, type PackPointer } from './gaps.ts';
import type { HeldFiles } from './held-files.ts';
import type { AppLibrary } from './library.ts';
import { createTurns } from './turns.ts';
import { createVersions } from './versions.ts';
import { writeActivities, writePack } from './worker/index.ts';

export interface WorkshopState {
  activities: Activity[];
  lessons: Sequence[];
  stories: Mission[];
}

export interface ImportOutcome {
  /** The file was a copy of everything that somebody has made. */
  isCopy: boolean;
  activities: Activity[];
  lessons: Sequence[];
  stories: Mission[];
  /** Pictures the file could not include and this device does not have, each with the pack that brings it. */
  missing: MissingResource[];
  /** What was taken out for safety, and what this app cannot play. */
  warnings: FileWarning[];
}

export interface ExportedFile {
  bytes: Uint8Array<ArrayBuffer>;
  fileName: string;
}

export interface ExportOutcome extends ExportedFile {
  /** Pictures whose rights do not allow them to travel inside the file. */
  omitted: Resource[];
}

export interface WorkshopStore extends StoreApi<WorkshopState> {
  activity(id: string): Activity | undefined;
  lesson(id: string): Sequence | undefined;
  story(id: string): Mission | undefined;
  /**
   * Saves with copies of every picture and sound, so later library changes cannot break it.
   * The state before becomes a version to come back to, unless it was only a step on the way.
   * One with a `label` always does, and so does what was there before a new visit to the studio (`always`).
   */
  save(activity: Activity, options?: { label?: string; always?: boolean }): Promise<Activity>;
  /** A copy to change freely. The original, from the library or not, stays as it is. */
  duplicate(activity: Activity): Promise<Activity>;
  /** Removes activities, also from lessons, unless a pack has the same one. Stories go on without them. The result puts everything back. */
  remove(ids: string[]): Promise<() => Promise<void>>;
  /** Newest first. */
  revisions(activityId: string): Promise<ActivityRevision[]>;
  /** Brings back a version exactly as it was, pictures included. The current state becomes a version itself. */
  restore(revision: ActivityRevision): Promise<Activity>;
  /** An activity or a story. The `published` ones are there for children. */
  setVisible(id: string, visible: boolean): Promise<void>;
  saveLesson(lesson: Partial<Sequence> & Pick<Sequence, 'title' | 'steps'>): Promise<Sequence>;
  removeLesson(id: string): Promise<() => Promise<void>>;
  /** Saves a story with copies of every picture that its scenes show. */
  saveStory(story: Mission): Promise<Mission>;
  /** Its games stay. The result puts the story back. */
  removeStory(id: string): Promise<() => Promise<void>>;
  /** Stores a recording or a thumbnail and returns the pointer to it. */
  storeFile(bytes: Uint8Array, mime: Mime, details?: Partial<FileRef>): Promise<FileRef>;
  /** Writes activities the way they were saved, or a lesson with its activities, into a .zero1 file. */
  exportActivities(activities: Activity[], lesson?: Sequence): Promise<ExportOutcome>;
  /** Writes a story with all of its games that are on this device into a .zero1 file. */
  exportStory(story: Mission): Promise<ExportOutcome>;
  /** Writes a copy of all activities, lessons and stories of this device into one .zero1 file with this title. */
  exportAll(title: LocalizedText): Promise<ExportOutcome>;
  /** Writes an installed pack into a .zero1pack file, for a computer without the internet. */
  exportPack(packId: string): Promise<ExportedFile>;
  /** Adds what was read from a .zero1 file. Nothing on this device is ever overwritten. */
  addFromFile(file: ActivityFile): Promise<ImportOutcome>;
  /** Gives activities and stories the pictures they lack, once a pack or a new app has brought them. Runs by itself when the library changes. */
  mend(): Promise<void>;
  /** Shows what another window of the app has changed. */
  refresh(): Promise<void>;
  /** How often another window has changed or deleted something that this one shows, by its id. An editor then has to start again. */
  changedElsewhere: StoreApi<Readonly<Record<string, number>>>;
}

export interface WorkshopDeps {
  storage: ZeroStorage;
  library: AppLibrary;
  content: Pick<ContentManager, 'getState' | 'packFiles' | 'cleanUp'>;
  held: HeldFiles;
  engines: Readonly<Record<string, EngineLogic>>;
  appVersion: string;
  /** The language of the interface, for the names of files. */
  lang(): Lang;
}

type Dated = { id: string; updatedAt: string };
/** Not every change makes a new version: a lesson loses the step of a deleted game, and a picture that was missing is put in. */
const isSame = (a: Dated, b: Dated) => a.updatedAt === b.updatedAt && JSON.stringify(a) === JSON.stringify(b);
const newestFirst = (a: Dated, b: Dated) => b.updatedAt.localeCompare(a.updatedAt);

/** The list with new and changed entries and without those that are gone. Stays the same object when nothing changes. */
function merge<T extends Dated>(all: T[], news: T[], gone: readonly string[]): T[] {
  const others = all.filter(({ id }) => !gone.includes(id) && !news.some((item) => item.id === id));
  return news.length === 0 && others.length === all.length ? all : [...news, ...others].sort(newestFirst);
}

/** Undoing something twice does it once. After a failure it can be tried again. */
function once(work: () => Promise<void>): () => Promise<void> {
  let done: Promise<void> | null = null;
  return () =>
    (done ??= work().catch((error: unknown) => {
      done = null;
      throw error;
    }));
}

export async function createWorkshop({ storage, library, content, held, engines, appVersion, lang }: WorkshopDeps): Promise<WorkshopStore> {
  const readAll = async (): Promise<WorkshopState> => {
    const [activities, lessons, stories] = await Promise.all([storage.docs('activities').getAll(), storage.docs('sequences').getAll(), storage.docs('missions').getAll()]);
    return { activities: activities.sort(newestFirst), lessons: lessons.sort(newestFirst), stories: stories.sort(newestFirst) };
  };
  /** Activities as another window has left them. That state always becomes a version, because nobody here has seen it. */
  const foreign = new Set<string>();
  /** What another window has made, changed or deleted, until the editors here hear of it. */
  const unheard = new Set<string>();
  const reload = async () => {
    const known = new Map<string, Dated>(Object.values(store.getState()).flat().map((item) => [item.id, item]));
    const news = await readAll();
    // What nobody has touched stays the same object, so nothing on the screen moves for it.
    const settle = <T extends Dated>(items: T[]) =>
      items.map((item) => {
        const before = known.get(item.id);
        known.delete(item.id);
        if (before && isSame(before, item)) return before as T;
        foreign.add(item.id);
        unheard.add(item.id);
        return item;
      });
    store.setState({ activities: settle(news.activities), lessons: settle(news.lessons), stories: settle(news.stories) });
    // The rest is gone.
    for (const id of known.keys()) unheard.add(id);
  };
  /** Changes take turns, so each one builds on what the one before it has saved. */
  const { take: change, write: writeAll } = await createTurns(storage, 'workshop', reload);
  const first = await readAll();
  const store = createStore<WorkshopState>(() => first);
  const changedElsewhere = createStore<Readonly<Record<string, number>>>(() => ({}));
  const versions = createVersions(storage);

  const show = (news: Partial<WorkshopState>, gone: Partial<Record<keyof WorkshopState, readonly string[]>> = {}) =>
    store.setState((state) => {
      const next: WorkshopState = {
        activities: merge(state.activities, news.activities ?? [], gone.activities ?? []),
        lessons: merge(state.lessons, news.lessons ?? [], gone.lessons ?? []),
        stories: merge(state.stories, news.stories ?? [], gone.stories ?? []),
      };
      return next.activities === state.activities && next.lessons === state.lessons && next.stories === state.stories ? state : next;
    });

  /** Copies files into this device's own storage: those that have just arrived, and those that only the app itself contains. */
  const keepFiles = async (files: FileRef[], arrived?: ReadonlyMap<string, StoredBlob>) => {
    const byHash = new Map(files.map((file) => [file.hash, file]));
    for (const hash of await storage.blobs.missing([...byHash.keys()])) {
      const blob = arrived?.get(hash) ?? (await library.fileBytes(byHash.get(hash)!));
      if (blob) await storage.blobs.put(hash, blob);
    }
  };
  /** Saves documents after the files they mention, because an activity must never exist without its pictures. */
  const saveWithFiles = async (files: FileRef[], ops: WriteOp[], arrived?: ReadonlyMap<string, StoredBlob>) => {
    const release = held.hold(files.map(({ hash }) => hash));
    try {
      await keepFiles(files, arrived);
      if (ops.length > 0) await writeAll(ops);
    } finally {
      release();
    }
  };

  /** Saves an activity with copies of everything that `pictures` has for it. */
  const write = async (input: Activity, pictures: Pick<Library, 'resource'>, options?: { label?: string; always?: boolean }): Promise<Activity> => {
    const before = api.activity(input.id);
    const now = nowIso();
    const activity: Activity = {
      ...freezeActivity(input, pictures, engines),
      version: (before?.version ?? 0) + 1,
      createdAt: before?.createdAt ?? now,
      updatedAt: now,
    };
    const version = before ? await versions.keep(before, now, foreign.has(input.id) ? { ...options, always: true } : options) : [];
    await saveWithFiles(activityFiles(activity), [{ store: 'activities', put: activity }, ...version]);
    foreign.delete(input.id);
    unheard.delete(input.id);
    show({ activities: [activity] });
    return activity;
  };
  /** With the pictures it was saved with, even if the library has newer ones. */
  const asSaved = ({ snapshots }: { snapshots: Resource[] }) => withSnapshots(library, snapshots);

  /** Removes a lesson or a story. The result brings it back. */
  const removeFrom = (where: 'lessons' | 'stories', id: string) =>
    change(async () => {
      const found = where === 'lessons' ? api.lesson(id) : api.story(id);
      if (!found) return async () => {};
      const docs = where === 'lessons' ? 'sequences' : 'missions';
      held.hold(filesIn(found).map(({ hash }) => hash));
      await writeAll([{ store: docs, delete: id } as WriteOp]);
      show({}, { [where]: [id] });
      return once(() =>
        change(async () => {
          await writeAll([{ store: docs, put: found } as WriteOp]);
          show({ [where]: [found] });
        }),
      );
    });

  /** Writes documents the way they were saved, with every file that may travel. */
  const writeFile = async ({ activities, lessons = [], stories = [], title }: Partial<WorkshopState> & Pick<WorkshopState, 'activities'> & { title?: LocalizedText }) => {
    const frozen = activities.map((activity) => freezeActivity(activity, asSaved(activity), engines));
    const told = stories.map((story) => freezeStory(story, asSaved(story)));
    const packOf = packFinder(content.getState().installed);
    const packs = new Map<string, PackPointer>();
    for (const resource of [...frozen, ...told].flatMap(({ snapshots }) => snapshots)) {
      const pack = packOf(resource);
      if (pack) packs.set(`${resource.id} ${resource.version}`, pack);
    }
    const files = new Map<string, StoredBlob>();
    const load = async (file: FileRef) => {
      const blob = await library.fileBytes(file);
      if (blob) files.set(file.hash, blob);
    };
    await Promise.all(filesIn([frozen, lessons, told]).map(load));
    return writeActivities({ activities: frozen, sequences: lessons, missions: told, title, appVersion, lang: lang(), files, packs });
  };
  const findActivities = (ids: readonly string[]) => ids.flatMap((id) => api.activity(id) ?? library.activity(id) ?? []);

  const api: Omit<WorkshopStore, keyof StoreApi<WorkshopState>> = {
    activity: (id) => store.getState().activities.find((activity) => activity.id === id),
    lesson: (id) => store.getState().lessons.find((lesson) => lesson.id === id),
    story: (id) => store.getState().stories.find((story) => story.id === id),
    save: (activity, options) => change(() => write(activity, library, options)),
    duplicate: (activity) => change(() => write(duplicateActivity(activity), asSaved(activity))),
    remove: (ids) =>
      change(async () => {
        const { activities: all, lessons: allLessons } = store.getState();
        const removed = all.filter(({ id }) => ids.includes(id));
        const revisions = (await Promise.all(removed.map(({ id }) => versions.of(id)))).flat();
        // A file can bring a game that a pack has as well. Then its step stays, and the pack goes on with it.
        const isLost = ({ activityId }: Sequence['steps'][number]) => ids.includes(activityId) && !library.activity(activityId);
        const shortened = allLessons.filter(({ steps }) => steps.some(isLost)).map((lesson) => ({ ...lesson, steps: lesson.steps.filter((step) => !isLost(step)) }));
        const lostSteps = shortened.map(({ id }) => ({ id, steps: api.lesson(id)!.steps.flatMap((step, index) => (isLost(step) ? [{ step, index }] : [])) }));
        // For as long as this can be undone, the pictures and recordings have to stay.
        held.hold([...removed, ...revisions.map(({ activity }) => activity)].flatMap(activityFiles).map(({ hash }) => hash));
        await writeAll([
          ...removed.map(({ id }): WriteOp => ({ store: 'activities', delete: id })),
          ...revisions.map(({ id }): WriteOp => ({ store: 'revisions', delete: id })),
          ...shortened.map((lesson): WriteOp => ({ store: 'sequences', put: lesson })),
        ]);
        show({ lessons: shortened }, { activities: ids });
        return once(() =>
          change(async () => {
            // Lessons may have been edited or removed since, so only the missing steps come back.
            const repaired = lostSteps.flatMap(({ id, steps }) => {
              const lesson = api.lesson(id);
              if (!lesson) return [];
              const whole = [...lesson.steps];
              for (const { step, index } of steps) whole.splice(index, 0, step);
              return [{ ...lesson, steps: whole }];
            });
            await writeAll([
              ...removed.map((activity): WriteOp => ({ store: 'activities', put: activity })),
              ...revisions.map((revision): WriteOp => ({ store: 'revisions', put: revision })),
              ...repaired.map((lesson): WriteOp => ({ store: 'sequences', put: lesson })),
            ]);
            show({ activities: removed, lessons: repaired });
          }),
        );
      }),
    revisions: versions.of,
    restore: ({ activity }) => change(() => write(activity, asSaved(activity), { always: true })),
    setVisible: (id, visible) =>
      change(async () => {
        const status = visible ? 'published' : 'hidden';
        const next = <T extends Activity | Mission>(item: T | undefined): T[] => (item && item.status !== status ? [{ ...item, status }] : []);
        const [activities, stories] = [next(api.activity(id)), next(api.story(id))];
        if (activities.length + stories.length === 0) return;
        await writeAll([...activities.map((activity): WriteOp => ({ store: 'activities', put: activity })), ...stories.map((story): WriteOp => ({ store: 'missions', put: story }))]);
        show({ activities, stories });
      }),
    saveLesson: (input) =>
      change(async () => {
        const before = input.id ? api.lesson(input.id) : undefined;
        const now = nowIso();
        const lesson: Sequence = {
          schema: 1,
          description: {},
          ageRange: [3, 8],
          cover: null,
          color: '#2563EB',
          origin: 'teacher',
          status: 'published',
          ...before,
          ...input,
          id: input.id ?? newId('lesson'),
          version: (before?.version ?? 0) + 1,
          createdAt: before?.createdAt ?? now,
          updatedAt: now,
        };
        await saveWithFiles(lesson.cover ? [lesson.cover] : [], [{ store: 'sequences', put: lesson }]);
        unheard.delete(lesson.id);
        show({ lessons: [lesson] });
        return lesson;
      }),
    removeLesson: (id) => removeFrom('lessons', id),
    saveStory: (input) =>
      change(async () => {
        const before = api.story(input.id);
        const now = nowIso();
        const story: Mission = { ...freezeStory(input, library), version: (before?.version ?? 0) + 1, createdAt: before?.createdAt ?? now, updatedAt: now };
        await saveWithFiles(storyFiles(story), [{ store: 'missions', put: story }]);
        unheard.delete(story.id);
        show({ stories: [story] });
        return story;
      }),
    removeStory: (id) => removeFrom('stories', id),
    async storeFile(data, mime, details = {}) {
      const bytes = toBytes(data);
      const hash = await sha256(bytes);
      // It belongs to an activity that is still being edited, and nobody can tell when that is saved.
      held.hold([hash]);
      await storage.blobs.put(hash, { bytes, mime });
      return { ...details, hash, mime, bytes: bytes.length };
    },
    exportActivities: (activities, lesson) => writeFile({ activities, lessons: lesson && [lesson] }),
    exportStory: (story) => writeFile({ activities: findActivities(storyActivityIds(story)), stories: [story] }),
    exportAll: (title) => {
      const mine = store.getState();
      // Lessons and stories may also use activities of packs, which another device can lack. Those of the app itself are everywhere.
      const used = [...mine.lessons.flatMap(({ steps }) => steps.map(({ activityId }) => activityId)), ...mine.stories.flatMap(storyActivityIds)];
      const borrowed = used.filter((id) => !library.packsOf(id).includes(CORE_PACK_ID));
      return writeFile({ ...mine, activities: [...mine.activities, ...findActivities(borrowed)], title });
    },
    async exportPack(packId) {
      const { summary, manifestBytes, files } = await content.packFiles(packId);
      return writePack({ summary, manifestBytes, files, lang: lang() });
    },
    addFromFile: (file) =>
      change(async () => {
        const mine = store.getState();
        const taken = [...Object.values(mine).flat(), ...library.activities(), ...library.sequences(), ...library.missions()].map(({ id }) => id);
        const read = importActivities(file, taken);
        const games = await fillGaps(read.activities, library, file.files);
        const told = await fillGaps(read.missions, library, file.files);
        const missing = new Map([...games.missing, ...told.missing].map((resource) => [resource.id, resource]));
        // What was just added belongs to the top of the list, however old it is. A copy of everything keeps the order that somebody knows.
        const isCopy = file.manifest.kind === 'copy';
        const now = nowIso();
        const dated = <T extends Dated>(items: T[]): T[] => (isCopy ? items : items.map((item) => ({ ...item, updatedAt: now })));
        const added: WorkshopState = { activities: dated(games.items), lessons: dated(read.sequences), stories: dated(told.items) };
        const arrived = [...file.files].map(([hash, { bytes, mime }]): FileRef => ({ hash, mime, bytes: bytes.length }));
        try {
          await saveWithFiles(
            [...arrived, ...added.activities.flatMap(activityFiles), ...added.stories.flatMap(storyFiles)],
            [
              ...added.activities.map((activity): WriteOp => ({ store: 'activities', put: activity })),
              ...added.lessons.map((lesson): WriteOp => ({ store: 'sequences', put: lesson })),
              ...added.stories.map((story): WriteOp => ({ store: 'missions', put: story })),
            ],
            file.files,
          );
        } catch (error) {
          // Usually the device is full. Pictures without an activity would only take the last room away.
          await content.cleanUp().catch(() => {});
          throw error;
        }
        show(added);
        const packOf = ({ id, version }: Resource) => file.manifest.resources.find((entry) => entry.id === id && entry.version === version)?.pack ?? null;
        return { isCopy, ...added, missing: [...missing.values()].map((resource) => ({ ...resource, pack: packOf(resource) })), warnings: file.warnings };
      }),
    mend: () =>
      change(async () => {
        const before = store.getState();
        const [games, told] = await Promise.all([fillGaps(before.activities, library), fillGaps(before.stories, library)]);
        const mended = games.items.filter((activity, index) => activity !== before.activities[index]);
        const mendedStories = told.items.filter((story, index) => story !== before.stories[index]);
        await saveWithFiles(
          [...games.items.flatMap(activityFiles), ...told.items.flatMap(storyFiles)],
          [...mended.map((activity): WriteOp => ({ store: 'activities', put: activity })), ...mendedStories.map((story): WriteOp => ({ store: 'missions', put: story }))],
        );
        show({ activities: mended, stories: mendedStories });
      }),
    refresh: () =>
      change(async () => {
        // The editors hear of it only when somebody comes back. While one of them saves, it would
        // start again with the text of the other window, although its own is what is stored then.
        if (unheard.size === 0) return;
        changedElsewhere.setState((times) => Object.fromEntries([...unheard].map((id) => [id, (times[id] ?? 0) + 1])));
        unheard.clear();
      }),
    changedElsewhere,
  };
  library.subscribe(() => {
    api.mend().catch((error: unknown) => console.error('Missing pictures could not be put in.', error));
  });
  return Object.assign(store, api);
}
