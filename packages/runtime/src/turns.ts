// Changes to things that belong together, one after the other, also between several windows of the app.
import { newId, type WriteOp, type ZeroStorage } from '@zero1/core';
import { createQueue } from '@zero1/core/storage/queue.ts';

export interface Turns {
  /** Runs `work` when it is its turn, with everything in memory as it is stored. */
  take<T>(work: () => Promise<T>): Promise<T>;
  /** Stores every change or none of them. Only for work that has its turn. */
  write(ops: WriteOp[]): Promise<void>;
}

const adds = (op: WriteOp) => 'put' in op || ('kv' in op && op.value !== undefined);

/**
 * Every window keeps in memory what it shows, and a browser can have several of them open.
 * So each change leaves a mark. Whoever finds the mark of another window calls `reload`
 * first, which reads everything again. Otherwise an old window would put what it still
 * remembers over newer work.
 */
export async function createTurns(storage: ZeroStorage, name: string, reload: () => Promise<void>): Promise<Turns> {
  const key = `changed:${name}`;
  const inTurn = createQueue();
  let known: unknown;
  const leaveMark = async () => {
    known = newId('change');
    // Without a mark everybody reads everything again each time, which is slower and just as right.
    await storage.kv.set(key, known).catch(() => {});
  };

  known = await storage.kv.get(key);
  if (known === undefined) await leaveMark();
  return {
    take: (work) =>
      inTurn(name, async () => {
        const mark = await storage.kv.get(key);
        // Without a mark it can be that nothing can be read at the moment. Then whoever is here goes on with what is in memory.
        if (mark === undefined) await reload().catch((error: unknown) => console.error('It could not be read what is stored.', error));
        else if (mark !== known) await reload();
        known = mark;
        return work();
      }),
    async write(ops) {
      if (ops.some(adds)) {
        const mark = newId('change');
        await storage.atomic([...ops, { kv: key, value: mark }]);
        known = mark;
      } else {
        // Deleting works on a full device as well, where there may be no room for a mark any more.
        await storage.atomic([...ops, { kv: key, value: undefined }]);
        await leaveMark();
      }
    },
  };
}
