import { createMemoryStorage, StorageFullError, type WriteOp } from '@zero1/core';
import { guardStorage } from '@zero1/core/content/test-kit.ts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createNotes, hasOtherFacts } from './notes.ts';
import { noRoom } from './test-kit.ts';

afterEach(() => vi.restoreAllMocks());

/** Notes on a device that can run out of room. */
async function desk() {
  const memory = createMemoryStorage();
  const device = { isFull: false };
  const storage = guardStorage(memory, (call, args) => (device.isFull ? noRoom(call, args) : undefined));
  return { device, notes: await createNotes(storage), restart: () => createNotes(memory) };
}

describe('notes on pictures', () => {
  it('add names and facts, and keep what was there before', async () => {
    const { notes, restart } = await desk();
    await notes.annotate('cow', { name: { en: 'Bella' }, attributes: { color: 'brown' } });
    await notes.annotate('cow', { name: { fr: 'Marguerite' }, attributes: { age: 'old' } });
    await notes.toggleFavorite('cow');
    const expected = { id: 'cow', name: { en: 'Bella', fr: 'Marguerite' }, attributes: { color: 'brown', age: 'old' }, favorite: true, usedAt: null };
    expect(notes.getState().notes.get('cow')).toEqual(expected);
    expect((await restart()).getState().notes.get('cow')).toEqual(expected);
  });

  it('remember what was used, and leave everything else alone', async () => {
    const { notes, restart } = await desk();
    await notes.toggleFavorite('cow');
    await notes.touch(['cow', 'pig', 'cow']);
    await notes.touch([]);
    const { notes: all } = (await restart()).getState();
    expect([...all.values()]).toEqual([
      { id: 'cow', attributes: {}, favorite: true, usedAt: expect.any(String) },
      { id: 'pig', attributes: {}, favorite: false, usedAt: expect.any(String) },
    ]);
  });

  it('lose nothing when several changes come at once', async () => {
    const { notes, restart } = await desk();
    await Promise.all([notes.toggleFavorite('cow'), notes.annotate('cow', { name: { en: 'Bella' } }), notes.touch(['cow']), notes.toggleFavorite('cow'), notes.toggleFavorite('cow')]);
    expect((await restart()).getState().notes.get('cow')).toMatchObject({ favorite: true, name: { en: 'Bella' }, usedAt: expect.any(String) });
  });

  it('show what is saved when there is no room for more', async () => {
    const { device, notes } = await desk();
    await notes.toggleFavorite('cow');
    const before = notes.getState().notes;
    device.isFull = true;
    await expect(notes.toggleFavorite('cow')).rejects.toMatchObject({ name: 'StorageFullError' });
    await expect(notes.annotate('pig', { name: { en: 'Rosa' } })).rejects.toMatchObject({ name: 'StorageFullError' });
    expect(notes.getState().notes).toBe(before);
    // Not worth interrupting anybody.
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await notes.touch(['cow']);
    expect(warning).toHaveBeenCalledOnce();
    device.isFull = false;
    await notes.toggleFavorite('cow');
    expect(notes.getState().notes.get('cow')!.favorite).toBe(false);
  });

  it('that cannot be saved do not take others with them', async () => {
    const memory = createMemoryStorage();
    const notes = await createNotes(guardStorage(memory, async (call, [changed]) => {
      await Promise.resolve();
      if (call === 'atomic' && (changed as WriteOp[]).some((op) => 'put' in op && op.put.id === 'cow')) throw new StorageFullError();
    }));
    const [failed, saved] = await Promise.allSettled([notes.toggleFavorite('cow'), notes.toggleFavorite('pig')]);
    expect([failed.status, saved.status]).toEqual(['rejected', 'fulfilled']);
    expect([...notes.getState().notes.keys()]).toEqual(['pig']);
    expect([...(await createNotes(memory)).getState().notes.keys()]).toEqual(['pig']);
  });

  it('tell names and facts from everything else', async () => {
    const { notes } = await desk();
    const steps: [() => Promise<void>, boolean][] = [
      [() => notes.touch(['cow']), false],
      [() => notes.toggleFavorite('pig'), false],
      [() => notes.annotate('cow', { attributes: {} }), false],
      [() => notes.annotate('cow', { name: { en: 'Bella' } }), true],
      [() => notes.annotate('cow', { name: { en: 'Bella' } }), false],
      [() => notes.annotate('cow', { attributes: { color: 'brown' } }), true],
    ];
    for (const [change, isOther] of steps) {
      const before = notes.getState().notes;
      await change();
      expect(hasOtherFacts(notes.getState().notes, before)).toBe(isOther);
    }
  });
});

describe('collections of a teacher', () => {
  it('are saved, changed and deleted', async () => {
    const { device, notes, restart } = await desk();
    const pets = await notes.saveCollection({ name: '  Pets ', resourceIds: ['cat', 'dog'] });
    expect(pets).toMatchObject({ name: 'Pets', color: '#14B8A6' });
    const farm = await notes.saveCollection({ name: 'Farm', resourceIds: ['cow'], color: 'red' });
    const more = await notes.saveCollection({ ...pets, resourceIds: ['cat', 'dog', 'fish'] });
    expect(more.id).toBe(pets.id);
    expect((await restart()).getState().collections).toHaveLength(2);

    device.isFull = true;
    const before = notes.getState();
    await expect(notes.saveCollection({ name: 'Sea', resourceIds: [] })).rejects.toMatchObject({ name: 'StorageFullError' });
    expect(notes.getState()).toBe(before);
    await notes.removeCollection(pets.id);
    expect(notes.getState().collections).toEqual([farm]);
    expect((await restart()).getState().collections).toEqual([farm]);
  });
});
