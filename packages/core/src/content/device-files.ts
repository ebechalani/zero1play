import type { FileRef, PackManifest } from '../schema/index.ts';
import type { BlobStore, StoredBlob } from '../storage/types.ts';
import type { StarterPack } from './types.ts';

export type IsMissing = (file: { hash: string; bytes: number }) => boolean;

/** Tells which files are neither stored nor part of the app. A stored file of the wrong size was cut off by a crash, so it counts as missing. */
export async function lookForFiles(blobs: BlobStore, starter: StarterPack | null): Promise<IsMissing> {
  const stored = new Map((await blobs.list()).map(({ hash, bytes }) => [hash, bytes]));
  return ({ hash, bytes }) => stored.get(hash) !== bytes && !starter?.hasFile(hash);
}

/** Every missing file of these packs, once. */
export function missingFrom(manifests: PackManifest[], isMissing: IsMissing): FileRef[] {
  const files = new Map(manifests.flatMap((manifest) => manifest.files).map((file) => [file.hash, file]));
  return [...files.values()].filter(isMissing);
}

export async function readDeviceFile(hash: string, blobs: BlobStore, starter: StarterPack | null): Promise<StoredBlob | undefined> {
  return (await blobs.get(hash)) ?? (starter?.hasFile(hash) ? starter.readFile?.(hash) : undefined);
}
