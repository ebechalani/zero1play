import { useCallback, useMemo, useState } from 'react';
import { AdminError, ITEM_SCHEMAS, type AdminItem, type ItemData, type ItemKind, type Status } from '@zero1/core';
import { useItem, useWorkspace } from '../app/context.tsx';
import { useAttempt } from '../app/errors.ts';

export interface DraftOptions {
  status?: Status;
  inCore?: boolean;
}

/** One item that somebody is changing. Nothing reaches the server before `save()`. */
export interface Draft<K extends ItemKind> {
  kind: K;
  id: string;
  /** What is saved, or undefined for something new. */
  saved: AdminItem<K> | undefined;
  /** The version the changes build on, or null for something new. */
  base: number | null;
  data: ItemData<K>;
  /** `published` means: goes out with the next release. */
  status: Status;
  /** In the library that everybody has. Otherwise it only travels in packs that list it. */
  inCore: boolean;
  change(change: Partial<ItemData<K>> | ((data: ItemData<K>) => ItemData<K>)): void;
  setStatus(status: Status): void;
  setInCore(inCore: boolean): void;
  isDirty: boolean;
  isSaving: boolean;
  /** What is not right yet, by the path of the field, such as `name.en`. */
  problems: ReadonlyMap<string, 'missing' | 'invalid'>;
  /** True when it is saved. A failure is explained on the screen. */
  save(): Promise<boolean>;
  /** Somebody else saved a newer version while this one was being edited. */
  conflict: boolean;
  /** `mine` saves over the newer version, `theirs` continues with it. */
  resolve(keep: 'mine' | 'theirs'): Promise<boolean>;
  /** Throws the changes away and shows what is saved now. */
  reset(): void;
}

interface Edit<K extends ItemKind> {
  data: ItemData<K>;
  status: Status;
  inCore: boolean;
  /** The version the changes started from. */
  base: number | null;
}

const isEmpty = (value: unknown) => value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Edits an item, or something new made by `create`. Use the id as the `key` of the
 * component that calls this, so another item starts afresh.
 */
export function useDraft<K extends ItemKind>(kind: K, id: string, create?: () => ItemData<K>, options: DraftOptions = {}): Draft<K> | null {
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const saved = useItem(kind, id);
  const startFrom = (item: AdminItem<K> | undefined): Edit<K> | null => {
    if (item) return { data: item.data, status: item.status, inCore: item.inCore, base: item.version };
    return create ? { data: create(), status: options.status ?? 'draft', inCore: options.inCore ?? true, base: null } : null;
  };
  const [edit, setEdit] = useState(() => startFrom(saved));
  const [isSaving, setIsSaving] = useState(false);
  const [conflict, setConflict] = useState(false);

  const problems = useMemo(() => {
    const result = edit && ITEM_SCHEMAS[kind].safeParse(edit.data);
    if (!result || result.success) return new Map<string, 'missing' | 'invalid'>();
    return new Map(result.error.issues.map(({ path }) => [path.join('.'), isEmpty(path.reduce<unknown>((value, key) => (value as Record<PropertyKey, unknown> | undefined)?.[key], edit!.data)) ? 'missing' : 'invalid'] as const));
  }, [kind, edit]);

  const store = useCallback(
    async (from: Edit<K>): Promise<boolean> => {
      setIsSaving(true);
      try {
        const item = await workspace.save<K>({ kind, id, data: from.data, status: from.status, inCore: from.inCore, baseVersion: from.base });
        // Whatever was typed while it was being saved stays, and now builds on the new version.
        setEdit((now) => (now && !same(now.data, from.data) ? { ...now, base: item.version } : { data: item.data, status: now?.status ?? item.status, inCore: now?.inCore ?? item.inCore, base: item.version }));
        return true;
      } catch (error) {
        // Nobody can choose between two versions before the other one is here. Until then the next save asks again.
        if (error instanceof AdminError && error.code === 'conflict') setConflict((await attempt(() => workspace.load().then(() => true))) ?? false);
        else await attempt(() => Promise.reject(error));
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [workspace, kind, id, attempt],
  );

  if (!edit) return null;
  const isDirty = !saved || !same([edit.data, edit.status, edit.inCore], [saved.data, saved.status, saved.inCore]);
  return {
    kind, id, saved, problems, isDirty, isSaving, conflict,
    base: edit.base,
    data: edit.data,
    status: edit.status,
    inCore: edit.inCore,
    change: (change) => setEdit((now) => now && { ...now, data: typeof change === 'function' ? change(now.data) : { ...now.data, ...change } }),
    setStatus: (status) => setEdit((now) => now && { ...now, status }),
    setInCore: (inCore) => setEdit((now) => now && { ...now, inCore }),
    save: () => store(edit),
    async resolve(keep) {
      setConflict(false);
      const newest = workspace.item(kind, id);
      if (keep === 'mine') return store({ ...edit, base: newest?.version ?? null });
      setEdit(startFrom(newest));
      return true;
    },
    reset: () => setEdit(startFrom(workspace.item(kind, id))),
  };
}
