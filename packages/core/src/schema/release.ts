import { z } from 'zod';
import { zLang, zLocalizedText } from '../lang.ts';
import { zActivity, zMission, zSequence } from './activity.ts';
import { zCatalog } from './catalog.ts';
import { zAgeRange, zFileRef, zHash, zId, zTimestamp, zVersion } from './common.ts';
import { zResource } from './resource.ts';

/** The pack every installation has. It carries the shared library and the catalogue. */
export const CORE_PACK_ID = 'zero1-core';

export const zRequirements = z.object({
  /** Oldest app version that can use this content. */
  app: zVersion.default('0.1.0'),
  /** Oldest version of each engine the activities were made for. */
  engines: z.record(z.string(), zVersion).default({}),
});
export type Requirements = z.infer<typeof zRequirements>;

export const zSignature = z.object({
  keyId: z.string().max(64),
  /** ECDSA P-256 with SHA-256, base64url, IEEE P1363 encoding. */
  value: z.string().max(200),
});
export type Signature = z.infer<typeof zSignature>;

/** The complete, self-contained content of a pack at one version. Immutable once published. */
export const zPackManifest = z.object({
  schema: z.literal(1),
  id: zId,
  version: z.number().int().min(1),
  type: z.enum(['core', 'themed']),
  name: zLocalizedText,
  description: zLocalizedText,
  color: z.string().max(32).default('#2563EB'),
  cover: zFileRef.nullable().default(null),
  ageRange: zAgeRange.default([3, 12]),
  languages: z.array(zLang).default(['en', 'fr', 'ar']),
  /** Only offered between these month-days, when set. */
  season: z.object({ from: z.string(), to: z.string() }).nullish(),
  requires: zRequirements,
  resources: z.array(zResource).max(20000),
  activities: z.array(zActivity).max(5000),
  sequences: z.array(zSequence).max(1000).default([]),
  missions: z.array(zMission).max(500).default([]),
  printables: z.array(z.object({ id: zId, title: zLocalizedText, activityId: zId })).max(500).default([]),
  /** Only in the core pack. */
  catalog: zCatalog.nullable().default(null),
  /** Every file the pack needs, once. */
  files: z.array(zFileRef).max(60000),
});
export type PackManifest = z.infer<typeof zPackManifest>;

/** What the pack library shows before a pack is downloaded. */
export const zPackSummary = z.object({
  id: zId,
  version: z.number().int().min(1),
  type: z.enum(['core', 'themed']),
  name: zLocalizedText,
  description: zLocalizedText,
  color: z.string().max(32).default('#2563EB'),
  cover: zFileRef.nullable().default(null),
  ageRange: zAgeRange,
  languages: z.array(zLang),
  season: z.object({ from: z.string(), to: z.string() }).nullish(),
  requires: zRequirements,
  counts: z.object({
    resources: z.number().int(),
    activities: z.number().int(),
    sequences: z.number().int(),
    missions: z.number().int(),
    printables: z.number().int(),
  }),
  /** Size of everything in the pack, before subtracting what the device already has. */
  bytes: z.number().int(),
  /** The pack manifest file, stored like any other file under its hash. */
  manifest: z.object({ hash: zHash, bytes: z.number().int() }),
  /** Signature of `packSigningPayload(...)`, so packs can also travel on a USB drive. */
  signature: zSignature.nullable().default(null),
});
export type PackSummary = z.infer<typeof zPackSummary>;

export const zReleaseManifest = z.object({
  schema: z.literal(1),
  release: z.number().int().min(1),
  publishedAt: zTimestamp,
  title: zLocalizedText.default({}),
  notes: zLocalizedText.default({}),
  packs: z.array(zPackSummary).max(2000),
});
export type ReleaseManifest = z.infer<typeof zReleaseManifest>;

/** The only file that changes in place: it points at the newest release. */
export const zChannel = z.object({
  schema: z.literal(1),
  channel: z.string().max(48),
  release: z.number().int().min(1),
  publishedAt: zTimestamp,
  manifest: z.object({ hash: zHash, bytes: z.number().int() }),
  signature: zSignature.nullable(),
});
export type Channel = z.infer<typeof zChannel>;

/** Text that is signed for a release. Contains the hash, so it covers everything below it. */
export function releaseSigningPayload(channel: Pick<Channel, 'channel' | 'release' | 'manifest'>): string {
  return `zero1.release|${channel.channel}|${channel.release}|${channel.manifest.hash}`;
}
/** Text that is signed for a single pack, used when it travels as a .zero1pack file. */
export function packSigningPayload(pack: { id: string; version: number; manifest: { hash: string } }): string {
  return `zero1.pack|${pack.id}|${pack.version}|${pack.manifest.hash}`;
}

/** Paths below the content base URL. Files never change, so they can be cached forever. */
export const contentPaths = {
  channel: (name = 'stable') => `channels/${name}.json`,
  file: (hash: string) => `files/${hash}`,
};
