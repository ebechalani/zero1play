import type { z } from 'zod';
import { z as zod } from 'zod';
import { zLang, zLocalizedText, type LocalizedText } from '../lang.ts';
import {
  zActivity,
  zAgeRange,
  zAttribute,
  zCategory,
  zCollection,
  zCurriculumNode,
  zDifficultyPresets,
  zId,
  zMission,
  zResource,
  zReward,
  zSequence,
  zSkill,
  zTag,
  zTemplate,
  zTheme,
  zTranslation,
  zWorld,
  type FileRef,
  type Mime,
  type PackSummary,
  type Status,
} from '../schema/index.ts';

/* The contract between the admin portal and a content backend. There are two
   backends: Supabase for production and the local content server for demo mode. */

/** What an administrator edits as a pack. The contents are lists of ids; publishing turns them into files. */
export const zPackItem = zod.object({
  id: zId,
  name: zLocalizedText,
  description: zLocalizedText,
  color: zod.string().max(32).default('#2563EB'),
  /** Resource whose picture is the cover. */
  coverId: zId.nullable().default(null),
  ageRange: zAgeRange.default([3, 8]),
  languages: zod.array(zLang).min(1).default(['en', 'fr', 'ar']),
  season: zod.object({ from: zod.string(), to: zod.string() }).nullish(),
  resourceIds: zod.array(zId).max(5000).default([]),
  activityIds: zod.array(zId).max(2000).default([]),
  sequenceIds: zod.array(zId).max(500).default([]),
  missionIds: zod.array(zId).max(200).default([]),
  order: zod.number().int().default(0),
});
export type PackItem = z.infer<typeof zPackItem>;

/** Level settings of all engines, stored as a single item with the id `presets`. */
export const zDifficultyItem = zod.object({ id: zId, presets: zDifficultyPresets });
export type DifficultyItem = z.infer<typeof zDifficultyItem>;

/** Every kind of content, with its schema. */
export const ITEM_SCHEMAS = {
  resource: zResource,
  activity: zActivity,
  sequence: zSequence,
  mission: zMission,
  pack: zPackItem,
  world: zWorld,
  category: zCategory,
  attribute: zAttribute,
  tag: zTag,
  skill: zSkill,
  theme: zTheme,
  template: zTemplate,
  curriculum: zCurriculumNode,
  reward: zReward,
  collection: zCollection,
  translation: zTranslation,
  difficulty: zDifficultyItem,
} as const;
export type ItemKind = keyof typeof ITEM_SCHEMAS;
export const ITEM_KINDS = Object.keys(ITEM_SCHEMAS) as ItemKind[];
export type ItemData<K extends ItemKind = ItemKind> = z.infer<(typeof ITEM_SCHEMAS)[K]>;

export interface AdminItem<K extends ItemKind = ItemKind> {
  kind: K;
  id: string;
  /** Goes up by one with every save. */
  version: number;
  /** Only `published` items are included in the next release. */
  status: Status;
  /** Part of the core library everybody has. When false, it only ships inside packs that list it. */
  inCore: boolean;
  data: ItemData<K>;
  updatedAt: string;
  updatedBy: string;
}

export interface SaveInput<K extends ItemKind = ItemKind> {
  kind: K;
  id: string;
  data: ItemData<K>;
  status: Status;
  inCore: boolean;
  /** The version this edit started from, or null for a new item. A mismatch is a conflict, not an overwrite. */
  baseVersion: number | null;
}

