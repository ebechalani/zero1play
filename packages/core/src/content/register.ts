import { z } from 'zod';
import { zInstalledPack, type InstalledPack } from '../schema/index.ts';
import type { WriteOp } from '../storage/types.ts';
import type { Content } from './installed.ts';
import { CONTENT_KEYS } from './keys.ts';
import type { Shelf } from './shelf.ts';

/*
 * Browsers are known to lose a large document now and then, and those of packs are the
 * largest of all. This short register of them is enough to make one again, because the
 * manifest of a pack is also stored as a file.
 */

const zEntries = z.array(zInstalledPack.omit({ manifest: true }));
const zRegister = z.object({ packs: zEntries, previousPacks: zEntries });
export type Register = z.infer<typeof zRegister>;
export type RegisterEntry = Register['packs'][number];

export function registerOf({ packs, previous }: Content): Register {
  const entryOf = (pack: InstalledPack): RegisterEntry => {
    const { manifest: _, ...entry } = pack;
    return entry;
  };
  const entries = (list: InstalledPack[]) => list.map(entryOf).sort((a, b) => (a.id < b.id ? -1 : 1));
  return {
    // The collection inside the app has no document that could get lost.
    packs: entries([...packs.values()].filter(({ source }) => source !== 'starter')),
    previousPacks: entries([...previous.values()]),
  };
}

/** Belongs to every change of what is installed. */
export function saveRegister(content: Content): WriteOp {
  return { kv: CONTENT_KEYS.register, value: registerOf(content) };
}

export function readRegister(saved: unknown): Register {
  return zRegister.safeParse(saved).data ?? { packs: [], previousPacks: [] };
}

/**
 * Reads the packs of one store, and makes those again whose document is gone. The
 * result also names the ones that are `lost`, because their manifest is gone as well.
 */
export async function readPacks(
  shelf: Shelf,
  store: keyof Register,
  entries: RegisterEntry[],
  tryTo: <T>(work: Promise<T>) => Promise<T | undefined>,
): Promise<{ packs: InstalledPack[]; lost: RegisterEntry[] }> {
  const docs = shelf.storage.docs(store);
  const intact = await docs.getAll().catch(async (error: unknown) => {
    if (entries.length === 0) throw error;
    // A single lost document makes the whole list fail. The others can still be read one by one.
    const each = await Promise.all(entries.map(({ id }) => docs.get(id).catch(() => undefined)));
    return each.filter((doc) => doc !== undefined);
  });
  const ids = new Set(intact.map(({ id }) => id));
  const recovered: InstalledPack[] = [];
  const lost: RegisterEntry[] = [];
  for (const entry of entries.filter(({ id }) => !ids.has(id))) {
    const known = await tryTo(shelf.knownManifest(entry.summary));
    if (known) recovered.push({ ...entry, manifest: known.manifest });
    // Not there, which is something else than a storage that cannot be read right now.
    else if (known === null) lost.push(entry);
  }
  // If this fails, the next start does all of it once more.
  if (recovered.length > 0) await docs.putMany(recovered).catch(() => {});
  return { packs: [...intact, ...recovered], lost };
}
