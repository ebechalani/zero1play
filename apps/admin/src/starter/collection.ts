// The Zero1 collection that lies beside the portal. `node tools/collection.ts` writes it.
import { AdminError, MIME_EXTENSIONS, sha256, type FileRef, type ItemKind, type SaveInput } from '@zero1/core';

const FOLDER = './collection';

type ItemKey = `${ItemKind}:${string}`;
export const keyOf = ({ kind, id }: { kind: ItemKind; id: string }): ItemKey => `${kind}:${id}`;

export const collectionUrl = ({ hash, mime }: Pick<FileRef, 'hash' | 'mime'>) => `${FOLDER}/files/${hash}.${MIME_EXTENSIONS[mime]}`;

/** Every item of the collection, or null when this portal comes without one. */
export async function readCollection(): Promise<SaveInput[] | null> {
  const response = await fetch(`${FOLDER}/index.json`).catch(() => null);
  // Many web servers answer with their start page when a file is not there.
  const index = response?.ok ? ((await response.json().catch(() => null)) as { items?: SaveInput[] } | null) : null;
  return index?.items ?? null;
}

export async function readCollectionFile(file: FileRef): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(collectionUrl(file)).catch(() => {
    throw new AdminError('offline', 'The files of the collection cannot be reached.');
  });
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!response.ok || (await sha256(bytes)) !== file.hash) throw new AdminError('server', `The file "${file.name ?? file.hash}" of the collection is missing or damaged.`);
  return bytes;
}

/** Every file that some content points at, once. */
export function filesOf(content: unknown): FileRef[] {
  const found = new Map<string, FileRef>();
  const look = (value: unknown) => {
    if (typeof value !== 'object' || value === null) return;
    if ('hash' in value && 'mime' in value) found.set(value.hash as string, value as FileRef);
    else Object.values(value).forEach(look);
  };
  look(content);
  return [...found.values()];
}
