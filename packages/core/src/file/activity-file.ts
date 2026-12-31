import { z } from 'zod';
import { LANGS, zLang, zLocalizedText, type Lang, type LocalizedText } from '../lang.ts';
import { readConfig } from '../magic/config.ts';
import type { EngineRegistry } from '../magic/registry.ts';
import {
  RESOURCE_KINDS,
  resourceFiles,
  zActivity,
  zBackdrop,
  zDifficulty,
  zHash,
  zId,
  zMime,
  zMission,
  zSequence,
  zTimestamp,
  zVersion,
  type Activity,
  type Difficulty,
  type Mime,
  type Mission,
  type Resource,
  type Sequence,
} from '../schema/index.ts';
import type { StoredBlob } from '../storage/types.ts';
import { storyLangs } from '../story/story.ts';
import { sha256, type Bytes } from '../util/hash.ts';
import { newId, nowIso } from '../util/id.ts';
import { compareVersions } from '../util/semver.ts';
import { isSafeCss } from './css-safe.ts';
import { Zero1FileError, type FileText } from './errors.ts';
import { changeFiles, filesIn } from './file-refs.ts';
import { check, fileNameFor, FORMAT_VERSION, openZero1File, toJson, writeZero1File, type OpenedFile, type ReadFile } from './format.ts';
import { makeSafeFile, type SafeFile } from './safe-file.ts';
import { parseForeignJson } from './safe-json.ts';
import { sniffMime } from './sniff.ts';
import type { FileLimits } from './zip.ts';

const MB = 1024 * 1024;
export const ACTIVITY_FILE_LIMITS: Readonly<FileLimits> = { totalBytes: 100 * MB, entries: 5000, entryBytes: 50 * MB, jsonBytes: 20 * MB, ratio: 200 };

const zActivityFileManifest = z.object({
  format: z.literal('zero1.activity'),
  formatVersion: z.literal(FORMAT_VERSION),
  /** A lesson is several activities in a certain order. A story tells something between its activities, and may have none. A copy has all that somebody made. */
  kind: z.enum(['activity', 'lesson', 'story', 'copy']),
  createdAt: zTimestamp,
  /** The app that wrote the file. */
  appVersion: z.string().max(40),
  title: zLocalizedText,
  /** The newest version of each engine that the activities were made for. */
  engines: z.record(z.string().max(48), zVersion),
  languages: z.array(zLang),
  /** That of the hardest activity. 1 for a story without any. */
  difficulty: zDifficulty,
  /** Everything from the library that the activities and stories use, as it was when they were saved. */
  resources: z.array(
    z.object({
      id: zId,
      version: z.number().int().min(1),
      kind: z.enum(RESOURCE_KINDS),
      name: zLocalizedText,
      /** False when the file does not contain its pictures and sounds. */
      embedded: z.boolean(),
      /** The content pack that has it, when that is known. */
      pack: z.object({ id: zId, version: z.number().int().min(1) }).nullable().default(null),
    }),
  ),
  files: z.array(z.object({ hash: zHash, mime: zMime, bytes: z.number().int().nonnegative() })),
});
export type ActivityFileManifest = z.infer<typeof zActivityFileManifest>;

/** Of each kind in one file. */
const MOST = 5000;
const zContent = z
  .object({
    activities: z.array(zActivity).max(MOST),
    sequences: z.array(zSequence).max(MOST).default([]),
    missions: z.array(zMission).max(MOST).default([]),
    /** The first trial versions wrote one lesson or one story here. */
    sequence: zSequence.nullish(),
    mission: zMission.nullish(),
  })
  .transform(({ activities, sequences, missions, sequence, mission }) => ({
    activities,
    sequences: sequence ? [...sequences, sequence] : sequences,
    missions: mission ? [...missions, mission] : missions,
  }));
type Content = z.infer<typeof zContent>;

const resourcesOf = ({ activities, missions }: Content): Resource[] => [...activities, ...missions].flatMap(({ snapshots }) => snapshots);
const hashesOf = (resources: Resource[]) => new Set(resources.flatMap(resourceFiles).map((file) => file.hash));

