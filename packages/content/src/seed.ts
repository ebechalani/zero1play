// The content of the first release, as the items administrators edit in the portal.
import type { EngineRegistry, FileRef, ItemKind, PackItem, Resource, SaveInput } from '@zero1/core';
import { PACKS } from './activities/packs.ts';
import { toActivity, type ActivitySeed, type SeedContext } from './activities/seed.ts';
import { lessons, missions, STORY_ACTIVITIES, toLesson } from './activities/stories.ts';
import { WORLD_ACTIVITIES } from './activities/worlds.ts';
import { CATALOG } from './catalog/index.ts';
import { CORE_RESOURCES, PACK_RESOURCES, toResource, type ResourceSeed } from './resources/index.ts';

export interface SeedSources {
  /** Stored files by name, such as `objects/apple` or `backgrounds/bg-beach`. */
  files: ReadonlyMap<string, FileRef>;
  engines: EngineRegistry;
  now: string;
  /** For demos: a game that cannot be made is told here and left out. Without this, it stops everything. */
  onProblem?(error: unknown): void;
}

export function starterItems({ files, engines, now, onProblem }: SeedSources): SaveInput[] {
  const items: SaveInput[] = [];
  const add = (kind: ItemKind, data: SaveInput['data'], inCore = true) =>
    items.push({ kind, id: data.id, data, status: 'published', inCore, baseVersion: null } as SaveInput);

  // 1. The catalogue. Every list becomes a kind of its own.
  const { worlds, categories, attributes, tags, skills, themes, templates, curriculum, rewards, collections, translations, difficulty } = CATALOG;
  worlds.forEach((data) => add('world', data));
  categories.forEach((data) => add('category', data));
  attributes.forEach((data) => add('attribute', data));
  tags.forEach((data) => add('tag', data));
  skills.forEach((data) => add('skill', data));
  themes.forEach((data) => add('theme', data));
  templates.forEach((data) => add('template', data));
  curriculum.forEach((data) => add('curriculum', data));
  rewards.forEach((data) => add('reward', data));
  collections.forEach((data) => add('collection', data));
  translations.forEach((data) => add('translation', data));
  add('difficulty', { id: 'presets', presets: difficulty });

  // 2. Pictures. Those of a pack stay out of the core library.
  const resources = new Map<string, Resource>();
  const addResources = (seeds: ResourceSeed[], inCore: boolean) => {
    for (const seed of seeds) {
      const resource = toResource(seed, files, now);
      resources.set(resource.id, resource);
      add('resource', resource, inCore);
    }
  };
  addResources(CORE_RESOURCES, true);
  for (const seeds of Object.values(PACK_RESOURCES)) addResources(seeds, false);

  // 3. Activities, lessons and stories.
  const context: SeedContext = { engines, catalog: CATALOG, resource: (id) => resources.get(id), now };
  const addActivities = (seeds: ActivitySeed[], inCore: boolean) =>
    seeds.forEach((seed, order) => {
      try {
        add('activity', toActivity(seed, order, context), inCore);
      } catch (error) {
        if (!onProblem) throw error;
        onProblem(error);
      }
    });
  for (const world of worlds) addActivities(WORLD_ACTIVITIES.filter((seed) => seed.world === world.id), true);
  addActivities(STORY_ACTIVITIES, true);
  lessons(now).forEach((data) => add('sequence', data));
  missions(now).forEach((data) => add('mission', data));

  // 4. The packs.
  PACKS.forEach(({ pack, resources: shared, activities, lesson }, order) => {
    addActivities(activities.map((seed) => ({ ...seed, world: null })), false);
    const activityIds = activities.map((activity) => activity.id);
    add('sequence', toLesson(now, lesson.id, pack.color, lesson.title, lesson.description, activityIds, pack.ageRange), false);
    const own = PACK_RESOURCES[pack.id as keyof typeof PACK_RESOURCES] ?? [];
    add('pack', {
      languages: ['en', 'fr', 'ar'],
      ...pack,
      resourceIds: [...own.map((resource) => resource.id), ...shared],
      activityIds,
      sequenceIds: [lesson.id],
      missionIds: [],
      order,
    } satisfies PackItem);
  });
  return items;
}
