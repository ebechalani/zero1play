// Does one job away from the screen.
import { doJob, type JobRequest } from './jobs.ts';

/** The memory that holds the pictures and sounds in a result. Handing it over costs nothing, while copying takes long. */
function memoryIn(value: unknown, found = new Set<ArrayBuffer>()): Set<ArrayBuffer> {
  if (value instanceof Uint8Array) found.add(value.buffer as ArrayBuffer);
  else if (value instanceof Map) for (const item of value.values()) memoryIn(item, found);
  else if (typeof value === 'object' && value !== null) for (const item of Object.values(value)) memoryIn(item, found);
  return found;
}

self.addEventListener('message', ({ data }: MessageEvent<JobRequest>) => {
  doJob(data).then(
    (answer) => self.postMessage(answer, { transfer: [...memoryIn(answer)] }),
    // Nobody hears about an error in here, so say at least that there was one.
    () => self.postMessage(null),
  );
});
