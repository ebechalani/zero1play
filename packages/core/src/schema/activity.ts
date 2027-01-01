import { z } from 'zod';
import { zLang, zLocalizedText } from '../lang.ts';
import { zAgeRange, zDifficulty, zFileRef, zId, zStatus, zTimestamp, zVersion } from './common.ts';
import { zResource } from './resource.ts';

export const ENGINE_IDS = [
  'drag-drop',
  'memory',
  'counting',
  'match-words',
  'sorting',
  'pattern',
  'listen-select',
  'robot-grid',
  'line-up',
  'typing',
  'music',
  'pointer',
  'trace',
  'maze',
  'dots',
  'jigsaw',
  'tangram',
  'differences',
  'paint',
  'grid-paint',
  'crane',
  'where',
  'football',
  'balance',
  'codes',
  'order',
  'flight',
  'treasure',
  'circuit',
  'pilot',
  'mix',
  'lab',
  'clock',
  'shop',
  'fractions',
  'sudoku',
  'traffic',
  'tower',
  'scales',
  'share',
  'compare',
  'number-line',
  'lights',
  'map-colors',
  'train',
  'odd-one-out',
  'map',
  'discover',
  'calendar',
  'family',
  'secret-code',
  'quiz',
  'number-hunt',
  'reach',
  'chess',
  'draughts',
  'mill',
  'mancala',
  'last-marble',
  'letters',
  'sums',
  'columns',
] as const;
/** Engines that ship with the app. Stored activities use a plain string, so newer engines never break older apps. */
export type EngineId = (typeof ENGINE_IDS)[number];

export const zScene = z.object({
  /** A resource of kind `background`. Null uses the world's own scene. */
  backgroundId: zId.nullable().default(null),
  /** A resource of kind `character`. Null uses the child's own companion. */
  characterId: zId.nullable().default(null),
  themeId: zId.nullable().default(null),
  music: z.string().max(48).nullable().default(null),
});
export type Scene = z.infer<typeof zScene>;

export const zRules = z.object({
  /** Null uses the number of rounds of the difficulty level. */
  rounds: z.number().int().min(1).max(20).nullable().default(null),
  timeLimitSec: z.number().int().min(10).max(3600).nullable().default(null),
  /** After this many mistakes in a round the answer is shown kindly. Null means unlimited. */
  attemptsPerRound: z.number().int().min(1).max(10).nullable().default(null),
  hints: z.boolean().default(true),
  shuffle: z.boolean().default(true),
  scoring: z.enum(['stars', 'none']).default('stars'),
  /** Share of first-try answers that counts as success. */
  passAccuracy: z.number().min(0).max(1).default(0.6),
});
export type Rules = z.infer<typeof zRules>;

/** What somebody has recorded, per language. */
const zVoice = z.object({ en: zFileRef.optional(), fr: zFileRef.optional(), ar: zFileRef.optional() });

/**
 * A playable activity: which engine, with which content, under which rules.
 * It contains data only, never code.
 */
