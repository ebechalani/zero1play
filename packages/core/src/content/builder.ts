import type { LocalizedText } from '../lang.ts';
import {
  packSigningPayload,
  releaseSigningPayload,
  zChannel,
  zPackManifest,
  zReleaseManifest,
  type Activity,
  type Catalog,
  type Channel,
  type FileRef,
  type PackManifest,
  type PackSummary,
  type ReleaseManifest,
  type Signature,
} from '../schema/index.ts';
import { sha256, signText, type Bytes } from '../util/hash.ts';
import { compareVersions } from '../util/semver.ts';
import { collectFiles, sumBytes } from './files.ts';
import { stableBytes } from './stable-json.ts';

/**
 * A pack before it is published: a manifest without the parts that publishing
 * works out, which are the version, the files and the engines it needs. The
 * manifest of an earlier release is a valid draft too. That is how old content is
 * brought back.
 */
export type PackDraft = Omit<PackManifest, 'version' | 'files' | 'requires'> & { requires?: { app?: string } };

export interface BuildReleaseInput {
  /** Every pack of the new release. The app lists them in this order. */
  packs: PackDraft[];
  /** The newest release so far, or null for the very first one. */
  previous: { release: ReleaseManifest } | null;
  title: LocalizedText;
  notes: LocalizedText;
  /** ISO 8601 time of publishing. */
  now: string;
  channel?: string;
}

export interface GeneratedFile {
  hash: string;
  bytes: Bytes;
  mime: 'application/json';
}

export interface BuiltRelease {
  release: ReleaseManifest;
  /** Without a signature until `signRelease`. Has to be stored last, when everything it leads to is in place. */
  channel: Channel;
  /** The manifest of each pack, in the order of the drafts. */
  manifests: PackManifest[];
  /** The same manifests and that of the release, ready to be stored under their hash. */
  files: GeneratedFile[];
  /** Every picture and sound of the release. The apps expect to find them next to the manifests. */
  referencedFiles: FileRef[];
}

/**
 * Turns drafts into a release. Pure: it stores nothing and asks nobody for the time.
 * A pack whose content is the same as before keeps its version, hash and signature.
 */
export async function buildRelease({ packs, previous, title, notes, now, channel = 'stable' }: BuildReleaseInput): Promise<BuiltRelease> {
  assertUnique(packs, 'packs');
  const earlier = new Map(previous?.release.packs.map((pack) => [pack.id, pack]));
  const built = await Promise.all(packs.map((draft) => buildPack(draft, earlier.get(draft.id))));
  const release = zReleaseManifest.parse({
    schema: 1,
    release: (previous?.release.release ?? 0) + 1,
    publishedAt: now,
    title,
    notes,
    packs: built.map((pack) => pack.summary),
  });
  const manifests = built.map((pack) => pack.manifest);
  const file = await jsonFile(release);
  return {
    release,
    channel: zChannel.parse({ schema: 1, channel, release: release.release, publishedAt: now, manifest: pointTo(file), signature: null }),
    manifests,
    files: [...built.map((pack) => pack.file), file],
    referencedFiles: [...collectFiles(manifests).values()],
  };
}

/** Signs the packs and then the channel, because the release contains the signatures of its packs. */
export async function signRelease(built: BuiltRelease, privateKey: JsonWebKey, keyId: string): Promise<BuiltRelease> {
  const sign = async (text: string): Promise<Signature> => ({ keyId, value: await signText(text, privateKey) });
  const packs = await Promise.all(
    built.release.packs.map(async (pack) =>
      // Unchanged packs are signed already, unless the key has been replaced since.
      pack.signature?.keyId === keyId ? pack : { ...pack, signature: await sign(packSigningPayload(pack)) },
    ),
  );
  const release = { ...built.release, packs };
  const file = await jsonFile(release);
  const channel = { ...built.channel, manifest: pointTo(file) };
  return {
    ...built,
    release,
    channel: { ...channel, signature: await sign(releaseSigningPayload(channel)) },
    files: [...built.files.filter(({ hash }) => hash !== built.channel.manifest.hash), file],
  };
}

