import type { FileRef, InstalledPack, ReleaseManifest } from '../schema/index.ts';
import { createQueue } from '../storage/queue.ts';
import { createBatch, describeJob, saveBatches, setLeft, type Batch } from './batches.ts';
import { filesOf, sweep } from './cleaning.ts';
import type { ContentClient, PublishedManifest } from './client.ts';
import { tooOldFor } from './compat.ts';
import { lookForFiles, missingFrom } from './device-files.ts';
import { downloadFiles } from './download.ts';
import { ContentError, toContentError } from './errors.ts';
import { sumBytes } from './files.ts';
import { activate, isWanted, remove } from './installed.ts';
import type { Shelf } from './shelf.ts';
import type { ContentManager, ContentState } from './types.ts';

/** Often enough to look smooth, rare enough for a slow tablet. */
const PROGRESS_EVERY_MS = 100;

/** Downloads packs of the newest release and puts them into use. */
export function createInstaller(shelf: Shelf, check: () => Promise<unknown>): Pick<ContentManager, 'install' | 'pause' | 'resume' | 'cancel'> {
  const { storage, starter } = shelf;
  const { blobs } = storage;
  const inTurn = createQueue();
  let cancellations = 0;
  let progressTimer: ReturnType<typeof setTimeout> | undefined;

  function stopProgress(): void {
    clearTimeout(progressTimer);
    progressTimer = undefined;
  }
  function showJob(news: Partial<ContentState> = {}): void {
    stopProgress();
    shelf.show({ job: describeJob(shelf.batches), ...news });
  }
  const cancelled = () => new ContentError('cancelled', 'The download was stopped');

  function online(): ContentClient {
    if (!shelf.client) throw new ContentError('offline', 'This app has no content server');
    return shelf.client;
  }

  /** Finds or makes the batch for these packs. Null means that all of them are installed already. */
  async function enqueue(packIds: string[], release: ReleaseManifest): Promise<Batch | null> {
    const isMissing = await lookForFiles(blobs, starter);
    const wanted = packIds.flatMap((id) => {
      const installed = shelf.content.packs.get(id);
      const summary = release.packs.find((pack) => pack.id === id);
      if (!summary) {
        if (installed) return [];
        throw new ContentError('not-found', `Release ${release.release} has no pack "${id}"`);
      }
      const isComplete = installed?.summary.manifest.hash === summary.manifest.hash && !installed.manifest.files.some(isMissing);
      return isComplete || !isWanted(summary, release.release, shelf.content) ? [] : summary;
    });
    if (wanted.length === 0) return null;
    const tooNew = wanted.find((summary) => tooOldFor(summary.requires, shelf.versions));
    if (tooNew) throw new ContentError('incompatible', `The pack "${tooNew.id}" needs a newer app`);

    const hashes = wanted.map(({ manifest }) => manifest.hash);
    const existing = shelf.batches.find(({ packs }) => hashes.every((hash) => packs.some(({ manifest }) => manifest.hash === hash)));
    if (existing) return existing;

    // What was paused in another version is out of date now.
    for (const other of shelf.batches) if (!other.run) other.packs = other.packs.filter(({ id }) => !packIds.includes(id));
    const batch = createBatch(release.release, wanted);
    shelf.batches = [...shelf.batches.filter(({ packs }) => packs.length > 0), batch];
    try {
      await shelf.save([saveBatches(shelf.batches)]);
    } catch (error) {
      shelf.batches = shelf.batches.filter((other) => other !== batch);
      throw error;
    }
    return batch;
  }

  /** Goes on with a batch, or joins those who are waiting for it. */
  async function start(batch: Batch): Promise<boolean> {
    // While it is being paused, it has to come to rest first. It may even get finished.
    while (batch.run?.controller.signal.aborted) if (await batch.run.done.catch(() => false)) return true;
    // Somebody may have cancelled it in the meantime.
    if (!shelf.batches.includes(batch)) return false;
    if (!batch.run) {
      const controller = new AbortController();
      batch.run = { controller, done: work(batch, controller.signal) };
      showJob({ error: null });
    }
    return batch.run.done;
  }

  /** Resolves to true when the batch is installed, and to false when it was stopped. */
  async function work(batch: Batch, signal: AbortSignal): Promise<boolean> {
    // Batches take turns, so that several downloads do not slow each other down.
    const problem = await inTurn('download', () => transfer(batch, signal)).then(() => null, toContentError);
    // Give the space back. Otherwise there is none left for what children do and teachers make.
    if (problem?.code === 'storage-full') await shelf.change(() => discard([batch])).catch(() => {});
    batch.run = null;
    const hasFailed = problem !== null && problem.code !== 'cancelled';
    showJob(hasFailed ? { error: problem } : {});
    if (hasFailed) throw problem;
    return problem === null;
  }

  async function transfer(batch: Batch, signal: AbortSignal): Promise<void> {
    const arrived = new Set<string>();
    for (;;) {
      const known = new Map<string, PublishedManifest>();
      for (const summary of batch.packs) {
        known.set(summary.manifest.hash, (await shelf.knownManifest(summary)) ?? (await online().getPack(summary, { signal })));
      }
      const missing = await shelf.change(() => finish(batch, known, signal));
      if (missing.length === 0) return;
      // A storage that loses what it was given would keep us here forever.
      if (missing.some(({ hash }) => arrived.has(hash))) throw new ContentError('unexpected', 'A file is gone again right after it was stored');
      await assertSpace(sumBytes(missing));
      showJob();
      const { bytes, files } = batch.left;
      await downloadFiles({
        files: missing,
        client: online(),
        blobs,
        signal,
        onProgress: (done) => {
          batch.left = { bytes: bytes - done.bytes, files: files - done.files };
          progressTimer ??= setTimeout(showJob, PROGRESS_EVERY_MS);
        },
      });
      for (const { hash } of missing) arrived.add(hash);
    }
  }

  /** Puts the packs of a batch into use. When files are still missing, it returns them and changes nothing. */
  async function finish(batch: Batch, known: ReadonlyMap<string, PublishedManifest>, signal: AbortSignal): Promise<FileRef[]> {
    if (signal.aborted) throw cancelled();
    const isMissing = await lookForFiles(blobs, starter);
    // Something newer may have been installed in the meantime, for example from a USB drive.
    const packs = batch.packs
      .filter((summary) => isWanted(summary, batch.release, shelf.content))
      .map((summary) => ({ summary, ...known.get(summary.manifest.hash)! }));
    for (const { summary, bytes } of packs) {
      if (isMissing(summary.manifest)) await blobs.put(summary.manifest.hash, { bytes, mime: 'application/json' });
    }
    const missing = missingFrom(packs.map(({ manifest }) => manifest), isMissing);
    if (missing.length > 0) {
      setLeft(batch, missing);
      await shelf.save([saveBatches(shelf.batches)]);
      return missing;
    }
    const others = shelf.batches.filter((other) => other !== batch);
    const installedAt = shelf.now();
    const updates = packs
      .filter(({ summary }) => shelf.content.packs.get(summary.id)?.summary.manifest.hash !== summary.manifest.hash)
      .map(({ summary, manifest }): InstalledPack => ({ id: summary.id, release: batch.release, summary, manifest, source: 'online', installedAt }));
    if (updates.length > 0) await shelf.take(activate(shelf.content, updates), [saveBatches(others)]);
    else await shelf.save([saveBatches(others)]);
    // The end of the download and what it has brought are shown in one step. A late report about the
    // progress would come in between, and whoever waits for the content would think that nothing came.
    stopProgress();
    shelf.batches = others;
    await shelf.refresh({ error: null });
    return [];
  }

  /** Notices a full device before the download, if the platform tells how much room there is. */
  async function assertSpace(bytes: number): Promise<void> {
    const { usage, quota } = await storage.estimate().catch(() => ({ usage: null, quota: null }));
    if (usage !== null && quota !== null && quota - usage < bytes) {
      throw new ContentError('storage-full', `${bytes} bytes are needed, ${quota - usage} are free`);
    }
  }

  /** Stops the work on batches and waits until it has come to rest. */
  async function stop(batches: Batch[]): Promise<void> {
    const runs = batches.flatMap(({ run }) => run ?? []);
    for (const { controller } of runs) controller.abort();
    await Promise.allSettled(runs.map(({ done }) => done));
  }

  /** Forgets batches and deletes what was downloaded for them. */
  async function discard(batches: Batch[]): Promise<void> {
    const files = await filesOf(batches, shelf);
    shelf.batches = shelf.batches.filter((batch) => !batches.includes(batch));
    // In this order, because on a full device nothing can be written before something is
    // deleted. If deleting fails, the next clean-up gets the files.
    await sweep(shelf, files).catch(() => {});
    // A pack that got lost may have left damaged documents behind, which nobody else would remove.
    const leftovers = batches.flatMap(({ packs }) => packs).filter(({ id }) => {
      const used = shelf.content.packs.get(id);
      return !used || shelf.inApp.includes(used);
    });
    await shelf.save([...leftovers.flatMap(({ id }) => remove(shelf.content, id).ops), saveBatches(shelf.batches)]);
    await shelf.refresh();
  }

  return {
    async install(packIds) {
      const asked = cancellations;
      await shelf.load();
      if (packIds.length === 0) return true;
      if (!shelf.latest) await check();
      const started = await shelf.change(async () => {
        if (asked !== cancellations) return { done: Promise.resolve(false) };
        if (!shelf.latest) throw new ContentError('offline', 'It is not known yet which packs there are');
        const batch = await enqueue([...new Set(packIds)], shelf.latest);
        // Wrapped, because the next change would otherwise wait for the whole download.
        return batch && { done: start(batch) };
      });
      return started ? started.done : true;
    },

    pause: () => stop(shelf.batches),

    async resume() {
      await shelf.load();
      const results = await Promise.allSettled(shelf.batches.map(start));
      const failed = results.find((result) => result.status === 'rejected');
      if (failed) throw failed.reason;
      return results.every((result) => result.status === 'fulfilled' && result.value);
    },

    async cancel() {
      cancellations += 1;
      const dropped = await shelf.change(async () => {
        const all = shelf.batches;
        shelf.batches = [];
        return all;
      });
      if (dropped.length === 0) return;
      showJob();
      await stop(dropped);
      await shelf.change(() => discard(dropped));
    },
  };
}
