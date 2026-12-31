import { STORE_NAMES, type StoreName, type ZeroStorage } from '../storage/types.ts';
import type { Batch } from './batches.ts';
import { collectHashes, sumBytes } from './files.ts';
import type { Shelf } from './shelf.ts';
import type { Cleaned } from './types.ts';

/** Results of games hold no files, and after some years there are far too many of them to read for nothing. */
export const STORES_WITH_FILES = STORE_NAMES.filter((name) => name !== 'attempts');

/** Every file that a document in these stores mentions. */
export async function filesUsedBy(storage: ZeroStorage, stores: readonly StoreName[]): Promise<Set<string>> {
  const used = new Set<string>();
  for (const name of stores) for (const doc of await storage.docs(name).getAll()) collectHashes(doc, used);
  return used;
}

/** Files of unfinished downloads. The manifest of a pack is always stored before its first file, so it tells what may be there. */
export async function filesOf(batches: Batch[], shelf: Shelf): Promise<Set<string>> {
  const hashes = new Set<string>();
  for (const { manifest } of batches.flatMap((batch) => batch.packs)) {
    hashes.add(manifest.hash);
    const bytes = await shelf.storedManifest(manifest.hash);
    if (bytes) collectHashes(JSON.parse(new TextDecoder().decode(bytes)), hashes);
  }
  return hashes;
}

/** Deletes the files that nobody needs, either all of them or only those among `candidates`. */
export async function sweep(shelf: Shelf, candidates?: ReadonlySet<string>): Promise<Cleaned> {
  const { storage, starter, inApp, content, protectedFiles, isShared } = shelf;
  // The order matters, because people go on working while the documents are read. A file
  // that is stored from now on is not on this list. One that somebody begins to use is
  // protected before, or has got into a document by then.
  const stored = await storage.blobs.list();
  // Another window can hold a recording that is not saved yet, or still show the pack that has just gone.
  if (await isShared?.()) return { files: 0, bytes: 0, isShared: true };
  const needed = new Set(await protectedFiles?.());
  for (const hash of await filesUsedBy(storage, STORES_WITH_FILES)) needed.add(hash);
  for (const hash of await filesOf(shelf.batches, shelf)) needed.add(hash);
  // Not every pack has a document: the collection inside the app never does, and a browser may have lost one.
  for (const pack of [...content.packs.values(), ...content.previous.values()]) {
    for (const { hash } of pack.manifest.files) if (!starter?.hasFile(hash)) needed.add(hash);
    if (pack !== inApp) needed.add(pack.summary.manifest.hash);
  }
  for (const hash of (await protectedFiles?.()) ?? []) needed.add(hash);
  const unused = stored.filter(({ hash }) => !needed.has(hash) && (!candidates || candidates.has(hash)));
  if (unused.length > 0) await storage.blobs.delete(unused.map(({ hash }) => hash));
  return { files: unused.length, bytes: sumBytes(unused) };
}
