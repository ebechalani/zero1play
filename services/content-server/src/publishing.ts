import { createPublisher, type Publisher, type PublishStore } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import type { ContentDatabase } from './database.ts';
import type { ContentFiles } from './files.ts';

/** The shared rules of publishing, on top of the database and folder of the demo server. */
export function createLocalPublisher(database: ContentDatabase, files: ContentFiles, signingKey: { keyId: string; privateKey: JsonWebKey }): Publisher {
  const store: PublishStore = {
    items: async () => database.items.list(),
    latest: async () => database.releases.list()[0]?.manifest ?? null,
    release: async (number) => database.releases.list().find((row) => row.manifest.release === number)?.manifest ?? null,
    readFile: files.read,
    missing: files.missing,
    writeFile: (hash, bytes) => files.write(hash, bytes),
    writeChannel: files.writeChannel,
    record: async ({ manifest, manifestHash, restoredFrom, who }) => {
      database.releases.add({ manifest, manifestHash, restoredFrom, publishedBy: who });
      const detail = restoredFrom ? `release ${manifest.release} from ${restoredFrom}` : `release ${manifest.release}`;
      database.log(who, restoredFrom ? 'restore-release' : 'publish', null, null, detail);
    },
  };
  return createPublisher({ store, engines: ENGINES, signingKey });
}
