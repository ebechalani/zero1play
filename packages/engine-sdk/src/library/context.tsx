import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { FileRef, Library } from '@zero1/core';

const LibraryContext = createContext<Library | null>(null);

/** Gives pictures and characters below it access to content. An activity with snapshots passes `withSnapshots(library, …)`. */
export function LibraryProvider({ library, children }: { library: Library; children: ReactNode }) {
  return <LibraryContext value={library}>{children}</LibraryContext>;
}

/** The content around this component. Renders again whenever content changes. */
export function useLibrary(): Library {
  const library = useContext(LibraryContext);
  if (!library) throw new Error('useLibrary needs a LibraryProvider above it.');
  const subscribe = useCallback((changed: () => void) => library.subscribe(changed), [library]);
  useSyncExternalStore(subscribe, () => library.revision);
  return library;
}

export interface FileUrl {
  /** Undefined while it is being looked up, and when it is missing. */
  url: string | undefined;
  /** There is no such file on this device. */
  missing: boolean;
}

/** The address of a file for `<img>` or `<audio>`. Known addresses are there at once, so nothing flashes. */
export function useFileUrl(file: FileRef | null | undefined): FileUrl {
  const library = useLibrary();
  const { revision } = library;
  const known = file ? library.fileUrlNow(file) : undefined;
  const [found, setFound] = useState<{ hash: string; url?: string } | null>(null);
  const open = file && !known ? file : null;

  useEffect(() => {
    if (!open) return;
    let current = true;
    library.fileUrl(open).then(
      (url) => current && setFound({ hash: open.hash, url }),
      () => current && setFound({ hash: open.hash }),
    );
    return () => {
      current = false;
    };
    // The hash stands for the file. A new revision may bring a file that was missing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [library, revision, open?.hash]);

  if (!file) return { url: undefined, missing: true };
  if (known) return { url: known, missing: false };
  const answer = found?.hash === file.hash ? found : null;
  return { url: answer?.url, missing: answer !== null && !answer.url };
}
