import { zFileRef, zHash, type FileRef } from '../schema/index.ts';

/*
 * Both functions look through the whole content instead of naming the fields that
 * hold a file. A field that is added later can then never be forgotten, which would
 * delete or leave out a picture that somebody needs.
 */

/** Every file the content points at, by hash. Prefers a pointer that also tells the name of the file. */
export function collectFiles(content: unknown, found = new Map<string, FileRef>()): Map<string, FileRef> {
  if (content === null || typeof content !== 'object') return found;
  const file = 'hash' in content && 'mime' in content ? zFileRef.safeParse(content).data : undefined;
  if (file) {
    const known = found.get(file.hash);
    if (known && (known.mime !== file.mime || known.bytes !== file.bytes)) throw new Error(`The file ${file.hash} is described in two different ways`);
    if (!known?.name) found.set(file.hash, file);
  } else {
    for (const item of Object.values(content)) collectFiles(item, found);
  }
  return found;
}

/** Every text that is a hash. Also finds pack manifests, and files in documents of an older or newer app. */
export function collectHashes(content: unknown, found = new Set<string>()): Set<string> {
  if (typeof content === 'string') {
    if (content.length === 64 && zHash.safeParse(content).success) found.add(content);
  } else if (content !== null && typeof content === 'object') {
    for (const item of Object.values(content)) collectHashes(item, found);
  }
  return found;
}

export function sumBytes(files: Iterable<{ bytes: number }>): number {
  let sum = 0;
  for (const file of files) sum += file.bytes;
  return sum;
}
