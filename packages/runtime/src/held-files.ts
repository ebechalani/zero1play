/** Files that are needed although no saved document mentions them yet. The clean-up leaves them alone. */
export interface HeldFiles {
  /** Every hash that is held right now. */
  all(): string[];
  /** Holds files until the returned function is called, or until the app closes. */
  hold(hashes: Iterable<string>): () => void;
}

export function createHeldFiles(): HeldFiles {
  // One list for everybody who holds something, because two of them can hold the same file.
  const lists = new Set<string[]>();
  return {
    all: () => [...lists].flat(),
    hold(hashes) {
      const list = [...hashes];
      lists.add(list);
      return () => void lists.delete(list);
    },
  };
}