/** What the pack library shows about a pack, taken from its manifest. */
export function summarizePack(manifest: PackManifest, file: PackSummary['manifest'], signature: Signature | null): PackSummary {
  const { id, version, type, name, description, color, cover, ageRange, languages, season, requires } = manifest;
  const about = { id, version, type, name, description, color, cover, ageRange, languages, season, requires };
  return {
    ...about,
    counts: {
      resources: manifest.resources.length,
      activities: manifest.activities.length,
      sequences: manifest.sequences.length,
      missions: manifest.missions.length,
      printables: manifest.printables.length,
    },
    bytes: sumBytes(manifest.files),
    manifest: file,
    signature,
  };
}

async function buildPack(draft: PackDraft, previous?: PackSummary) {
  const content = completeDraft(draft);
  const withVersion = async (version: number, signature: Signature | null) => {
    const manifest: PackManifest = { ...content, version };
    const file = await jsonFile(manifest);
    return { manifest, file, summary: summarizePack(manifest, pointTo(file), signature) };
  };
  if (!previous) return withVersion(1, null);
  // The version is part of the hash. If the old version gives the old hash, nothing has changed.
  const same = await withVersion(previous.version, previous.signature);
  return same.file.hash === previous.manifest.hash ? same : withVersion(previous.version + 1, null);
}

/** Checks the draft, drops what does not belong into a public file, and adds what can be worked out. */
function completeDraft(draft: PackDraft): PackManifest {
  const parsed = zPackManifest.safeParse({ ...draft, version: 1, files: [], requires: { app: draft.requires?.app } });
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    throw new Error(`The pack "${draft.id}" is not valid. ${issue.path.join('.')}: ${issue.message}`, { cause: parsed.error });
  }
  const pack = parsed.data;
  const content: PackManifest = {
    ...pack,
    requires: { ...pack.requires, engines: newestEngines(pack.activities) },
    resources: inOrder(pack.resources, 'resources'),
    activities: inOrder(pack.activities, 'activities'),
    sequences: inOrder(pack.sequences, 'sequences'),
    missions: inOrder(pack.missions, 'missions'),
    printables: inOrder(pack.printables, 'printables'),
    catalog: pack.catalog && sortCatalog(pack.catalog),
  };
  const files = [...collectFiles(content).values()].map(({ hash, mime, bytes }) => ({ hash, mime, bytes }));
  return { ...content, files: files.sort((a, b) => (a.hash < b.hash ? -1 : 1)) };
}

/** An app can play the pack when each of its engines is at least as new as the newest activity made for it. */
function newestEngines(activities: Activity[]): Record<string, string> {
  const engines: Record<string, string> = {};
  for (const { engine } of activities) {
    const known = engines[engine.id];
    if (!known || compareVersions(engine.version, known) > 0) engines[engine.id] = engine.version;
  }
  return engines;
}

/** Databases return rows in any order. That alone must not make a new version. */
function inOrder<T extends { id: string; order?: number }>(items: T[], what: string): T[] {
  assertUnique(items, what);
  return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.id < b.id ? -1 : 1));
}

function sortCatalog(catalog: Catalog): Catalog {
  const lists = Object.entries(catalog).map(([name, list]) => [name, Array.isArray(list) ? inOrder<{ id: string }>(list, name) : list]);
  return Object.fromEntries(lists) as Catalog;
}

function assertUnique(items: { id: string }[], what: string): void {
  const seen = new Set<string>();
  for (const { id } of items) {
    if (seen.has(id)) throw new Error(`Two ${what} have the id "${id}"`);
    seen.add(id);
  }
}

async function jsonFile(content: unknown): Promise<GeneratedFile> {
  const bytes = stableBytes(content);
  return { hash: await sha256(bytes), bytes, mime: 'application/json' };
}

const pointTo = (file: GeneratedFile) => ({ hash: file.hash, bytes: file.bytes.byteLength });
