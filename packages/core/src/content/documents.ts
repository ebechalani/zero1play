import type { z } from 'zod';
import { zPackManifest, type PackManifest, type PackSummary } from '../schema/index.ts';
import { ContentError, type ContentErrorCode } from './errors.ts';

/** Reads a JSON document. `otherwise` is what it means when the document has another form than this app knows. */
export function readDocument<T>(schema: z.ZodType<T>, bytes: Uint8Array, name: string, otherwise: ContentErrorCode): T {
  let content: unknown;
  try {
    content = JSON.parse(new TextDecoder().decode(bytes));
  } catch (cause) {
    throw new ContentError('damaged', `The ${name} is not JSON`, cause);
  }
  const parsed = schema.safeParse(content);
  if (!parsed.success) throw new ContentError(otherwise, `The ${name} has a form this app does not know`, parsed.error);
  return parsed.data;
}

/**
 * Reads a pack manifest whose hash has been checked. The bytes are what was
 * published, so when they make no sense to this app, a newer one is needed.
 */
export function readPackManifest(bytes: Uint8Array, summary: Pick<PackSummary, 'id' | 'version'>): PackManifest {
  const manifest = readDocument(zPackManifest, bytes, `manifest of the pack "${summary.id}"`, 'incompatible');
  if (manifest.id !== summary.id || manifest.version !== summary.version) {
    throw new ContentError('untrusted', `Expected version ${summary.version} of "${summary.id}", found version ${manifest.version} of "${manifest.id}"`);
  }
  return manifest;
}
