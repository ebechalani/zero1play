import { z } from 'zod';
import { zInstalledPack, type InstalledPack } from '../schema/index.ts';
import { createBatch, restoreBatches, saveBatches, setLeft } from './batches.ts';
import { tooOldFor } from './compat.ts';
import { lookForFiles, missingFrom } from './device-files.ts';
import { ContentError, toContentError } from './errors.ts';
import { isWanted, mergeStarter, takeBack } from './installed.ts';
import { CONTENT_KEYS } from './keys.ts';
import { readPacks, readRegister, registerOf, saveRegister } from './register.ts';
import type { Shelf } from './shelf.ts';
import { stableStringify } from './stable-json.ts';

const zTrial = z.object({ packIds: z.array(z.string()), started: z.boolean() });
const zSetbacks = z.record(z.string(), z.number());

/** Reads what is installed. The app has to start whatever storage says, so nothing in here is allowed to fail. */
export async function readDevice(shelf: Shelf): Promise<void> {
  const { inApp, versions } = shelf;
  const { kv } = shelf.storage;
  const problems: ContentError[] = [];
  const tryTo = <T>(work: Promise<T>): Promise<T | undefined> =>
    work.catch((error: unknown) => {
      problems.push(toContentError(error));
      return undefined;
    });

  const [savedRegister, trial, setbacks, job, lastCheckedAt] = await Promise.all([
    tryTo(kv.get(CONTENT_KEYS.register)),
    tryTo(kv.get(CONTENT_KEYS.trial)),
    tryTo(kv.get(CONTENT_KEYS.setbacks)),
    tryTo(kv.get(CONTENT_KEYS.job)),
    tryTo(kv.get<string>(CONTENT_KEYS.lastCheckedAt)),
  ]);
  const register = readRegister(savedRegister);
  const [current, before] = await Promise.all([
    tryTo(readPacks(shelf, 'packs', register.packs, tryTo)),
    tryTo(readPacks(shelf, 'previousPacks', register.previousPacks, tryTo)),
  ]);
  // Understood the way this version of the app does. A pack it cannot use is left alone, as if it were not installed.
  const usable = (docs: InstalledPack[] = []) =>
    docs.flatMap((doc) => zInstalledPack.safeParse(doc).data ?? []).filter(({ summary }) => !tooOldFor(summary.requires, versions));
  const packs = new Map(usable(current?.packs).map((pack) => [pack.id, pack]));
  // Only packs in use have something to come back to, or something to prove.
  const previous = new Map(usable(before?.packs).flatMap((pack) => (packs.has(pack.id) ? [[pack.id, pack]] : [])));
  const { packIds = [], started = false } = zTrial.safeParse(trial).data ?? {};
  const onTrial = packIds.filter((id) => packs.has(id));
  shelf.content = {
    packs,
    previous,
    trial: onTrial.length > 0 ? { packIds: onTrial, started: true } : null,
    setbacks: zSetbacks.safeParse(setbacks).data ?? {},
  };

  // What got lost becomes a download that waits to be continued.
  const again = (current?.lost ?? []).map(({ release, summary }) => createBatch(release, [summary]));
  shelf.batches = [...restoreBatches(job), ...again];
  if (problems.length === 0 && stableStringify(register) !== stableStringify(registerOf(shelf.content))) {
    await shelf.save([saveRegister(shelf.content), saveBatches(shelf.batches)]).catch(() => {});
  }

  if (shelf.content.trial && started) {
    // The last start got this far and no further.
    shelf.resting = new Set(onTrial.map((id) => packs.get(id)!.summary.manifest.hash));
    problems.unshift(new ContentError('rolled-back', 'The app did not start with the last update, so the content before it is back'));
    await tryTo(shelf.takeAnyway(takeBack(shelf.content, onTrial, inApp, 1)));
  } else if (shelf.content.trial) {
    await tryTo(shelf.save([{ kv: CONTENT_KEYS.trial, value: shelf.content.trial }]));
  }
  for (const pack of inApp) {
    const step = mergeStarter(shelf.content, pack);
    if (step.ops.length > 0) await tryTo(shelf.takeAnyway(step));
    else shelf.content = step.content;
  }

  shelf.batches = shelf.batches.filter((batch) => {
    batch.packs = batch.packs.filter((summary) => isWanted(summary, batch.release, shelf.content));
    return batch.packs.length > 0;
  });
  if (shelf.batches.length > 0) await tryTo(measureDownloads(shelf));
  await shelf.refresh({ ready: true, lastCheckedAt: lastCheckedAt ?? null, error: problems[0] ?? null });
}

/** Finds out how far downloads had come when the app was closed. */
async function measureDownloads(shelf: Shelf): Promise<void> {
  const isMissing = await lookForFiles(shelf.storage.blobs, shelf.starter);
  for (const batch of shelf.batches) {
    const known = await Promise.all(batch.packs.map((summary) => shelf.knownManifest(summary)));
    if (known.every((entry) => entry !== null)) setLeft(batch, missingFrom(known.map(({ manifest }) => manifest), isMissing));
  }
}
