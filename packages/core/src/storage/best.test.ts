import 'fake-indexeddb/auto';
import { deleteDB } from 'idb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openBestStorage } from './best.ts';
import { StorageFullError } from './errors.ts';

describe('openBestStorage', () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    await deleteDB('best');
  });

  it('uses IndexedDB, and asks for persistence without waiting for the answer', async () => {
    const persist = vi.fn(() => new Promise<boolean>(() => {}));
    vi.stubGlobal('navigator', { storage: { persist } });
    const { storage, durable, reason } = await openBestStorage({ name: 'best' });
    expect([storage.kind, durable, reason]).toEqual(['indexeddb', true, undefined]);
    expect(persist).toHaveBeenCalledTimes(1);
    await storage.close();
  });

  it('does not mind a browser that cannot promise anything', async () => {
    vi.stubGlobal('navigator', { storage: { persist: () => Promise.reject(new TypeError('not allowed here')) } });
    const { storage, durable } = await openBestStorage({ name: 'best' });
    expect(durable).toBe(true);
    await storage.close();

    vi.stubGlobal('navigator', {});
    const second = await openBestStorage({ name: 'best' });
    expect(await second.storage.persist()).toBe(false);
    expect(await second.storage.estimate()).toEqual({ usage: null, quota: null });
    await second.storage.close();
  });

  it('falls back to memory and says so when there is no IndexedDB', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const { storage, durable, reason } = await openBestStorage({ name: 'best' });
    expect([storage.kind, durable]).toEqual(['memory', false]);
    expect(reason).toBeInstanceOf(Error);
    await storage.kv.set('volume', 1);
    expect(await storage.kv.get('volume')).toBe(1);
  });

  it('knows when a full disk is the reason', async () => {
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('no room', 'QuotaExceededError');
    });
    const { durable, reason } = await openBestStorage({ name: 'best' });
    expect(durable).toBe(false);
    expect(reason).toBeInstanceOf(StorageFullError);
  });
});
