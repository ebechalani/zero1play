import { slotsIn, type EngineLogic, type SlotSpec } from '../engine.ts';
import { hasText, LANGS, type Lang, type LocalizedText } from '../lang.ts';
import type { Library } from '../library.ts';
import {
  resourceFiles,
  zActivity,
  type Activity,
  type AgeRange,
  type Catalog,
  type FileRef,
  type Resource,
  type Scene,
  type Template,
} from '../schema/index.ts';
import { newId, nowIso } from '../util/id.ts';
import { readConfig } from './config.ts';
import type { EngineRegistry } from './registry.ts';
import { fittingTheme, sceneOf } from './theme.ts';
import { copyTitle, suggestTitle } from './titles.ts';

export interface CreateActivityInput {
  engine: EngineLogic;
  template?: Template | null;
  /** Pictures to play with. A background among them becomes the scene. */
  resources: readonly Resource[];
  catalog: Catalog;
  /** Language the teacher works in. A plain `title` is stored in this language. */
  lang: Lang;
  /** Replaces the title made from the template and the pictures. */
  title?: string | LocalizedText;
  now: string;
  id: string;
}

/** The pictures that somebody has to choose before a new game of this kind can begin. Many games need none. */
export function slotToFill({ engine, template, catalog }: Pick<CreateActivityInput, 'engine' | 'template' | 'catalog'>): SlotSpec<any> | undefined {
  return slotsIn(engine, engine.createConfig({ resources: [], catalog, preset: template?.preset })).find(({ min }) => min > 0);
}

/** A complete, valid activity made from a few pictures. */
export function createActivity(input: CreateActivityInput): Activity {
  const { engine, template, catalog, resources } = input;
  const pictures = resources.filter((resource) => resource.kind !== 'background');
  const config = engine.createConfig({ resources: pictures, catalog, preset: template?.preset });
  return activityFrom({ ...input, title: input.title || suggestTitle(engine, template, pictures, catalog) }, config);
}

/** Wraps a finished engine configuration into an activity. */
export function activityFrom(input: CreateActivityInput & { title: string | LocalizedText }, config: unknown): Activity {
  const { engine, template, catalog, resources, lang, title, now, id } = input;
  const pictures = resources.filter((resource) => resource.kind !== 'background');
  const complete = engine.schema.safeParse(config);
  return zActivity.parse({
    schema: 1,
    id,
    version: 1,
    engine: { id: engine.id, version: engine.version },
    templateId: template?.id ?? null,
    title: typeof title === 'string' ? { [lang]: title } : title,
    // Offered wherever every picture has a name, and always in the language it was made in.
    languages: LANGS.filter((one) => one === lang || pictures.every((picture) => hasText(picture.name, one))),
    ageRange: sharedAges(pictures.map((picture) => picture.ageRange)),
    scene: fittingScene(resources, catalog),
    config: complete.success ? complete.data : config,
    origin: 'teacher',
    // Children see it when somebody has looked at it.
    status: 'draft',
    createdAt: now,
    updatedAt: now,
  });
}

/** Ages that suit every range. Ranges that contradict each other are joined instead. */
export function sharedAges(ranges: readonly AgeRange[]): AgeRange | undefined {
  if (ranges.length === 0) return undefined;
  const starts = ranges.map(([from]) => from);
  const ends = ranges.map(([, to]) => to);
  const [from, to] = [Math.max(...starts), Math.min(...ends)];
  return from <= to ? [from, to] : [Math.min(...starts), Math.max(...ends)];
}

function fittingScene(resources: readonly Resource[], catalog: Catalog): Scene | undefined {
  const background = resources.find((resource) => resource.kind === 'background');
  const theme = background
    ? catalog.themes.find((one) => one.enabled && one.backgroundId === background.id)
    : fittingTheme(resources, catalog);
  if (theme) return sceneOf(theme);
  return background && { backgroundId: background.id, characterId: null, themeId: null, music: null };
}

/**
 * Every resource an activity needs, scene included. When the configuration cannot
 * be read here, all frozen copies count, because a newer app may still need them.
 */
export function usedResourceIds(activity: Activity, engines: EngineRegistry): string[] {
  const read = readConfig(activity, engines);
  const content = read.ok ? read.engine.resourceIds(read.config) : activity.snapshots.map((resource) => resource.id);
  const { backgroundId, characterId } = activity.scene;
  return [...new Set([...content, backgroundId, characterId])].filter((id) => id !== null);
}

/**
 * Stores a copy of every used resource inside the activity, so that later changes
 * to the library cannot break it. Copies of resources that the library no longer
 * has are kept, and copies that are no longer used are dropped.
 */
export function freezeActivity(activity: Activity, library: Pick<Library, 'resource'>, engines: EngineRegistry): Activity {
  const frozen = new Map(activity.snapshots.map((resource) => [resource.id, resource]));
  const snapshots = usedResourceIds(activity, engines).flatMap((id) => library.resource(id) ?? frozen.get(id) ?? []);
  return { ...activity, snapshots: structuredClone(snapshots) };
}

/** Every file a frozen activity points at, once: recordings, cover, and the files of its pictures. */
export function activityFiles(activity: Activity): FileRef[] {
  const files = [...LANGS.map((lang) => activity.voice[lang]), activity.thumbnail, ...activity.snapshots.flatMap(resourceFiles)];
  const byHash = new Map(files.flatMap((file) => (file ? [[file.hash, file] as const] : [])));
  return [...byHash.values()];
}

/**
 * A teacher's own copy, free to change. It leaves the world of the original, so
 * the path that children follow there stays as it was published.
 */
export function duplicateActivity(activity: Activity, { id = newId('act'), now = nowIso() }: { id?: string; now?: string } = {}): Activity {
  return {
    ...structuredClone(activity),
    id,
    version: 1,
    title: copyTitle(activity.title),
    worldId: null,
    order: 0,
    mastery: false,
    isNew: false,
    origin: 'teacher',
    status: 'draft',
    basedOn: { id: activity.id, version: activity.version },
    createdAt: now,
    updatedAt: now,
  };
}
