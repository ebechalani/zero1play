import { useCallback, useMemo, useRef, useState } from 'react';

export interface Selection {
  chosen: ReadonlySet<string>;
  /** `range` takes everything between the last one and this one along. */
  toggle(id: string, range?: boolean): void;
  set(ids: Iterable<string>): void;
}

/** Choosing several things out of a list, like files on a computer. The functions never change. */
export function useSelection(ids: readonly string[]): Selection {
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const list = useRef(ids);
  list.current = ids;
  const last = useRef<string | null>(null);
  const toggle = useCallback((id: string, range = false) => {
    const from = range && last.current !== null ? list.current.indexOf(last.current) : -1;
    const to = list.current.indexOf(id);
    last.current = id;
    setChosen((before) => {
      const next = new Set(before);
      if (from !== -1 && to !== -1) list.current.slice(Math.min(from, to), Math.max(from, to) + 1).forEach((one) => next.add(one));
      else if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  const set = useCallback((all: Iterable<string>) => setChosen(new Set(all)), []);
  return useMemo(() => ({ chosen, toggle, set }), [chosen, toggle, set]);
}
