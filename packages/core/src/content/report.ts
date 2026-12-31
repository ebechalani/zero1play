import { filesUsedBy, STORES_WITH_FILES } from './cleaning.ts';
import { sumBytes } from './files.ts';
import type { Shelf } from './shelf.ts';
import type { StorageReport } from './types.ts';

/** Measures what is stored, and for whom. */
export async function measureStorage({ storage, content, getState }: Shelf): Promise<StorageReport> {
  const users = new Map<string, Set<string>>();
  for (const { id, summary, manifest } of [...content.packs.values(), ...content.previous.values()]) {
    for (const { hash } of [summary.manifest, ...manifest.files]) users.set(hash, (users.get(hash) ?? new Set()).add(id));
  }
  const saved = await filesUsedBy(storage, STORES_WITH_FILES.filter((name) => name !== 'packs' && name !== 'previousPacks' && name !== 'pictures'));
  const painted = await filesUsedBy(storage, ['pictures']);
  const perPack = new Map(getState().installed.map(({ id }) => [id, 0]));
  const report = { shared: 0, activities: 0, pictures: 0, other: 0 };
  const stored = await storage.blobs.list();
  for (const { hash, bytes } of stored) {
    const [id, ...others] = users.get(hash) ?? [];
    if (saved.has(hash)) report.activities += bytes;
    else if (painted.has(hash)) report.pictures += bytes;
    else if (id === undefined) report.other += bytes;
    else if (others.length === 0) perPack.set(id, perPack.get(id)! + bytes);
    else report.shared += bytes;
  }
  return { packs: [...perPack].map(([id, bytes]) => ({ id, bytes })), ...report, total: sumBytes(stored) };
}
