import { releaseSigningPayload, type PackSummary, type ReleaseManifest } from '../schema/index.ts';
import { verifyText } from '../util/hash.ts';
import type { ContentClient, PublishedManifest } from './client.ts';
import { tooOldFor } from './compat.ts';
import { inParallel } from './download.ts';
import { ContentError, toContentError } from './errors.ts';
import { CONTENT_KEYS } from './keys.ts';
import type { Shelf } from './shelf.ts';
import type { ContentOffer } from './types.ts';

/** Asks the server what is new. Resolves to null when it cannot be reached. */
export async function lookForNews(shelf: Shelf): Promise<ContentOffer | null> {
  const { client, channel, trustedKeys, now } = shelf;
  await shelf.load();
  if (!client) return null;
  try {
    const pointer = await client.getChannel(channel);
    if (!(await verifyText(releaseSigningPayload(pointer), pointer.signature, trustedKeys))) {
      throw new ContentError('untrusted', `Release ${pointer.release} is not signed with a key this app knows`);
    }
    const release = await client.getRelease(pointer);
    const manifests = await fetchManifests(shelf, client, release);
    return await shelf.change(async () => {
      // A cache on the way can answer with an older release than the one we have seen.
      if (!shelf.latest || release.release >= shelf.latest.release) {
        shelf.latest = release;
        shelf.manifests = manifests;
      }
      const lastCheckedAt = now();
      // Only a date to show. Not being able to save it is no reason to hide the news.
      await shelf.save([{ kv: CONTENT_KEYS.lastCheckedAt, value: lastCheckedAt }]).catch(() => {});
      // That an update was taken back is worth knowing for longer than until the next check.
      const { error } = shelf.getState();
      await shelf.refresh({ lastCheckedAt, error: error?.code === 'rolled-back' ? error : null });
      return shelf.getState().offer;
    });
  } catch (reason) {
    const error = toContentError(reason);
    if (error.code === 'offline') return null;
    shelf.show({ error });
    throw error;
  }
}

/** Fetches the manifests of everything that is new, to tell how much there is to download. */
async function fetchManifests(shelf: Shelf, client: ContentClient, release: ReleaseManifest): Promise<Shelf['manifests']> {
  const found = new Map<string, PublishedManifest | null>();
  const isNew = ({ id, manifest }: PackSummary) => shelf.content.packs.get(id)?.summary.manifest.hash !== manifest.hash;
  let isReachable = true;
  await inParallel(
    release.packs.filter((summary) => isNew(summary) && !tooOldFor(summary.requires, shelf.versions)),
    async (summary) => {
      if (!isReachable) return;
      try {
        found.set(summary.manifest.hash, (await shelf.knownManifest(summary)) ?? (await client.getPack(summary)));
      } catch (error) {
        // One pack with a problem does not hide the others. Installing it will tell what is wrong.
        const { code } = toContentError(error);
        if (code === 'incompatible') found.set(summary.manifest.hash, null);
        if (code === 'offline') isReachable = false;
      }
    },
  );
  return found;
}
