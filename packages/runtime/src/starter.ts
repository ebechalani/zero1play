// What ships inside the app, so that it works from the very first start: the collection, and in the
// apps that people install every pack as well, because many of their computers have no internet.
import {
  MIME_EXTENSIONS,
  sha256,
  zPackManifest,
  zPackSummary,
  zReleaseManifest,
  type FileRef,
  type PackManifest,
  type PackSummary,
  type ReleaseManifest,
  type StoredBlob,
} from '@zero1/core';

/** Files that ship inside the app and can be used from where they are. */
export interface StarterFiles {
  has(hash: string): boolean;
  url(hash: string): string;
  /** Undefined when the file cannot be reached right now, such as on a website without a network. */
  read(hash: string): Promise<StoredBlob | undefined>;
}

interface StarterPack {
  summary: PackSummary;
  manifest: PackManifest;
}

export interface Starter extends StarterPack {
  release: ReleaseManifest;
  /** Themed packs that are inside the app as well. */
  packs: StarterPack[];
  files: StarterFiles;
}

/** Name of a file inside the starter folder. The extension tells web servers its type. */
export const starterFileName = (file: Pick<FileRef, 'hash' | 'mime'>) => `${file.hash}.${MIME_EXTENSIONS[file.mime]}`;

/** Reads the collection inside the app. Returns null when it is missing or damaged. */
export async function loadStarter(baseUrl: string): Promise<Starter | null> {
  const at = (path: string) => new URL(path, new URL(baseUrl, document.baseURI)).href;
  const atFile = (file: Pick<FileRef, 'hash' | 'mime'>) => at(`files/${starterFileName(file)}`);
  const open = async (described: unknown): Promise<StarterPack> => {
    const summary = zPackSummary.parse(described);
    const response = await fetch(atFile({ hash: summary.manifest.hash, mime: 'application/json' }));
    return { summary, manifest: zPackManifest.parse(await response.json()) };
  };
  try {
    const response = await fetch(at('index.json'));
    if (!response.ok) return null;
    const index = (await response.json()) as { release: unknown; summary: unknown; packs?: unknown[] };
    const [collection, ...packs] = await Promise.all([
      open(index.summary),
      // The app is worth starting without one of its packs.
      ...(index.packs ?? []).map((pack) =>
        open(pack).catch((error: unknown) => {
          console.error('A pack inside the app could not be read.', error);
          return null;
        }),
      ),
    ]);
    const readable = packs.filter((pack) => pack !== null);
    const files = new Map([collection, ...readable].flatMap(({ manifest }) => manifest.files).map((file) => [file.hash, file]));
    return {
      release: zReleaseManifest.parse(index.release),
      ...collection,
      packs: readable,
      files: {
        has: (hash) => files.has(hash),
        url: (hash) => atFile(files.get(hash)!),
        async read(hash) {
          const file = files.get(hash);
          const found = file && (await fetch(atFile(file)).catch(() => undefined));
          if (!found?.ok) return undefined;
          const bytes = new Uint8Array(await found.arrayBuffer());
          // Many web servers answer with their start page when a file is gone.
          return (await sha256(bytes)) === hash ? { bytes, mime: file!.mime } : undefined;
        },
      },
    };
  } catch (error) {
    console.error('The starter collection could not be read.', error);
    return null;
  }
}
