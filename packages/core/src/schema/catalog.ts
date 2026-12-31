import { z } from 'zod';
import { zLocalizedText } from '../lang.ts';
import { zDifficulty, zFileRef, zId, zPalette } from './common.ts';

/** Built-in world ids. The app ships original island artwork for each of them. */
export const WORLD_IDS = [
  'computer-island',
  'number-kingdom',
  'letter-forest',
  'logic-lab',
  'code-planet',
  'science-valley',
  'creative-studio',
  'discovery-world',
  'life-city',
  'robotics-factory',
  'digital-heroes',
  'game-garden',
  'my-classroom',
] as const;
export type WorldId = (typeof WORLD_IDS)[number];

export const zWorld = z.object({
  id: zId,
  name: zLocalizedText,
  /** What a child does here, in a few words. */
  tagline: zLocalizedText,
  order: z.number().int(),
  palette: zPalette,
  /** Background resource used when exploring the world. */
  backgroundId: zId.nullable(),
  /** Picture for worlds created by an administrator. Built-in worlds use the app's own art. */
  image: zFileRef.nullish(),
  music: z.string().max(48).nullable().default(null),
  enabled: z.boolean().default(true),
  /** Small discoveries hidden in the scene. x and y are fractions of the scene. */
  surprises: z
    .array(z.object({ id: zId, x: z.number().min(0).max(1), y: z.number().min(0).max(1), resourceId: zId, fact: zLocalizedText }))
    .max(12)
    .default([]),
});
export type World = z.infer<typeof zWorld>;

export const zCategory = z.object({
  id: zId,
  name: zLocalizedText,
  order: z.number().int().default(0),
  color: z.string().max(32).default('#2563EB'),
  /** Resource whose picture represents the category. */
  coverId: zId.nullish(),
  subcategories: z.array(z.object({ id: zId, name: zLocalizedText })).default([]),
});
export type Category = z.infer<typeof zCategory>;

/** A fact that resources can carry, and that sorting games can turn into baskets. */
export const zAttribute = z.object({
  id: zId,
  name: zLocalizedText,
  /** Question asked when children sort by it: "Where do they live?" */
  question: zLocalizedText,
  values: z.array(z.object({ id: zId, name: zLocalizedText, color: z.string().max(32).optional(), iconId: zId.nullish() })),
});
export type Attribute = z.infer<typeof zAttribute>;

/** What a word that describes pictures is called in the other languages: "weather", "météo", "طقس". */
export const zTag = z.object({ id: zId, name: zLocalizedText });
export type Tag = z.infer<typeof zTag>;

export const zSkill = z.object({ id: zId, name: zLocalizedText, worldId: zId.nullish() });
export type Skill = z.infer<typeof zSkill>;

/** A look that can be applied to any activity without touching its learning goal. */
export const zTheme = z.object({
  id: zId,
  name: zLocalizedText,
  palette: zPalette,
  backgroundId: zId,
  characterId: zId.nullable().default(null),
  /** Things to count, pair or order when the activity's own pictures are only decoration. */
  objectIds: z.array(zId).max(40).default([]),
  /** Pattern drawn on card backs and baskets. */
  pattern: z.enum(['rings', 'waves', 'stars', 'leaves', 'bolts', 'bricks', 'snow', 'dots']).default('rings'),
  music: z.string().max(48).nullable().default(null),
  enabled: z.boolean().default(true),
});
export type Theme = z.infer<typeof zTheme>;

/** The shelves of the gallery where teachers choose a kind of game. */
export const TEMPLATE_GROUPS = ['matching', 'math', 'language', 'logic', 'strategy', 'science', 'creative', 'coding', 'digital'] as const;

/** What the teacher picks in step one: an engine plus a head start. */
export const zTemplate = z.object({
  id: zId,
  engineId: z.string().min(1).max(48),
  name: zLocalizedText,
  description: zLocalizedText,
  group: z.enum(TEMPLATE_GROUPS),
  /** Merged over the engine's default configuration. */
  preset: z.record(z.string(), z.unknown()).default({}),
  enabled: z.boolean().default(true),
  order: z.number().int().default(0),
});
export type Template = z.infer<typeof zTemplate>;

