// Work with files that takes long. Imports only what it needs, because a worker loads all of it.
import { writeActivityFile, type WriteActivityFileInput } from '@zero1/core/file/activity-file.ts';
import { Zero1FileError, type Zero1FileErrorCode } from '@zero1/core/file/errors.ts';
import type { ReadFile } from '@zero1/core/file/format.ts';
import { writePackFile, type WritePackFileInput } from '@zero1/core/file/pack-file.ts';
import { readZero1File } from '@zero1/core/file/read-file.ts';
import type { TrustedKeys } from '@zero1/core/util/hash.ts';
import type { PackPointer } from '../gaps.ts';

/** By hash. */
export type FileContents = ReadonlyMap<string, { bytes: Uint8Array }>;
const readFrom = (files: FileContents): ReadFile => async ({ hash }) => files.get(hash);

type WriteActivities = Omit<WriteActivityFileInput, 'readFile' | 'packOf'> & {
  files: FileContents;
  /** Which pack has a resource, by the id and the version of the resource with a space between them. */
  packs: ReadonlyMap<string, PackPointer>;
};
type WritePack = Omit<WritePackFileInput, 'readFile'> & { files: FileContents };

/** What goes in and what comes out is plain data, because functions cannot be sent to a worker. */
export const JOBS = {
  read: ({ bytes, trustedKeys }: { bytes: Uint8Array; trustedKeys: TrustedKeys }) => readZero1File(bytes, { trustedKeys }),
  writeActivities: ({ files, packs, ...input }: WriteActivities) =>
    writeActivityFile({ ...input, readFile: readFrom(files), packOf: ({ id, version }) => packs.get(`${id} ${version}`) }),
  writePack: ({ files, ...input }: WritePack) => writePackFile({ ...input, readFile: readFrom(files) }),
};
type Jobs = typeof JOBS;
export type JobName = keyof Jobs;
export type JobInput<K extends JobName> = Parameters<Jobs[K]>[0];
export type JobResult<K extends JobName> = Awaited<ReturnType<Jobs[K]>>;

export interface JobRequest<K extends JobName = JobName> {
  job: K;
  input: JobInput<K>;
}
/** Errors lose their class on the way from a worker, so what is wrong with a file is an answer too. */
export type JobAnswer<K extends JobName = JobName> = { result: JobResult<K> } | { problem: { code: Zero1FileErrorCode; message: string } };

export async function doJob<K extends JobName>({ job, input }: JobRequest<K>): Promise<JobAnswer<K>> {
  try {
    const work = JOBS[job] as (input: JobInput<K>) => Promise<JobResult<K>>;
    return { result: await work(input) };
  } catch (error) {
    if (error instanceof Zero1FileError) return { problem: { code: error.code, message: error.message } };
    throw error;
  }
}