export interface WriteActivityFileInput {
  /** With copies of all their resources, see `freezeActivity`. */
  activities: Activity[];
  /** The lessons that the activities belong to. */
  sequences?: Sequence[];
  /** The stories that the activities belong to, with copies of their resources, see `freezeStory`. */
  missions?: Mission[];
  /** Given for a copy of everything that somebody made. Otherwise the file is called like the story, the lesson or the first activity in it. */
  title?: LocalizedText;
  readFile: ReadFile;
  appVersion: string;
  /** ISO 8601 time. */
  now?: string;
  /** Language of the file name. The first language of the activity by default. */
  lang?: Lang;
  /** Finds the content pack that has a resource, so that a receiver knows what to install when a picture is missing. */
  packOf?(resource: Resource): { id: string; version: number } | undefined;
}

export interface WrittenActivityFile {
  bytes: Bytes;
  /** `Farm_Animals.zero1` */
  fileName: string;
  /** Resources whose pictures and sounds are not inside, because their rights do not allow it or this device does not have them. */
  omitted: Resource[];
}

/** Puts activities, lessons and stories into a .zero1 file that works on any other device. */
export async function writeActivityFile(input: WriteActivityFileInput): Promise<WrittenActivityFile> {
  const { activities, sequences = [], missions = [], readFile, appVersion, now = nowIso(), packOf } = input;
  if (activities.length + sequences.length + missions.length === 0) throw new Zero1FileError('empty', 'There is no activity to write');
  // A lesson or a story may use the same activity more than once.
  const content = zContent.parse({ activities: [...new Map(activities.map((activity) => [activity.id, activity])).values()], sequences, missions });
  const files = await loadFiles(content, readFile);

  const resources = new Map(
    resourcesOf(content).map((resource) => {
      const embedded = resourceFiles(resource).every((file) => files.has(file.hash));
      return [`${resource.id} ${resource.version}`, { resource, embedded }];
    }),
  );
  const title = input.title ?? [...missions, ...sequences, ...content.activities][0].title;
  const told = missions.flatMap(storyLangs);
  const languages = LANGS.filter((lang) => told.includes(lang) || content.activities.some((activity) => activity.languages.includes(lang)));
  const engines = content.activities.map((activity) => activity.engine).sort((a, b) => compareVersions(a.version, b.version));
  // Parsed like the reader does, so a wrong value is noticed here and not by the receiver.
  const manifest = zActivityFileManifest.parse({
    format: 'zero1.activity',
    formatVersion: FORMAT_VERSION,
    kind: input.title ? 'copy' : missions.length > 0 ? 'story' : sequences.length > 0 ? 'lesson' : 'activity',
    createdAt: now,
    appVersion,
    title,
    engines: Object.fromEntries(engines.map(({ id, version }) => [id, version])),
    languages,
    difficulty: Math.max(1, ...content.activities.map((activity) => activity.difficulty)) as Difficulty,
    resources: [...resources.values()].map(({ resource, embedded }) => {
      const { id, version, kind, name } = resource;
      return { id, version, kind, name, embedded, pack: packOf?.(resource) ?? null };
    }),
    files: [...files.values()].map(({ hash, mime, bytes }) => ({ hash, mime, bytes: bytes.length })),
  } satisfies ActivityFileManifest);
  return {
    bytes: writeZero1File({ manifest, content: toJson(settleFiles(content, files)), files: [...files.values()] }, ACTIVITY_FILE_LIMITS),
    fileName: fileNameFor(title, input.lang ?? told[0] ?? content.activities[0]?.languages[0] ?? 'en', 'zero1.activity'),
    omitted: [...resources.values()].filter(({ embedded }) => !embedded).map(({ resource }) => resource),
  };
}

interface LoadedFile {
  hash: string;
  mime: Mime;
  bytes: Uint8Array;
}

/** Every file that may travel and that this device has. */
async function loadFiles(content: Content, readFile: ReadFile): Promise<Map<string, LoadedFile>> {
  const resources = resourcesOf(content);
  const allowed = hashesOf(resources.filter(({ rights }) => rights.embeddable));
  const restricted = hashesOf(resources.filter(({ rights }) => !rights.embeddable));
  const files = new Map<string, LoadedFile>();
  for (const file of filesIn(content)) {
    if (restricted.has(file.hash) && !allowed.has(file.hash)) continue;
    const bytes = (await readFile(file))?.bytes;
    const mime = bytes && sniffMime(bytes);
    // One damaged or unknown file would make everything else unreadable for the receiver.
    if (mime && (await sha256(bytes)) === file.hash) files.set(file.hash, { hash: file.hash, mime, bytes });
  }
  return files;
}

/**
 * Brings every mention of a file in line with the files that are there. Those of
 * library resources may be absent, because the device can have them already.
 * Every other mention of an absent file is taken out, and so is any file that
 * was refused, which is marked with null.
 */
