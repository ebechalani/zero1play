/*
 * Browsers and tablets use `openBestStorage`, the installed desktop app uses
 * `createSqliteStorage`, previews and tests use `createMemoryStorage`. All of them
 * pass the tests in `contract.ts`, so the rest of the app need not know which it has.
 */
export * from './types.ts';
export * from './memory.ts';
export * from './indexeddb.ts';
export * from './sqlite.ts';
export * from './best.ts';
export { StorageFullError } from './errors.ts';
export type { FileDriver } from './folder-blobs.ts';
