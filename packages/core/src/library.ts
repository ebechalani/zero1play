import type { Activity, Catalog, FileRef, Mission, Resource, Sequence } from './schema/index.ts';
import type { StoredBlob } from './storage/types.ts';

/**
 * Read access to content. The student app backs it with installed packs, the
 * admin portal with live drafts; games and the studio cannot tell the difference.
 */
export interface Library {
  readonly catalog: Catalog;
  resources(): Resource[];
  resource(id: string): Resource | undefined;
  activities(): Activity[];
  activity(id: string): Activity | undefined;
  sequences(): Sequence[];
  missions(): Mission[];
  /** A URL for `<img>`, `<audio>` or `fetch`. Rejects when the file is not available. */
  fileUrl(file: FileRef): Promise<string>;
  /** The same URL when it is already known, so pictures can render without a flash. */
  fileUrlNow(file: FileRef): string | undefined;
  fileBytes(file: FileRef): Promise<StoredBlob | undefined>;
  /** Called after content changes. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void;
  /** Changes whenever content changes. */
  readonly revision: number;
}

/** A library where some resources are pinned to the copies saved inside an activity. */
export function withSnapshots(library: Library, snapshots: Resource[]): Library {
  if (snapshots.length === 0) return library;
  const pinned = new Map(snapshots.map((resource) => [resource.id, resource]));
  return new Proxy(library, {
    get(target, key) {
      if (key === 'resource') return (id: string) => pinned.get(id) ?? target.resource(id);
      if (key === 'resources') {
        return () => [...target.resources().filter((resource) => !pinned.has(resource.id)), ...pinned.values()];
      }
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
