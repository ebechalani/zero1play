import { StorageFullError, toStorageError } from '../storage/errors.ts';

/**
 * - `offline`: the content server cannot be reached or does not answer. Try again later.
 * - `not-found`: the server does not have it.
 * - `damaged`: the bytes are not the ones that were published.
 * - `untrusted`: not signed with a key this app knows.
 * - `incompatible`: made for a newer app.
 * - `storage-full`: no room left on the device. Everything installed still works.
 * - `cancelled`: somebody stopped it.
 * - `rolled-back`: the app did not start with the last update, so the content before it is back.
 * - `unexpected`: anything else, such as a storage that cannot be read. See `cause`.
 */
export type ContentErrorCode =
  | 'offline'
  | 'not-found'
  | 'damaged'
  | 'untrusted'
  | 'incompatible'
  | 'storage-full'
  | 'cancelled'
  | 'rolled-back'
  | 'unexpected';

/** Screens translate the code. The message is for developers. */
export class ContentError extends Error {
  readonly code: ContentErrorCode;
  constructor(code: ContentErrorCode, message: string, cause?: unknown) {
    super(message, { cause });
    this.name = 'ContentError';
    this.code = code;
  }
}

export function toContentError(error: unknown): ContentError {
  if (error instanceof ContentError) return error;
  const reason = toStorageError(error);
  if (reason instanceof StorageFullError) return new ContentError('storage-full', reason.message, error);
  return new ContentError('unexpected', reason.message, error);
}
