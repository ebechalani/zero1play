import { CORE_PACK_ID, type InstalledPack, type PackSummary, type ReleaseManifest } from '../schema/index.ts';
import { createQueue } from '../storage/queue.ts';
import type { WriteOp } from '../storage/types.ts';
import { sha256, type Bytes } from '../util/hash.ts';
import { nowIso } from '../util/id.ts';
import { describeJob, type Batch } from './batches.ts';
import type { PublishedManifest } from './client.ts';
import { tooOldFor, type AppVersions } from './compat.ts';
import { lookForFiles } from './device-files.ts';
import { readPackManifest } from './documents.ts';
import { toContentError } from './errors.ts';
import { MAX_SETBACKS, NO_CONTENT, type Content, type Step } from './installed.ts';
import { describeOffer } from './offer.ts';
import { saveRegister } from './register.ts';
import { readDevice } from './starting.ts';
import type { ContentManagerOptions, ContentOffer, ContentState } from './types.ts';

/**
 * What the parts of the content manager share: what is installed, what is on its
 * way and what is on offer. Memory is the truth once `load` is done. Every change
 * of it is written first, in one transaction, and only then shown.
 */
export interface Shelf extends Pick<ContentManagerOptions, 'storage' | 'client' | 'trustedKeys' | 'starter' | 'channel' | 'protectedFiles' | 'isShared'> {
  readonly versions: AppVersions;
  /** What is inside the app, seen as installed packs: the collection, and sometimes themed packs. */
  readonly inApp: readonly InstalledPack[];
  now(): string;

  content: Content;
  /** Versions the app went back from when it was started. Offering them again has to wait for the next start. */
  resting: ReadonlySet<string>;
  /** Unfinished downloads. */
  batches: Batch[];
  /** The newest release seen since the app was started. */
  latest: ReleaseManifest | null;
  /** Manifests of the packs in it, by hash. Null when this app cannot read one. */
  manifests: ReadonlyMap<string, PublishedManifest | null>;

  getState(): ContentState;
  subscribe(listener: () => void): () => void;
  show(news: Partial<ContentState>): void;
  /** Shows what is installed now, and compares it with the newest release again. */
  refresh(news?: Partial<ContentState>): Promise<void>;

  load(): Promise<void>;
  /** Runs work that changes what is installed or stored, one piece after the other. Work inside must not call `change` again. */
  change<T>(work: () => Promise<T>): Promise<T>;
  save(ops: WriteOp[]): Promise<void>;
  /** The one moment in which content changes: everything is written, or nothing. */
  take(step: Step, alsoSave?: WriteOp[]): Promise<void>;
  /** For changes that must happen even if they cannot be written now, for example on a full device. They are written with the next one. */
  takeAnyway(step: Step): Promise<void>;

  /** The original bytes of a stored manifest. Checked again, because all other files are found through it. */
  storedManifest(hash: string): Promise<Bytes | undefined>;
  /** The manifest of a pack that is not installed, if it is already on this device. */
  knownManifest(summary: PackSummary): Promise<PublishedManifest | null>;
}

export function createShelf(options: ContentManagerOptions): Shelf {
  const { storage, client, trustedKeys, starter, channel, protectedFiles, isShared, now = nowIso } = options;
  const { blobs } = storage;
  const inOrder = createQueue();
  const listeners = new Set<() => void>();
  let loading: Promise<void> | null = null;
  let unsaved: WriteOp[] = [];
  let shownPacks: Content['packs'] | null = null;
  let state: ContentState = {
    ready: false,
    release: 0,
    installed: [],
    offer: null,
    job: null,
    lastCheckedAt: null,
    error: null,
    canRollback: false,
  };

  async function compare(latest: ReleaseManifest): Promise<ContentOffer> {
    const { packs, setbacks } = shelf.content;
    return describeOffer({
      release: latest,
      packs,
      versions: shelf.versions,
      manifestOf: ({ manifest }) => {
        const known = shelf.manifests.get(manifest.hash);
        return known && known.manifest;
      },
      isMissing: await lookForFiles(blobs, starter),
      isTakenBack: ({ manifest: { hash } }) => shelf.resting.has(hash) || (setbacks[hash] ?? 0) >= MAX_SETBACKS,
      today: new Date(now()),
    });
  }

  const versions = { app: options.appVersion, engines: options.engineVersions };
  const shelf: Shelf = {
    storage,
    client,
    trustedKeys,
    starter,
    channel,
    protectedFiles,
    isShared,
    now,
    versions,
    inApp: starter
      ? [starter, ...(starter.packs ?? []).filter(({ summary }) => !tooOldFor(summary.requires, versions))].map(({ summary, manifest }) => ({
          id: summary.id,
          release: starter.release.release,
          summary,
          manifest,
          source: 'starter',
          installedAt: now(),
        }))
      : [],
    content: NO_CONTENT,
    resting: new Set(),
    batches: [],
    latest: null,
    manifests: new Map(),

    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    show(news) {
      const isNews = (Object.keys(news) as (keyof ContentState)[]).some((key) => !Object.is(state[key], news[key]));
      if (!isNews) return;
      state = { ...state, ...news };
      for (const listener of Array.from(listeners)) {
        try {
          listener();
        } catch (error) {
          // A screen with a problem must not stop an update halfway. The error still shows up in the console.
          queueMicrotask(() => {
            throw error;
          });
        }
      }
    },
    async refresh(news) {
      // The content has changed already at this point. If the comparison fails, there is
      // nothing on offer until the next check.
      const offer = shelf.latest && (await compare(shelf.latest).catch(() => null));
      const { packs, previous } = shelf.content;
      const isCore = ({ id }: InstalledPack) => Number(id === CORE_PACK_ID);
      const installed =
        packs === shownPacks ? state.installed : [...packs.values()].sort((a, b) => isCore(b) - isCore(a) || (a.id < b.id ? -1 : 1));
      shownPacks = packs;
      shelf.show({
        installed,
        release: Math.max(0, ...installed.map((pack) => pack.release)),
        offer,
        job: describeJob(shelf.batches),
        canRollback: previous.size > 0,
        ...news,
      });
    },

    load: () => (loading ??= inOrder('content', () => readDevice(shelf))),
    async change(work) {
      await shelf.load();
      try {
        return await inOrder('content', work);
      } catch (error) {
        throw toContentError(error);
      }
    },
    async save(ops) {
      await storage.atomic([...unsaved, ...ops]);
      unsaved = [];
    },
    async take({ content, ops }, alsoSave = []) {
      await shelf.save([...ops, saveRegister(content), ...alsoSave]);
      shelf.content = content;
    },
    async takeAnyway({ content, ops }) {
      shelf.content = content;
      unsaved = [...unsaved, ...ops, saveRegister(content)];
      await shelf.save([]);
    },

    async storedManifest(hash) {
      const stored = await blobs.get(hash);
      return stored && (await sha256(stored.bytes)) === hash ? stored.bytes : undefined;
    },
    async knownManifest(summary) {
      const { hash } = summary.manifest;
      const known = shelf.manifests.get(hash);
      if (known) return known;
      const bytes = await shelf.storedManifest(hash);
      return bytes ? { manifest: readPackManifest(bytes, summary), bytes } : null;
    },
  };
  return shelf;
}