export interface ItemRevision {
  version: number;
  status: Status;
  savedAt: string;
  savedBy: string;
  data: unknown;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

export type SignInResult = { status: 'ok'; user: AdminUser } | { status: 'code-needed' };

export interface PublishProblem {
  level: 'error' | 'warning';
  message: LocalizedText;
  kind?: ItemKind;
  id?: string;
}

export interface PackChange {
  id: string;
  name: LocalizedText;
  change: 'new' | 'updated' | 'unchanged' | 'removed';
  fromVersion: number | null;
  toVersion: number | null;
  /** Bytes a device that already has the previous release will download. */
  downloadBytes: number;
}

export interface ReleasePreview {
  nextRelease: number;
  packs: PackChange[];
  /** Per kind: how many items were added, changed or removed since the last release. */
  changes: { kind: ItemKind; added: string[]; changed: string[]; removed: string[] }[];
  /** Errors prevent publishing. */
  problems: PublishProblem[];
}

export interface PublishedRelease {
  release: number;
  publishedAt: string;
  publishedBy: string;
  title: LocalizedText;
  notes: LocalizedText;
  packs: PackSummary[];
  /** Set when this release brought back the content of an earlier one. */
  restoredFrom: number | null;
  current: boolean;
}

export interface AuditEntry {
  id: string;
  at: string;
  who: string;
  action: 'sign-in' | 'sign-out' | 'create' | 'update' | 'remove' | 'restore' | 'upload' | 'publish' | 'restore-release' | 'preview';
  kind?: string;
  itemId?: string;
  detail?: string;
}

export interface StorageStats {
  files: number;
  bytes: number;
  byType: Record<string, { files: number; bytes: number }>;
}

/** What administrators can do for the safety of their own account. */
export interface AccountSecurity {
  /** Does signing in need a code from an authenticator app? */
  hasAuthenticator(): Promise<boolean>;
  /** Begins to connect an authenticator app: a picture for its camera, and the same as text to type in. */
  startAuthenticator(): Promise<{ id: string; qrCode: string; secret: string }>;
  /** The first code from the app proves that it works. Only then is it asked for. */
  confirmAuthenticator(id: string, code: string): Promise<void>;
  removeAuthenticator(): Promise<void>;
  changePassword(password: string): Promise<void>;
}

export interface AdminBackend {
  readonly kind: 'demo' | 'supabase';
  /** Not in demo mode, where the accounts are only examples. */
  readonly security?: AccountSecurity;

  currentUser(): Promise<AdminUser | null>;
  signIn(email: string, password: string): Promise<SignInResult>;
  /** Second step when the account uses an authenticator app. */
  submitCode(code: string): Promise<SignInResult>;
  signOut(): Promise<void>;

  /** All items of a kind that are not deleted. */
  list<K extends ItemKind>(kind: K): Promise<AdminItem<K>[]>;
  /** Everything at once, for the first load. */
  listAll(): Promise<AdminItem[]>;
  save<K extends ItemKind>(input: SaveInput<K>): Promise<AdminItem<K>>;
  /** All or nothing. */
  saveMany(inputs: SaveInput[]): Promise<AdminItem[]>;
  /** Deleted items keep their history and can be restored. */
  remove(kind: ItemKind, id: string): Promise<void>;
  removed(): Promise<{ kind: ItemKind; id: string; name: string; removedAt: string }[]>;
  history(kind: ItemKind, id: string): Promise<ItemRevision[]>;
  /** Saves the content of an earlier version as the newest one. Also brings back deleted items. */
  restore(kind: ItemKind, id: string, version: number): Promise<AdminItem>;

  /** Stores a file under its hash. Uploading the same file twice is harmless. */
  uploadFile(bytes: Uint8Array<ArrayBuffer>, mime: Mime, name: string): Promise<FileRef>;
  fileUrl(file: FileRef): string;

  previewRelease(): Promise<ReleasePreview>;
  publish(input: { title: LocalizedText; notes: LocalizedText }): Promise<PublishedRelease>;
  releases(): Promise<PublishedRelease[]>;
  /** Publishes the content of an earlier release again, as a new release. Drafts are not touched. */
  restoreRelease(release: number): Promise<PublishedRelease>;
  /** Makes the current drafts available under a secret channel name for about a day, to try them in the real app. */
  createPreview(): Promise<{ channel: string; expiresAt: string }>;

  audit(limit: number): Promise<AuditEntry[]>;
  storage(): Promise<StorageStats>;
}

export type AdminErrorCode =
  | 'signed-out'
  | 'wrong-credentials'
  | 'too-many-attempts'
  | 'conflict'
  | 'invalid'
  | 'not-found'
  | 'too-large'
  | 'busy'
  | 'offline'
  | 'server';

export class AdminError extends Error {
  readonly code: AdminErrorCode;
  /** For `invalid`: which field, and what is wrong with it. */
  readonly details?: string[];
  constructor(code: AdminErrorCode, message: string, details?: string[]) {
    super(message);
    this.name = 'AdminError';
    this.code = code;
    this.details = details;
  }
}
