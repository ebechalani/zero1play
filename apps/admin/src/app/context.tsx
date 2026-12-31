import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { AdminItem, AdminUser, ItemKind } from '@zero1/core';
import { useStore } from 'zustand';
import type { Workspace } from './workspace.ts';

interface Portal {
  workspace: Workspace;
  user: AdminUser;
  signOut(): Promise<void>;
}
const PortalContext = createContext<Portal | null>(null);

export function PortalProvider({ workspace, user, signOut, children }: Portal & { children: ReactNode }) {
  const portal = useMemo(() => ({ workspace, user, signOut }), [workspace, user, signOut]);
  return <PortalContext value={portal}>{children}</PortalContext>;
}

export function usePortal(): Portal {
  const portal = useContext(PortalContext);
  if (!portal) throw new Error('usePortal needs a PortalProvider above it.');
  return portal;
}
export const useWorkspace = () => usePortal().workspace;

const NONE: ReadonlyMap<string, AdminItem> = new Map();

export const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
/** All items of a kind, in the order of their ids. Changes with every save. */
export function useItems<K extends ItemKind>(kind: K): AdminItem<K>[] {
  const items = useStore(useWorkspace(), (state) => state.items.get(kind)) ?? NONE;
  return useMemo(() => [...items.values()].sort(byId) as AdminItem<K>[], [items]);
}
export function useItem<K extends ItemKind>(kind: K, id: string | null | undefined): AdminItem<K> | undefined {
  return useStore(useWorkspace(), (state) => (id ? (state.items.get(kind)?.get(id) as AdminItem<K> | undefined) : undefined));
}

/** The release that everybody has now. */
export const useCurrentRelease = () => useStore(useWorkspace(), ({ releases }) => releases.find((release) => release.current));
