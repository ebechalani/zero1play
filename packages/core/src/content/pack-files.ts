import { packSigningPayload, type InstalledPack } from '../schema/index.ts';
import type { StoredBlob } from '../storage/types.ts';
import { sha256, verifyText } from '../util/hash.ts';
import { summarizePack } from './builder.ts';
import { sweep } from './cleaning.ts';
import { tooOldFor } from './compat.ts';
import { lookForFiles, readDeviceFile } from './device-files.ts';
import { readPackManifest } from './documents.ts';
import { ContentError } from './errors.ts';
import { activate } from './installed.ts';
import type { Shelf } from './shelf.ts';
import { stableBytes } from './stable-json.ts';
import type { PackContents, PackFile, PackFileResult } from './types.ts';

/** Installs a pack that arrived as a file. Trusts nothing but the signature, whoever has read the file. */
export async function installPackFile(shelf: Shelf, { summary: claimed, manifestBytes, files, trusted }: PackFile): Promise<PackFileResult> {
  const { storage, starter, versions, trustedKeys } = shelf;
  const { blobs } = storage;
  const { signature } = claimed;
  const { hash } = claimed.manifest;
  if (!trusted || !(await verifyText(packSigningPayload(claimed), signature, trustedKeys))) {
    throw new ContentError('untrusted', `The pack "${claimed.id}" is not signed with a key this app knows`);
  }
  if ((await sha256(manifestBytes)) !== hash) throw new ContentError('damaged', `The manifest of the pack "${claimed.id}" is damaged`);
  // Only the manifest is signed. Everything else, the summary included, is taken from there.
  const manifest = readPackManifest(manifestBytes, claimed);
  const summary = summarizePack(manifest, { hash, bytes: manifestBytes.byteLength }, signature);
  if (tooOldFor(summary.requires, versions)) throw new ContentError('incompatible', `The pack "${summary.id}" needs a newer app`);

  return shelf.change(async () => {
    const installed = shelf.content.packs.get(summary.id);
    if (installed && installed.summary.version > summary.version) return 'newer-installed';
    const isSame = installed?.summary.manifest.hash === hash;
    const missing = manifest.files.filter(await lookForFiles(blobs, starter));
    if (isSame && missing.length === 0) return 'already-installed';
    for (const file of missing) {
      const blob = files.get(file.hash);
      if (!blob || (await sha256(blob.bytes)) !== file.hash) throw new ContentError('damaged', `The file ${file.hash} is missing or damaged`);
    }
    try {
      await blobs.put(hash, { bytes: manifestBytes, mime: 'application/json' });
      for (const file of missing) await blobs.put(file.hash, { bytes: files.get(file.hash)!.bytes, mime: file.mime });
      if (!isSame) {
        const { release } = shelf.getState();
        const pack: InstalledPack = { id: summary.id, release, summary, manifest, source: 'usb', installedAt: shelf.now() };
        await shelf.take(activate(shelf.content, [pack]));
      }
    } catch (error) {
      await sweep(shelf, new Set([hash, ...missing.map((file) => file.hash)])).catch(() => {});
      throw error;
    }
    await shelf.refresh({ error: null });
    return 'installed';
  });
}

/** Collects everything needed to write an installed pack into a file, and checks it on the way. */
export async function readPackContents(shelf: Shelf, packId: string): Promise<PackContents> {
  const { storage, starter } = shelf;
  const pack = shelf.content.packs.get(packId);
  if (!pack) throw new ContentError('not-found', `The pack "${packId}" is not installed`);
  const { summary, manifest } = pack;
  // The manifest of the collection inside the app is not stored. Its text can be made again, down to the last byte.
  const manifestBytes = (await shelf.storedManifest(summary.manifest.hash)) ?? stableBytes(manifest);
  if ((await sha256(manifestBytes)) !== summary.manifest.hash) throw new ContentError('damaged', `The manifest of the pack "${packId}" is damaged`);
  const files = new Map<string, StoredBlob>();
  for (const { hash, mime } of manifest.files) {
    const blob = await readDeviceFile(hash, storage.blobs, starter);
    if (!blob) throw new ContentError('not-found', `The file ${hash} of the pack "${packId}" is not on this device`);
    if ((await sha256(blob.bytes)) !== hash) throw new ContentError('damaged', `The file ${hash} of the pack "${packId}" is damaged`);
    files.set(hash, { bytes: blob.bytes, mime });
  }
  return { summary, manifest, manifestBytes, files };
}
