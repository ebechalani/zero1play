import { z } from 'zod';
import { zPackSummary, type FileRef, type PackSummary } from '../schema/index.ts';
import type { WriteOp } from '../storage/types.ts';
import { sumBytes } from './files.ts';
import { CONTENT_KEYS } from './keys.ts';
import type { DownloadJob } from './types.ts';

/** What one call of `install` asked for. Its packs are put into use together, independently of other batches. */
export interface Batch {
  release: number;
  packs: PackSummary[];
  /** What was missing at the beginning. Saved, so that the progress continues after a restart. */
  total: { bytes: number; files: number };
  /** What is missing now. Not saved, because the stored files tell. */
  left: { bytes: number; files: number };
  /** Set while somebody works on it. */
  run: { controller: AbortController; done: Promise<boolean> } | null;
}

const zAmount = z.object({ bytes: z.number(), files: z.number() });
const zSavedBatches = z.array(z.object({ release: z.number().int(), packs: z.array(zPackSummary).min(1), total: zAmount }));

export function createBatch(release: number, packs: PackSummary[], total = { bytes: 0, files: 0 }): Batch {
  return { release, packs, total, left: { ...total }, run: null };
}

/** Notes what is missing now. A total that turns out too small is corrected, so progress never leaves the scale. */
export function setLeft(batch: Batch, missing: FileRef[]): void {
  batch.left = { bytes: sumBytes(missing), files: missing.length };
  batch.total = { bytes: Math.max(batch.total.bytes, batch.left.bytes), files: Math.max(batch.total.files, batch.left.files) };
}

export function saveBatches(batches: Batch[]): WriteOp {
  const saved = batches.map(({ release, packs, total }) => ({ release, packs, total }));
  return { kv: CONTENT_KEYS.job, value: saved.length > 0 ? saved : undefined };
}

/** Nothing is remembered when the app has changed so much that it cannot read its own notes. */
export function restoreBatches(saved: unknown): Batch[] {
  return (zSavedBatches.safeParse(saved).data ?? []).map(({ release, packs, total }) => createBatch(release, packs, total));
}

/** What is being worked on. If nothing is, what waits to be continued. */
export function describeJob(batches: Batch[]): DownloadJob | null {
  const running = batches.filter((batch) => batch.run);
  const shown = running.length > 0 ? running : batches;
  if (shown.length === 0) return null;
  const sum = (what: 'total' | 'left', unit: 'bytes' | 'files') => shown.reduce((amount, batch) => amount + batch[what][unit], 0);
  return {
    packIds: [...new Set(shown.flatMap(({ packs }) => packs.map(({ id }) => id)))],
    status: running.length > 0 ? 'downloading' : 'paused',
    doneBytes: sum('total', 'bytes') - sum('left', 'bytes'),
    totalBytes: sum('total', 'bytes'),
    doneFiles: sum('total', 'files') - sum('left', 'files'),
    totalFiles: sum('total', 'files'),
  };
}
