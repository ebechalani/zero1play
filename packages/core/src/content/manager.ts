import { CORE_PACK_ID } from '../schema/index.ts';
import { saveBatches, type Batch } from './batches.ts';
import { sweep } from './cleaning.ts';
import { findDependents } from './dependents.ts';
import { readDeviceFile } from './device-files.ts';
import { collectHashes } from './files.ts';
import { lastUpdate, MAX_SETBACKS, remove, takeBack } from './installed.ts';
import { createInstaller } from './installer.ts';
import { CONTENT_KEYS } from './keys.ts';
import { lookForNews } from './news.ts';
import { installPackFile, readPackContents } from './pack-files.ts';
import { measureStorage } from './report.ts';
import { createShelf } from './shelf.ts';
import type { ContentManager, ContentManagerOptions, ContentOffer } from './types.ts';

export function createContentManager(options: ContentManagerOptions): ContentManager {
  const shelf = createShelf(options);
  const { storage, starter, inApp, change } = shelf;

  const isInApp = (packId: string) => packId === CORE_PACK_ID || inApp.some(({ id }) => id === packId);

  let checking: Promise<ContentOffer | null> | null = null;
  const check = () =>
    (checking ??= lookForNews(shelf).finally(() => {
      checking = null;
    }));

  return {
    getState: shelf.getState,
    subscribe: shelf.subscribe,
    load: shelf.load,

    confirmHealthy: () =>
      change(async () => {
        const { content } = shelf;
        // An update that was installed since the start has not been started yet, so this says nothing about it.
        if (!content.trial?.started) return;
        // Nobody who starts an app can do anything about a full device, so this is no reason to complain.
        await shelf.takeAnyway({ content: { ...content, trial: null }, ops: [{ kv: CONTENT_KEYS.trial, value: undefined }] }).catch(() => {});
      }),

    check,
    ...createInstaller(shelf, check),

    installFromFile: (pack) => installPackFile(shelf, pack),
    packFiles: (packId) => change(() => readPackContents(shelf, packId)),
    readFile: (hash) => readDeviceFile(hash, storage.blobs, starter),
    dependents: (packId) => change(() => findDependents(storage, packId, [...shelf.content.packs.values()])),

    isInApp,
    remove: (packId) =>
      change(async () => {
        if (isInApp(packId)) throw new Error('A pack that is part of the app cannot be removed');
        const { packs, previous } = shelf.content;
        const files = collectHashes([packs.get(packId), previous.get(packId)]);
        const shorten = (batch: Batch) => batch.packs.filter(({ id }) => id !== packId);
        const left = shelf.batches.filter((batch) => shorten(batch).length > 0);
        await shelf.take(remove(shelf.content, packId), [saveBatches(left.map((batch) => ({ ...batch, packs: shorten(batch) })))]);
        for (const batch of shelf.batches) {
          batch.packs = shorten(batch);
          if (batch.packs.length === 0) batch.run?.controller.abort();
        }
        shelf.batches = left;
        // First the screens let go of the pack, then its files disappear.
        await shelf.refresh();
        // If that fails, the next clean-up gets them.
        await sweep(shelf, files).catch(() => {});
        await shelf.refresh();
      }),

    rollback: () =>
      change(async () => {
        const packIds = lastUpdate(shelf.content);
        if (packIds.length === 0) return false;
        await shelf.take(takeBack(shelf.content, packIds, inApp, MAX_SETBACKS));
        await shelf.refresh({ error: null });
        return true;
      }),

    cleanUp: () =>
      change(async () => {
        const { batches } = shelf;
        const unknown = await storage.blobs.missing(batches.flatMap(({ packs }) => packs.map(({ manifest }) => manifest.hash)));
        // While files arrive, or while nobody can tell which of the stored ones a waiting download needs, everything stays.
        if (unknown.length > 0 || batches.some(({ run }) => run)) return { files: 0, bytes: 0 };
        const deleted = await sweep(shelf);
        // Some of these files may be part of what is on offer.
        if (deleted.files > 0) await shelf.refresh();
        return deleted;
      }),
    forget: (hashes) => change(async () => void (await sweep(shelf, new Set(hashes)))),
    storageReport: () => change(() => measureStorage(shelf)),
  };
}
