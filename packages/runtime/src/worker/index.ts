/*
 * Reading and writing files. Checking or packing a hundred pictures takes a second,
 * and many seconds on a slow device, so a worker does it while the screen goes on.
 * Where no worker can be used, the same work is done right here.
 */
import { readConfig, Zero1FileError, type Activity, type EngineLogic, type FileWarning, type TrustedKeys, type Zero1File } from '@zero1/core';
import { doJob, type JobAnswer, type JobInput, type JobName, type JobRequest, type JobResult } from './jobs.ts';

type Engines = Readonly<Record<string, EngineLogic>>;

/** Reads a .zero1 or .zero1pack file, like `readZero1File`. Throws a `Zero1FileError` when it cannot be used. */
export async function readForeignFile(bytes: Uint8Array, { trustedKeys, engines }: { trustedKeys: TrustedKeys; engines: Engines }): Promise<Zero1File> {
  const file = await run('read', { bytes, trustedKeys });
  // Engines are code, which cannot be sent to a worker.
  return file.format === 'zero1.activity' ? { ...file, warnings: [...file.warnings, ...file.activities.flatMap((activity) => warnAbout(activity, engines))] } : file;
}

function warnAbout(activity: Activity, engines: Engines): FileWarning[] {
  const config = readConfig(activity, engines);
  return config.ok ? [] : [{ code: 'activity-unreadable', subject: activity.title, message: config.issue.message }];
}

/** Like `writeActivityFile`, with the content of all files at hand. */
export const writeActivities = (input: JobInput<'writeActivities'>) => run('writeActivities', input);
/** Like `writePackFile`, with the content of all files at hand. */
export const writePack = (input: JobInput<'writePack'>) => run('writePack', input);

async function run<K extends JobName>(job: K, input: JobInput<K>): Promise<JobResult<K>> {
  const request: JobRequest<K> = { job, input };
  const answer = (await askWorker(request)) ?? (await doJob(request));
  if ('problem' in answer) throw new Zero1FileError(answer.problem.code, answer.problem.message);
  return answer.result;
}

/** Null when no worker can be used here, or when it broke down. */
function askWorker<K extends JobName>(request: JobRequest<K>): Promise<JobAnswer<K> | null> {
  return new Promise<JobAnswer<K> | null>((resolve) => {
    // Vite finds the worker by this exact expression.
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const finish = (answer: JobAnswer<K> | null) => {
      worker.terminate();
      resolve(answer);
    };
    worker.addEventListener('message', ({ data }: MessageEvent<JobAnswer<K> | null>) => finish(data));
    worker.addEventListener('messageerror', () => finish(null));
    worker.addEventListener('error', (event) => {
      event.preventDefault();
      finish(null);
    });
    worker.postMessage(request);
  }).catch(() => null);
}
