import type { LocalizedText } from '../lang.ts';
import type { Activity, InstalledPack, PackManifest, PackSummary, ReleaseManifest, Sequence } from '../schema/index.ts';
import type { StoredBlob, ZeroStorage } from '../storage/types.ts';
import type { Bytes, TrustedKeys } from '../util/hash.ts';
import type { ContentClient } from './client.ts';
import type { ContentError } from './errors.ts';

/** The collection that ships inside the app. */
export interface StarterPack {
  /** The release it was taken from. */
  release: ReleaseManifest;
  summary: PackSummary;
  manifest: PackManifest;
  /** Themed packs that ship inside the app as well, so that a computer without the internet has them too. */
  packs?: readonly { summary: PackSummary; manifest: PackManifest }[];
  /** Is this file part of the app? Such files are never downloaded or stored. */
  hasFile(hash: string): boolean;
  /** Only needed to write a pack that is inside the app into a .zero1pack file. */
  readFile?(hash: string): Promise<StoredBlob | undefined>;
}

export interface ContentManagerOptions {
  storage: ZeroStorage;
  /** Null in an app that only uses what it was shipped with. */
  client: ContentClient | null;
  trustedKeys: TrustedKeys;
  appVersion: string;
  engineVersions: Readonly<Record<string, string>>;
  starter: StarterPack | null;
  /** Another channel than `stable`, to try out content before it is published. */
  channel?: string;
  now?: () => string;
  /**
   * Hashes of files that are needed although no saved document mentions them yet,
   * such as a voice recording in an activity that is still being edited.
   */
  protectedFiles?: () => Iterable<string> | Promise<Iterable<string>>;
  /** Whether another window of the app uses the same storage right now. Nobody here can tell what it needs, so nothing is deleted until it is closed. */
  isShared?: () => Promise<boolean>;
}

/** What a clean-up has deleted. */
export interface Cleaned {
  files: number;
  bytes: number;
  /** Everything had to stay, because the app is open in another window. */
  isShared?: boolean;
}

export interface OfferedPack {
  summary: PackSummary;
  /** Size of the files this device does not have yet. */
  downloadBytes: number;
  /** False when a newer app is needed. */
  compatible: boolean;
  /** What is too old here. Only set when the pack is not compatible. */
  reason?: 'app' | 'engine';
}

/** What the newest release has that this device has not. */
export interface ContentOffer {
  release: number;
  publishedAt: string;
  title: LocalizedText;
  notes: LocalizedText;
  /** Newer versions of installed packs, and installed packs that have lost a file. */
  updates: OfferedPack[];
  /** Packs that are not installed. Seasonal ones only appear during their season. */
  available: OfferedPack[];
  /**
   * Versions that were taken back on this device, by a grown-up or because the app
   * did not start with them. Only install one of these when somebody asks for it.
   */
  rolledBack: OfferedPack[];
}

/** Everything that is being downloaded, or waits to be continued. */
export interface DownloadJob {
  packIds: string[];
  /** After a failure or a restart a download is paused. `resume()` goes on where it stopped. */
  status: 'downloading' | 'paused';
  doneBytes: number;
  /** 0 until the lists of files are known. */
  totalBytes: number;
  doneFiles: number;
  totalFiles: number;
}

/** Never changes. Every change makes a new object, so it fits `useSyncExternalStore`. */
export interface ContentState {
  /** False until `load()` has finished. */
  ready: boolean;
  /** The newest release that any of the installed packs came with. 0 when nothing is installed. */
  release: number;
  /** The core pack first. The list stays the same object until its content changes. */
  installed: InstalledPack[];
  /** The answer of the last successful check. */
  offer: ContentOffer | null;
  job: DownloadJob | null;
  lastCheckedAt: string | null;
  /**
   * What went wrong last, or `rolled-back` after an update was taken back. Being
   * offline during a check does not count.
   */
  error: ContentError | null;
  canRollback: boolean;
}