export const zActivity = z.object({
  schema: z.literal(1),
  id: zId,
  version: z.number().int().min(1),
  engine: z.object({ id: z.string().min(1).max(48), version: zVersion }),
  templateId: zId.nullable().default(null),
  title: zLocalizedText,
  instructions: zLocalizedText.default({}),
  voice: zVoice.default({}),
  /** Optional words of praise and encouragement that replace the built-in ones. */
  feedback: z
    .object({ correct: z.array(zLocalizedText).max(10).default([]), retry: z.array(zLocalizedText).max(10).default([]) })
    .default({ correct: [], retry: [] }),
  languages: z.array(zLang).min(1).default(['en', 'fr', 'ar']),
  worldId: zId.nullable().default(null),
  order: z.number().default(0),
  /** The last, hardest activity of a world. */
  mastery: z.boolean().default(false),
  /** One of the newest games. It carries the sign "New" until a child has played it. */
  isNew: z.boolean().default(false),
  skills: z.array(zId).max(20).default([]),
  objectiveIds: z.array(zId).max(40).default([]),
  ageRange: zAgeRange.default([3, 8]),
  difficulty: zDifficulty.default(1),
  /** Lets the app raise or lower the level to suit the child. */
  adaptive: z.boolean().default(true),
  scene: zScene.default({ backgroundId: null, characterId: null, themeId: null, music: null }),
  rules: zRules.default({
    rounds: null,
    timeLimitSec: null,
    attemptsPerRound: null,
    hints: true,
    shuffle: true,
    scoring: 'stars',
    passAccuracy: 0.6,
  }),
  /** A present for whoever finishes it for the first time: the id of a reward in the catalogue. */
  rewardId: zId.nullish(),
  /** Engine-specific content. Validated by the engine's own schema. */
  config: z.record(z.string(), z.unknown()),
  /**
   * Copies of the resources this activity uses, frozen when it was saved. They
   * keep a teacher's work intact when the library changes or a pack is removed.
   * Activities inside packs leave this empty and use the pack's own resources.
   */
  snapshots: z.array(zResource).max(400).default([]),
  origin: z.enum(['zero1', 'teacher', 'imported']).default('zero1'),
  basedOn: z.object({ id: zId, version: z.number().int() }).nullable().default(null),
  thumbnail: zFileRef.nullable().default(null),
  status: zStatus.default('published'),
  createdAt: zTimestamp,
  updatedAt: zTimestamp,
});
export type Activity = z.infer<typeof zActivity>;

/** An ordered lesson made of activities. */
export const zSequence = z.object({
  schema: z.literal(1),
  id: zId,
  version: z.number().int().min(1),
  title: zLocalizedText,
  description: zLocalizedText.default({}),
  steps: z.array(z.object({ activityId: zId, note: zLocalizedText.optional() })).max(60),
  ageRange: zAgeRange.default([3, 8]),
  cover: zFileRef.nullable().default(null),
  color: z.string().max(32).default('#2563EB'),
  origin: z.enum(['zero1', 'teacher', 'imported']).default('zero1'),
  status: zStatus.default('published'),
  createdAt: zTimestamp,
  updatedAt: zTimestamp,
});
export type Sequence = z.infer<typeof zSequence>;

const zDialogueLine = z.object({
  /** `zero`, `one` or a character resource id. */
  speaker: zId,
  text: zLocalizedText,
  expression: z.string().max(24).default('explaining'),
  voice: zVoice.default({}),
});

/** A story that links activities, with paths that depend on how the child did. */
export const zMission = z.object({
  schema: z.literal(1),
  id: zId,
  version: z.number().int().min(1),
  title: zLocalizedText,
  description: zLocalizedText.default({}),
  worldId: zId.nullable().default(null),
  ageRange: zAgeRange.default([4, 9]),
  cover: zFileRef.nullable().default(null),
  startId: zId,
  scenes: z
    .array(
      z.discriminatedUnion('type', [
        z.object({
          id: zId,
          type: z.literal('dialogue'),
          backgroundId: zId.nullable().default(null),
          /** Resource shown centre stage, such as the broken spaceship. */
          propId: zId.nullable().default(null),
          lines: z.array(zDialogueLine).min(1).max(20),
          next: zId.nullable(),
        }),
        z.object({
          id: zId,
          type: z.literal('activity'),
          activityId: zId,
          next: zId.nullable(),
          /** Taken instead of `next` when the child found the activity hard. */
          nextIfHard: zId.nullable().default(null),
        }),
        z.object({
          id: zId,
          type: z.literal('ending'),
          backgroundId: zId.nullable().default(null),
          propId: zId.nullable().default(null),
          text: zLocalizedText,
          voice: zVoice.default({}),
          rewardId: zId.nullable().default(null),
        }),
      ]),
    )
    .min(1)
    .max(60),
  /** Copies of the pictures that the scenes show, as in activities. Stories inside packs leave this empty. */
  snapshots: z.array(zResource).max(400).default([]),
  origin: z.enum(['zero1', 'teacher', 'imported']).default('zero1'),
  status: zStatus.default('published'),
  createdAt: zTimestamp,
  updatedAt: zTimestamp,
});
export type Mission = z.infer<typeof zMission>;
export type MissionScene = Mission['scenes'][number];
