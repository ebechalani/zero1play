import { z } from 'zod';
import { zLang, zLocalizedText } from '../lang.ts';
import { zActivity } from './activity.ts';
import { zDifficulty, zHash, zId, zTimestamp } from './common.ts';
import { zPackManifest, zPackSummary } from './release.ts';

/* Everything in this file stays on the device. */

export const zRoomItem = z.object({
  /** Unique per placed item. */
  id: zId,
  rewardId: zId,
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  scale: z.number().min(0.4).max(2).default(1),
  flip: z.boolean().default(false),
});
export type RoomItem = z.infer<typeof zRoomItem>;

export const zProfile = z.object({
  id: zId,
  /** A first name or nickname. Nothing else about the child is asked for or stored. */
  name: z.string().max(24),
  guest: z.boolean().default(false),
  avatar: z.object({ id: z.string().max(48), color: z.string().max(32), accessory: z.string().max(64).nullable().default(null) }),
  /** `zero`, `one` or the id of a character resource. */
  companion: zId.default('zero'),
  age: z.number().int().min(3).max(12).nullable().default(null),
  lang: zLang.nullable().default(null),
  /** `auto` lets the app adapt; a number is the grown-up's choice and always wins. */
  level: z.union([z.literal('auto'), zDifficulty]).default('auto'),
  /** The level that the child has chosen last in games where nothing can be right or wrong, by activity. */
  freeLevels: z.record(z.string(), zDifficulty).optional(),
  rewards: z
    .array(
      z.object({
        id: zId,
        earnedAt: zTimestamp,
        seen: z.boolean().default(false),
        /** Unwrapped at the end of the game or story that brought it. Then the room does not celebrate it once more. */
        opened: z.literal(true).optional(),
        /** A present of one activity or story. Then the description of the reward does not tell how it was earned. */
        gift: z.literal(true).optional(),
      }),
    )
    .default([]),
  /** Whoever has the certificate of a world keeps it, whatever becomes of the games of that world. */
  certificates: z.array(z.object({ worldId: zId, earnedAt: zTimestamp })).default([]),
  surprises: z.array(zId).default([]),
  room: z
    .object({ wallpaper: z.string().max(64).default('sky'), items: z.array(zRoomItem).max(80).default([]) })
    .default({ wallpaper: 'sky', items: [] }),
  createdAt: zTimestamp,
  lastPlayedAt: zTimestamp,
});
export type Profile = z.infer<typeof zProfile>;

/** One finished (or abandoned) play of an activity. */
export const zAttempt = z.object({
  id: zId,
  profileId: zId,
  activityId: zId,
  activityVersion: z.number().int(),
  engineId: z.string(),
  worldId: zId.nullable(),
  skills: z.array(zId),
  difficulty: zDifficulty,
  startedAt: zTimestamp,
  finishedAt: zTimestamp,
  durationMs: z.number().nonnegative(),
  completed: z.boolean(),
  rounds: z.number().int(),
  /** Answers that were right the first time, out of `questions`. */
  firstTry: z.number().int(),
  questions: z.number().int(),
  mistakes: z.number().int(),
  hints: z.number().int(),
  accuracy: z.number().min(0).max(1),
  stars: z.number().int().min(0).max(3),
  /** Resources the child found hard, for revision. */
  missed: z.array(zId).default([]),
});
export type Attempt = z.infer<typeof zAttempt>;

/** Lets a child continue where they stopped. */
export const zSavedSession = z.object({
  /** `${profileId}:${activityId}` */
  id: z.string(),
  profileId: zId,
  activityId: zId,
  activityVersion: z.number().int(),
  seed: z.number().int(),
  difficulty: zDifficulty,
  roundIndex: z.number().int(),
  startedAt: zTimestamp,
  updatedAt: zTimestamp,
  elapsedMs: z.number(),
  firstTry: z.number().int(),
  questions: z.number().int(),
  mistakes: z.number().int(),
  hints: z.number().int(),
  missed: z.array(zId),
});
export type SavedSession = z.infer<typeof zSavedSession>;

/** What a finished painting can be stored as. */
export const PICTURE_TYPES = ['image/png', 'image/webp', 'image/svg+xml'] as const;

/** A picture that a child has painted, in the album of that child. Its file is stored by its hash, like all others. */
export const zAlbumPicture = z.object({
  id: zId,
  profileId: zId,
  /** The game it was painted in. */
  activityId: zId,
  /** The day it was painted, as far as the device knows. */
  at: zTimestamp,
  /** Newer pictures have a larger number. The day does not tell, because a clock can be wrong and is put right later. */
  order: z.number(),
  hash: zHash,
  mime: z.enum(PICTURE_TYPES),
  /** The size of the file, so that it can be handed on like any other. */
  bytes: z.number().int().nonnegative(),
  width: z.number().positive(),
  height: z.number().positive(),
});
export type AlbumPicture = z.infer<typeof zAlbumPicture>;
/** A picture that has just been finished, on its way into the album. */
export type KeptPicture = Pick<AlbumPicture, 'mime' | 'width' | 'height'> & { bytes: Uint8Array<ArrayBuffer> };

/** An earlier state of a teacher activity, kept so work can be restored. */
export const zActivityRevision = z.object({
  id: z.string(),
  activityId: zId,
  savedAt: zTimestamp,
  label: z.string().max(80).default(''),
  activity: zActivity,
});
export type ActivityRevision = z.infer<typeof zActivityRevision>;

export const zInstalledPack = z.object({
  /** The pack id. */
  id: zId,
  release: z.number().int(),
  summary: zPackSummary,
  manifest: zPackManifest,
  source: z.enum(['starter', 'online', 'usb']),
  installedAt: zTimestamp,
});
export type InstalledPack = z.infer<typeof zInstalledPack>;

/** Names and facts a teacher added on this device. The shared library is never modified. */
export const zResourceNote = z.object({
  /** The resource id. */
  id: zId,
  name: zLocalizedText.optional(),
  attributes: z.record(z.string(), z.string()).default({}),
  favorite: z.boolean().default(false),
  usedAt: zTimestamp.nullable().default(null),
});
export type ResourceNote = z.infer<typeof zResourceNote>;

/** A teacher's own set of pictures. */
export const zLocalCollection = z.object({
  id: zId,
  name: z.string().max(60),
  color: z.string().max(32).default('#14B8A6'),
  resourceIds: z.array(zId).max(400),
  updatedAt: zTimestamp,
});
export type LocalCollection = z.infer<typeof zLocalCollection>;