/** Everything a .zero1pack file consists of. */
export interface PackContents {
  summary: PackSummary;
  manifest: PackManifest;
  /** The manifest exactly as it was published. The signature covers these bytes. */
  manifestBytes: Bytes;
  files: Map<string, StoredBlob>;
}

/** A pack that was read from a .zero1pack file. */
export interface PackFile extends PackContents {
  /** Did the reader of the file accept its signature? It is checked once more here. */
  trusted: boolean;
}

/** `newer-installed`: the device has a newer version, which is never replaced by an older one. */
export type PackFileResult = 'installed' | 'already-installed' | 'newer-installed';

export interface PackDependents {
  activities: Activity[];
  sequences: Sequence[];
}

/** Sizes in bytes of what is stored on the device. Files inside the app itself are not counted. */
export interface StorageReport {
  /** What only this pack uses, with its previous version. Removing the pack frees this much. */
  packs: { id: string; bytes: number }[];
  /** Files used by several packs, and by no saved work. */
  shared: number;
  /** Pictures and recordings in saved activities, lessons and stories, also when a pack has them too. */
  activities: number;
  /** What children have painted. */
  pictures: number;
  /** Unfinished downloads and files that nobody uses any more. */
  other: number;
  total: number;
}

/**
 * Keeps the installed content, and brings it up to date. Rejections are
 * ContentErrors, and after each of them the installed content still works.
 */
export interface ContentManager {
  getState(): ContentState;
  subscribe(listener: () => void): () => void;
  /**
   * Reads what is installed. Never rejects: at worst only the starter pack is
   * there. Takes back an update when the start before this one did not get as far
   * as `confirmHealthy()`.
   */
  load(): Promise<void>;
  /**
   * Call it after every start, as soon as the first screen is there. Until then, an
   * update is on trial. Never rejects either.
   */
  confirmHealthy(): Promise<void>;
  /** Asks the server what is new. Resolves to null when it cannot be reached. */
  check(): Promise<ContentOffer | null>;
  /**
   * Downloads packs of the newest release and puts them into use together.
   * Resolves to true once they are, and to false when somebody paused or cancelled.
   */
  install(packIds: string[]): Promise<boolean>;
  pause(): Promise<void>;
  /** Goes on with everything that is paused. Resolves like `install`. */
  resume(): Promise<boolean>;
  /** Gives up every unfinished download and deletes its files. */
  cancel(): Promise<void>;
  installFromFile(pack: PackFile): Promise<PackFileResult>;
  /** Everything needed to write an installed pack into a .zero1pack file. */
  packFiles(packId: string): Promise<PackContents>;
  /** Saved activities and lessons that lose something when the pack is removed. The activities keep working, thanks to their copies. */
  dependents(packId: string): Promise<PackDependents>;
  /** Does the app itself bring this pack along? Such a pack always stays. */
  isInApp(packId: string): boolean;
  /** Removes a pack and the files nobody else needs. Not for the core pack and others that are inside the app. */
  remove(packId: string): Promise<void>;
  /**
   * Takes back the last update: every pack that came with it returns to its version
   * before. Calling it again takes back the update before that one, if it touched
   * other packs. Resolves to false when there is nothing to come back to.
   */
  rollback(): Promise<boolean>;
  /** A stored file, or undefined. */
  readFile(hash: string): Promise<StoredBlob | undefined>;
  /**
   * Deletes files that nothing on this device needs. Does nothing while a download
   * is running. The best moment is right after the start: files that are stored but
   * not yet mentioned by a saved document have to be named by `protectedFiles`.
   */
  cleanUp(): Promise<Cleaned>;
  /**
   * Deletes these files, except for those that somebody still needs. For work that has just
   * been deleted: what cannot go now, because of another window, goes with a later clean-up.
   */
  forget(hashes: Iterable<string>): Promise<void>;
  storageReport(): Promise<StorageReport>;
}