function settleFiles(content: Content, files: ReadonlyMap<string, LoadedFile | null>): Content {
  const ofResources = hashesOf(resourcesOf(content));
  const settled = changeFiles(content, (mention) => {
    const file = files.get(mention.hash);
    if (file) return { ...mention, ...file, bytes: file.bytes.length };
    return file === undefined && ofResources.has(mention.hash) ? mention : null;
  });
  return zContent.parse(settled);
}

export interface FileWarning {
  /**
   * - `picture-cleaned`: something that could be dangerous was taken out of a picture.
   * - `picture-removed`: a picture was left out because it cannot be made safe.
   * - `activity-unreadable`: this app cannot play the activity. Only found when `engines` are given.
   */
  code: 'picture-cleaned' | 'picture-removed' | 'activity-unreadable';
  /** The name of the picture, or the title of the activity, lesson or story. */
  subject: LocalizedText;
  message: LocalizedText;
}

const PICTURE_CLEANED: FileText = {
  en: 'This picture contained something that could be dangerous. It was taken out.',
  fr: 'Cette image contenait un élément qui pourrait être dangereux. Il a été retiré.',
  ar: 'كانت هذه الصورة تحتوي على شيء قد يكون خطيرًا، فأُزيل منها.',
};
const PICTURE_REMOVED: FileText = {
  en: 'This picture could not be made safe, so it was left out.',
  fr: "Cette image n'a pas pu être rendue sûre. Elle a été laissée de côté.",
  ar: 'تعذّر جعل هذه الصورة آمنة، لذلك استُبعدت.',
};

export interface ActivityFile {
  manifest: ActivityFileManifest;
  activities: Activity[];
  /** Their steps can also point at activities that are not in the file, such as those of the library. */
  sequences: Sequence[];
  /** Their scenes can point at activities that are not in the file as well. */
  missions: Mission[];
  /** Files to store before the documents, by hash. */
  files: Map<string, StoredBlob>;
  /** Resources with pictures or sounds that are not in the file. A device that has their content pack can show them all the same. */
  missing: Resource[];
  warnings: FileWarning[];
}

export interface ReadActivityFileOptions {
  limits?: Partial<FileLimits>;
  /** Checks whether this app can play the activities. The player does so again, every time. */
  engines?: EngineRegistry;
}

/**
 * Reads a .zero1 file that may come from anybody. What this returns is safe to
 * store: every file is what it claims to be, and every document is complete.
 * Throws a `Zero1FileError` when the file cannot be used.
 */
export async function readActivityFile(bytes: Uint8Array, { limits, engines }: ReadActivityFileOptions = {}): Promise<ActivityFile> {
  const opened = openZero1File(bytes, { ...ACTIVITY_FILE_LIMITS, ...limits });
  if (opened.format !== 'zero1.activity') throw new Zero1FileError('not-a-zero1-file', 'This is a content pack');
  const manifest = check(zActivityFileManifest, opened.manifest, 'manifest');
  opened.expectFiles(manifest.files);
  const content = check(zContent, parseForeignJson(opened.readContent()), 'content');
  const { activities, sequences, missions } = content;
  if (activities.length + sequences.length + missions.length === 0) throw new Zero1FileError('empty', 'There is no activity inside');
  if ([activities, sequences, missions].some((list) => new Set(list.map(({ id }) => id)).size < list.length)) throw new Zero1FileError('damaged', 'Two documents have the same id');

  const checked = await checkFiles(opened, manifest);
  const settled = markAsImported(settleFiles(content, checked));
  const isIncomplete = resourcesOf(content).map((resource) => resourceFiles(resource).some(({ hash }) => !checked.get(hash)));
  const missing = resourcesOf(settled).filter((_, index) => isIncomplete[index]);
  const used = new Set(filesIn(settled).map(({ hash }) => hash));
  const files = [...checked.values()].filter((file) => file !== null).filter(({ hash }) => used.has(hash));
  return {
    manifest,
    ...settled,
    files: new Map(files.map(({ hash, bytes: content, mime }) => [hash, { bytes: content, mime }])),
    missing: [...new Map(missing.map((resource) => [resource.id, resource])).values()],
    warnings: [...warnAboutPictures(content, checked), ...(engines ? warnAboutEngines(settled, engines) : [])],
  };
}

type CheckedFiles = ReadonlyMap<string, SafeFile | null>;