export const CURRICULUM_LEVELS = ['curriculum', 'grade', 'term', 'unit', 'lesson', 'objective', 'competency'] as const;
export const zCurriculumNode = z.object({
  id: zId,
  parentId: zId.nullable(),
  level: z.enum(CURRICULUM_LEVELS),
  title: zLocalizedText,
  notes: zLocalizedText.optional(),
  order: z.number().int().default(0),
  /** True for placeholder content that is not the official Zero1 Education curriculum. */
  sample: z.boolean().default(false),
});
export type CurriculumNode = z.infer<typeof zCurriculumNode>;

export const zRewardRule = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('welcome') }),
  z.object({ kind: z.literal('stars'), count: z.number().int().min(1) }),
  z.object({ kind: z.literal('activities'), count: z.number().int().min(1), worldId: zId.nullish(), engineId: z.string().nullish() }),
  z.object({ kind: z.literal('worlds'), count: z.number().int().min(1) }),
  z.object({ kind: z.literal('mastery'), worldId: zId.nullish(), count: z.number().int().min(1).default(1) }),
  /** Doing better than last time in the same activity. */
  z.object({ kind: z.literal('improvement'), count: z.number().int().min(1) }),
  /** Finishing something that was hard: mistakes made, and completed anyway. */
  z.object({ kind: z.literal('perseverance'), count: z.number().int().min(1) }),
  z.object({ kind: z.literal('surprises'), count: z.number().int().min(1) }),
  z.object({ kind: z.literal('mission'), missionId: zId }),
]);
export type RewardRule = z.infer<typeof zRewardRule>;

export const REWARD_TYPES = ['badge', 'trophy', 'furniture', 'plant', 'pet', 'decoration', 'invention', 'wallpaper', 'accessory'] as const;
export const zReward = z.object({
  id: zId,
  type: z.enum(REWARD_TYPES),
  name: zLocalizedText,
  /** How it was earned, told to the child. */
  description: zLocalizedText,
  rule: zRewardRule,
  /** Key of a drawing that ships with the app. */
  art: z.string().max(64).nullish(),
  image: zFileRef.nullish(),
  order: z.number().int().default(0),
  enabled: z.boolean().default(true),
});
export type Reward = z.infer<typeof zReward>;

/** A named set of resources, optionally limited to a season. */
export const zCollection = z.object({
  id: zId,
  name: zLocalizedText,
  resourceIds: z.array(zId).max(1000),
  color: z.string().max(32).default('#2563EB'),
  season: z.object({ from: z.string().regex(/^\d{2}-\d{2}$/), to: z.string().regex(/^\d{2}-\d{2}$/) }).nullish(),
});
export type Collection = z.infer<typeof zCollection>;

/** Replaces a built-in interface text without shipping a new app. */
export const zTranslation = z.object({ id: zId, text: zLocalizedText });
export type Translation = z.infer<typeof zTranslation>;

/** Per-engine level settings, for example `{ memory: { 1: { pairs: 3 } } }`. */
export const zDifficultyPresets = z.record(
  z.string(),
  z.object({
    1: z.record(z.string(), z.unknown()).optional(),
    2: z.record(z.string(), z.unknown()).optional(),
    3: z.record(z.string(), z.unknown()).optional(),
  }),
);
export type DifficultyPresets = z.infer<typeof zDifficultyPresets>;

/** Everything that gives the library its structure. Travels in the core pack. */
export const zCatalog = z.object({
  worlds: z.array(zWorld).default([]),
  categories: z.array(zCategory).default([]),
  attributes: z.array(zAttribute).default([]),
  tags: z.array(zTag).default([]),
  skills: z.array(zSkill).default([]),
  themes: z.array(zTheme).default([]),
  templates: z.array(zTemplate).default([]),
  curriculum: z.array(zCurriculumNode).default([]),
  rewards: z.array(zReward).default([]),
  collections: z.array(zCollection).default([]),
  translations: z.array(zTranslation).default([]),
  difficulty: zDifficultyPresets.default({}),
});
export type Catalog = z.infer<typeof zCatalog>;
export const EMPTY_CATALOG: Catalog = zCatalog.parse({});

export { zDifficulty };
