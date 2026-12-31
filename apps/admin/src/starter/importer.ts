import { AdminError, type FileRef, type SaveInput } from '@zero1/core';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Workspace } from '../app/workspace.ts';
import { filesOf, keyOf, readCollection, readCollectionFile } from './collection.ts';

/** What is saved together. An interruption costs one portion at most, and all files that arrived are kept. */
const PORTION = { items: 200, files: 24 };
const UPLOADS_AT_ONCE = 4;
/** A file takes about as long as this many items. Keeps the pace of the progress bar honest. */
const FILE_WEIGHT = 10;
/** Pauses before something is tried again when the connection breaks. */
const RETRY_DELAYS_MS = [1_000, 3_000, 9_000];

export interface StarterState {
  /**
   * `unknown` before anybody has looked, `none` when this portal comes without the collection,
   * `complete` when the library has all of it.
   */
  phase: 'unknown' | 'none' | 'incomplete' | 'running' | 'stopping' | 'complete';
  collection: readonly SaveInput[];
  /** What the library does not have. Things that somebody deleted are not missed. */
  missing: readonly SaveInput[];
  /** How much of the collection is there, files included. 0 to 1. */
  share: number;
  /** Why it stopped by itself. */
  error: unknown;
  /** True once this visit has added something. */
  hasAdded: boolean;
}

export interface StarterImport extends StoreApi<StarterState> {
  /** Compares the collection with the library. */
  look(): Promise<void>;
  /** Adds what is missing. Starting again after an interruption goes on where it stopped. */
  start(): Promise<void>;
  /** Finishes the portion at hand and then stops. */
  stop(): void;
}

export interface StarterSources {
  readCollection(): Promise<SaveInput[] | null>;
  readFile(file: FileRef): Promise<Uint8Array<ArrayBuffer>>;
  wait(ms: number): Promise<void>;
}
const SOURCES: StarterSources = { readCollection, readFile: readCollectionFile, wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) };

export function createStarterImport(workspace: Workspace, { readCollection: read, readFile, wait }: StarterSources = SOURCES): StarterImport {
  const store = createStore<StarterState>(() => ({ phase: 'unknown', collection: [], missing: [], share: 0, error: null, hasAdded: false }));
  const { getState, setState } = store;
  const uploaded = new Set<string>();
  const files = new Map<SaveInput, FileRef[]>();
  let removed: ReadonlySet<string> = new Set();
  let whole = 1;

  const filesFor = (items: readonly SaveInput[]) => [...new Map(items.flatMap((item) => files.get(item) ?? []).map((file) => [file.hash, file])).values()];
  const waitingFiles = (items: readonly SaveInput[]) => filesFor(items).filter((file) => !uploaded.has(file.hash));
  const measure = () => {
    const { collection } = getState();
    const missing = collection.filter((item) => !workspace.item(item.kind, item.id) && !removed.has(keyOf(item)));
    const work = missing.length + FILE_WEIGHT * waitingFiles(missing).length;
    setState({ missing, share: 1 - work / whole });
    return missing;
  };
  const firstPortion = (missing: readonly SaveInput[]) => {
    let count = 0;
    let waiting = 0;
    while (count < missing.length && count < PORTION.items && (waiting += files.get(missing[count])?.length ?? 0) <= PORTION.files) count++;
    return missing.slice(0, Math.max(1, count));
  };
  const lookForRemoved = async () => {
    removed = new Set((await workspace.backend.removed()).map(keyOf));
  };

  /** A connection that is gone for a moment is no reason to stop. */
  const patiently = async <T>(step: () => Promise<T>): Promise<T> => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await step();
      } catch (error) {
        const isOffline = error instanceof AdminError && error.code === 'offline';
        if (!isOffline || attempt >= RETRY_DELAYS_MS.length || getState().phase !== 'running') throw error;
        await wait(RETRY_DELAYS_MS[attempt]);
      }
    }
  };
  const upload = async (file: FileRef) => {
    const stored = await workspace.backend.uploadFile(await readFile(file), file.mime, file.name ?? file.hash);
    if (stored.hash !== file.hash) throw new AdminError('server', `The file "${file.name}" was stored under another name.`);
    uploaded.add(file.hash);
  };
  const uploadAll = async (queue: FileRef[]) => {
    const work = async () => {
      for (let file = queue.shift(); file; file = queue.shift()) {
        try {
          await patiently(() => upload(file));
        } catch (error) {
          queue.length = 0;
          throw error;
        }
        measure();
      }
    };
    const results = await Promise.allSettled(Array.from({ length: UPLOADS_AT_ONCE }, work));
    for (const result of results) if (result.status === 'rejected') throw result.reason;
  };

  /** Files first: an item that is there never points at a file that is not. */
  const addPortion = async (missing: readonly SaveInput[]) => {
    const portion = firstPortion(missing);
    await uploadAll(waitingFiles(portion));
    // Whoever deletes something while the rest is still on its way does not want it back.
    await patiently(lookForRemoved);
    try {
      await patiently(() => workspace.saveMany(portion.filter((item) => !removed.has(keyOf(item))).map((item) => ({ ...item, baseVersion: null }))));
      setState({ hasAdded: true });
    } catch (error) {
      if (!(error instanceof AdminError) || error.code !== 'conflict') throw error;
      // Somebody else has added or deleted one of them just now, or the answer to the first try got lost. What is there stands.
      await patiently(() => Promise.all([workspace.load(), lookForRemoved()]));
      if (measure().length === missing.length) throw error;
    }
  };

  return {
    ...store,
    async look() {
      if (['running', 'stopping'].includes(getState().phase)) return;
      try {
        const collection = getState().collection.length > 0 ? getState().collection : await read();
        if (!collection) return setState({ phase: 'none', error: null });
        for (const item of collection) if (!files.has(item)) files.set(item, filesOf(item.data));
        whole = collection.length + FILE_WEIGHT * filesFor(collection).length || 1;
        setState({ collection, error: null });
        await lookForRemoved();
        setState({ phase: measure().length > 0 ? 'incomplete' : 'complete' });
      } catch (error) {
        setState({ error });
      }
    },
    async start() {
      if (getState().phase !== 'incomplete') return;
      setState({ phase: 'running', error: null });
      try {
        await patiently(lookForRemoved);
        for (let missing = measure(); missing.length > 0 && getState().phase === 'running'; missing = measure()) await addPortion(missing);
      } catch (error) {
        console.error('Adding the collection was interrupted.', error);
        setState({ error });
      }
      setState({ phase: measure().length > 0 ? 'incomplete' : 'complete' });
    },
    stop() {
      if (getState().phase === 'running') setState({ phase: 'stopping' });
    },
  };
}

const imports = new WeakMap<Workspace, StarterImport>();
/** The same one on every page, so that it goes on while somebody looks around. */
export function starterImportOf(workspace: Workspace): StarterImport {
  let found = imports.get(workspace);
  if (!found) imports.set(workspace, (found = createStarterImport(workspace)));
  return found;
}
