import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { EngineRegistry, FileRef, LocalCollection, Mime, ResourceNote } from '@zero1/core';
import type { PlayerSettings } from '@zero1/player';
import { useStore, type StoreApi } from 'zustand';

export interface StudioNotesState {
  notes: ReadonlyMap<string, ResourceNote>;
  collections: LocalCollection[];
}

/** What somebody adds to the library for themselves: favourites, own names and facts, own collections. */
export interface StudioNotes extends StoreApi<StudioNotesState> {
  annotate(resourceId: string, change: Partial<Omit<ResourceNote, 'id'>>): Promise<void>;
  toggleFavorite(resourceId: string): Promise<void>;
  /** Remembers what was used, for the shelf "Used lately". */
  touch(resourceIds: string[]): Promise<void>;
  saveCollection(collection: Partial<LocalCollection> & Pick<LocalCollection, 'name' | 'resourceIds'>): Promise<LocalCollection>;
  removeCollection(id: string): Promise<void>;
}

/**
 * What the studio needs from the app around it. In the app of the teachers this is their own
 * device; in the portal of the administrators it is the central library.
 */
export interface StudioHost {
  engines: EngineRegistry;
  notes: StudioNotes;
  /** Keeps a recording or a cover, and returns the pointer to it. */
  storeFile(bytes: Uint8Array, mime: Mime, details?: Partial<FileRef>): Promise<FileRef>;
  /** How games are played on this device, for the preview. */
  playerSettings?: Partial<PlayerSettings>;
  /** Who plays along in the preview when the activity leaves it to the child. */
  companion?: string;
}

const HostContext = createContext<StudioHost | null>(null);

/** Goes around every screen that uses the studio or the picture picker, inside a `LibraryProvider`. */
export function StudioProvider({ engines, notes, storeFile, playerSettings, companion, children }: StudioHost & { children: ReactNode }) {
  const host = useMemo(() => ({ engines, notes, storeFile, playerSettings, companion }), [engines, notes, storeFile, playerSettings, companion]);
  return <HostContext value={host}>{children}</HostContext>;
}

export function useStudio(): StudioHost {
  const host = useContext(HostContext);
  if (!host) throw new Error('useStudio needs a StudioProvider above it.');
  return host;
}

export const useStudioNotes = <T,>(select: (state: StudioNotesState) => T): T => useStore(useStudio().notes, select);
