/** The device has no room left. The change was not made, and everything saved before is still there. */
export class StorageFullError extends Error {
  constructor(cause?: unknown) {
    super('There is not enough free space on this device, so nothing was saved.', { cause });
    this.name = 'StorageFullError';
  }
}

/**
 * How IndexedDB, SQLite, Node and Rust say that there is no room left. Windows
 * translates the sentence into its own language, but the number stays the same.
 */
const NO_ROOM = /quota ?exceeded|disk is full|no space left|\bENOSPC\b|\bEDQUOT\b|\(os error (28|39|112|1295)\)/i;

/**
 * Makes a proper Error of whatever a platform rejects with. Native plugins reject
 * with plain text, which has no type and no stack.
 */
export function toStorageError(reason: unknown): Error {
  if (reason instanceof StorageFullError) return reason;
  const text = reason instanceof Error ? `${reason.name}: ${reason.message}` : String(reason);
  if (NO_ROOM.test(text)) return new StorageFullError(reason);
  return reason instanceof Error ? reason : new Error(text);
}