/** Null stands for a picture that cannot be made safe. A file that lies about its type is an attack, and ends everything. */
async function checkFiles(opened: OpenedFile, manifest: ActivityFileManifest): Promise<CheckedFiles> {
  const checked = new Map<string, SafeFile | null>();
  for (const entry of manifest.files) {
    const result = await makeSafeFile(await opened.readFile(entry));
    const isWrong = result.ok ? result.file.mime !== entry.mime : result.reason === 'unknown-type';
    if (isWrong) throw new Zero1FileError('unsafe', `The file ${entry.hash} is not of the type ${entry.mime}`);
    checked.set(entry.hash, result.ok ? result.file : null);
  }
  return checked;
}

function markAsImported({ activities, sequences, missions }: Content): Content {
  // Colours end up in styles, where an address instead of a colour would load something.
  const colorOf = (value: string, field: z.ZodType<string>) => (isSafeCss(value) ? value : field.parse(undefined));
  const cleanResource = (resource: Resource): Resource => {
    const { backdrop } = resource;
    return backdrop ? { ...resource, backdrop: { ...backdrop, sky: colorOf(backdrop.sky, zBackdrop.shape.sky) } } : resource;
  };
  return {
    activities: activities.map((activity) => ({ ...activity, origin: 'imported', snapshots: activity.snapshots.map(cleanResource) })),
    sequences: sequences.map((sequence) => ({ ...sequence, origin: 'imported', color: colorOf(sequence.color, zSequence.shape.color) })),
    missions: missions.map((mission) => ({ ...mission, origin: 'imported', snapshots: mission.snapshots.map(cleanResource) })),
  };
}

function warnAboutPictures(content: Content, checked: CheckedFiles): FileWarning[] {
  const documents = [
    ...resourcesOf(content).map((resource) => ({ subject: resource.name, files: resourceFiles(resource) })),
    ...[...content.activities, ...content.missions].map((document) => ({ subject: document.title, files: filesIn({ ...document, snapshots: [] }) })),
    ...content.sequences.map((sequence) => ({ subject: sequence.title, files: filesIn(sequence) })),
  ];
  const warnings = documents.flatMap(({ subject, files }): FileWarning[] => {
    const found = files.map(({ hash }) => checked.get(hash));
    if (found.includes(null)) return [{ code: 'picture-removed', subject, message: PICTURE_REMOVED }];
    if (found.some((file) => file && file.removed.length > 0)) return [{ code: 'picture-cleaned', subject, message: PICTURE_CLEANED }];
    return [];
  });
  // The activities of a lesson often share their pictures.
  return [...new Map(warnings.map((warning) => [JSON.stringify(warning), warning])).values()];
}

function warnAboutEngines({ activities }: Content, engines: EngineRegistry): FileWarning[] {
  return activities.flatMap((activity): FileWarning[] => {
    const read = readConfig(activity, engines);
    return read.ok ? [] : [{ code: 'activity-unreadable', subject: activity.title, message: read.issue.message }];
  });
}

type Documents = Pick<ActivityFile, 'activities' | 'sequences' | 'missions'>;

/**
 * Prepares what was read for storing. Everything whose id is taken gets a new
 * one, and every mention of it follows, so importing a file twice makes a second
 * copy and never overwrites somebody's work. `existingIds` are those of all
 * activities, lessons and stories on the device, including the ones of the library.
 */
export function importActivities({ activities, sequences, missions }: Documents, existingIds: Iterable<string>): Documents {
  const taken = new Set(existingIds);
  const renamed = new Map(activities.filter(({ id }) => taken.has(id)).map(({ id }) => [id, newId('act')]));
  const idOf = (id: string) => renamed.get(id) ?? id;
  return {
    activities: activities.map((activity) => ({
      ...activity,
      id: idOf(activity.id),
      basedOn: activity.basedOn && { ...activity.basedOn, id: idOf(activity.basedOn.id) },
    })),
    sequences: sequences.map((sequence) => ({
      ...sequence,
      id: taken.has(sequence.id) ? newId('lesson') : sequence.id,
      steps: sequence.steps.map((step) => ({ ...step, activityId: idOf(step.activityId) })),
    })),
    missions: missions.map((mission) => ({
      ...mission,
      id: taken.has(mission.id) ? newId('story') : mission.id,
      scenes: mission.scenes.map((scene) => (scene.type === 'activity' ? { ...scene, activityId: idOf(scene.activityId) } : scene)),
    })),
  };
}
