import { createMemoryStorage, type LostDocument, type ZeroStorage } from '@zero1/core';
import { guardStorage } from '@zero1/core/content/test-kit.ts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { withGate, withRepair } from './safe-storage.ts';

const NOTE = { id: 'cow', attributes: {}, favorite: true, usedAt: null };
const PIG = { ...NOTE, id: 'pig' };
beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

/** A storage in which the note about the cow is damaged. `canRepair` says whether repairing helps. */
function damaged(canRepair = true) {
  const memory = createMemoryStorage();
  const repairs = { count: 0 };
  const broken: ZeroStorage = {
    ...memory,
    async repair() {
      repairs.count += 1;
      if (!canRepair) return [];
      const found: LostDocument[] = (await memory.docs('notes').get('cow')) ? [{ store: 'notes', id: 'cow' }] : [];
      await memory.docs('notes').delete('cow');
      return found;
    },
  };
  const isDamaged = async () => (await memory.docs('notes').get('cow')) !== undefined;
  const storage = guardStorage(broken, async (call, [first]) => {
    const isRead = call === 'notes.getAll' || call === 'notes.findBy' || (call === 'notes.get' && first === 'cow');
    if (isRead && (await isDamaged())) throw new Error('Failed to read large IndexedDB value');
  });
  return { memory, storage, repairs };
}

describe('a damaged document', () => {
  it('is removed, reported, and the rest is there', async () => {
    const { memory, storage, repairs } = damaged();
    await memory.docs('notes').putMany([NOTE, PIG]);
    const lost: LostDocument[] = [];
    const safe = withRepair(storage, (documents) => lost.push(...documents));
    // Several readers find it at the same time.
    const [all, found, cow] = await Promise.all([safe.docs('notes').getAll(), safe.docs('notes').findBy('id', 'pig'), safe.docs('notes').get('cow')]);
    expect([all, found, cow]).toEqual([[PIG], [PIG], undefined]);
    expect(lost).toEqual([{ store: 'notes', id: 'cow' }]);
    expect(repairs.count).toBe(1);
    expect(await safe.docs('notes').getAll()).toEqual([PIG]);
  });

  it('is an error when repairing does not help', async () => {
    const { memory, storage, repairs } = damaged(false);
    await memory.docs('notes').put(NOTE);
    const safe = withRepair(storage, () => {});
    await expect(safe.docs('notes').getAll()).rejects.toThrow('Failed to read');
    await expect(safe.docs('notes').getAll()).rejects.toThrow('Failed to read');
    expect(repairs.count).toBe(2);
    // Everything else goes on as usual.
    await safe.docs('notes').put(PIG);
    expect(await safe.docs('notes').get('pig')).toEqual(PIG);
  });
});

describe('a value that cannot be read', () => {
  it('counts as never saved, unless it works the second time', async () => {
    const memory = createMemoryStorage();
    await memory.kv.set('settings', { music: 0 });
    let failures = 1;
    const storage = withRepair(guardStorage(memory, (call) => {
      if (call === 'kv.get' && failures-- > 0) throw new Error('Unreadable');
    }), () => {});
    expect(await storage.kv.get('settings')).toEqual({ music: 0 });
    failures = 2;
    expect(await storage.kv.get('settings')).toBeUndefined();
    expect(await storage.kv.get('settings')).toEqual({ music: 0 });
  });
});

describe('erasing', () => {
  it('waits for what is being written, and lets nothing in afterwards', async () => {
    const memory = createMemoryStorage();
    let arrive = () => {};
    const slowly = new Promise<void>((resolve) => (arrive = resolve));
    const storage = withGate(guardStorage(memory, (call) => (call === 'blobs.put' ? slowly : undefined)));
    const written = storage.blobs.put('a'.repeat(64), { bytes: new Uint8Array(3), mime: 'image/png' });
    let isErased = false;
    const erased = storage.erase().then(() => (isErased = true));
    const settled = vi.fn();
    for (const late of [
      storage.kv.set('settings', {}),
      storage.kv.delete('settings'),
      storage.atomic([{ kv: 'active-profile', value: 'x' }]),
      storage.docs('notes').put(NOTE),
      storage.docs('notes').putMany([NOTE]),
      storage.docs('notes').delete('cow'),
      storage.docs('notes').deleteMany(['cow']),
      storage.docs('notes').clear(),
      storage.blobs.delete([]),
    ]) void late.then(settled, settled);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(isErased).toBe(false);
    arrive();
    await Promise.all([written, erased]);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(settled).not.toHaveBeenCalled();
    expect(await memory.blobs.list()).toEqual([]);
    expect(await memory.docs('notes').getAll()).toEqual([]);
    expect(await memory.kv.get('settings')).toBeUndefined();
    // Reading still works, for the screens that are open until the app starts again.
    expect(await storage.docs('notes').getAll()).toEqual([]);
  });

  it('that fails lets everybody go on in the same order', async () => {
    const memory = createMemoryStorage();
    const storage = withGate({ ...memory, erase: async () => Promise.reject(new Error('Busy')) });
    const erasing = storage.erase();
    const waiting = [storage.kv.set('settings', 1), storage.kv.set('settings', 2)];
    await expect(erasing).rejects.toThrow('Busy');
    await Promise.all(waiting);
    expect(await memory.kv.get('settings')).toBe(2);
    await storage.kv.set('settings', 3);
    expect(await memory.kv.get('settings')).toBe(3);
  });
});
