import { useMemo, useState, type ReactNode } from 'react';
import { AudioProvider, createSilentEngine } from '@zero1/audio';
import { newId, type LocalCollection, type ResourceNote } from '@zero1/core';
import { LibraryProvider } from '@zero1/engine-sdk';
import { demoFile, type DemoLibrary } from '@zero1/engine-sdk/harness.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { LocaleProvider } from '@zero1/i18n';
import { UiProvider } from '@zero1/ui';
import { createStore } from 'zustand/vanilla';
import { StudioProvider, type StudioNotes, type StudioNotesState } from '../host.tsx';
import { contentLibrary, NOW } from './content.ts';

export function memoryNotes(): StudioNotes {
  const store = createStore<StudioNotesState>(() => ({ notes: new Map(), collections: [] }));
  const annotate = async (id: string, change: Partial<Omit<ResourceNote, 'id'>>) =>
    store.setState((state) => {
      const note = state.notes.get(id) ?? { id, attributes: {}, favorite: false, usedAt: null };
      return { notes: new Map([...state.notes, [id, { ...note, ...change, name: { ...note.name, ...change.name }, attributes: { ...note.attributes, ...change.attributes } }]]) };
    });
  return Object.assign(store, {
    annotate,
    toggleFavorite: (id: string) => annotate(id, { favorite: !store.getState().notes.get(id)?.favorite }),
    touch: async (ids: string[]) => void ids.forEach((id) => void annotate(id, { usedAt: new Date().toISOString() })),
    async saveCollection(input: Partial<LocalCollection> & Pick<LocalCollection, 'name' | 'resourceIds'>) {
      const collection: LocalCollection = { color: '#14B8A6', updatedAt: NOW, ...input, id: input.id ?? newId('set') };
      store.setState((state) => ({ collections: [...state.collections.filter(({ id }) => id !== collection.id), collection] }));
      return collection;
    },
    async removeCollection(id: string) {
      store.setState((state) => ({ collections: state.collections.filter((collection) => collection.id !== id) }));
    },
  });
}

/** Everything around a part of the studio, so that a demo shows it alone. */
export function StudioDemo({ children, library: given, notes: givenNotes }: { children: ReactNode; library?: DemoLibrary; notes?: StudioNotes }) {
  const lang = (new URLSearchParams(location.search).get('lang') ?? 'en') as 'en' | 'fr' | 'ar';
  const [library] = useState(() => given ?? contentLibrary());
  const [notes] = useState(() => givenNotes ?? memoryNotes());
  const audio = useMemo(() => createSilentEngine(), []);
  return (
    <LocaleProvider lang={lang}>
      <AudioProvider engine={audio}>
        <UiProvider>
          <LibraryProvider library={library}>
            <StudioProvider engines={ENGINES} notes={notes} storeFile={async (bytes, mime, details) => ({ ...demoFile(URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: mime }))), ...details, mime, bytes: bytes.length })}>
              {children}
            </StudioProvider>
          </LibraryProvider>
        </UiProvider>
      </AudioProvider>
    </LocaleProvider>
  );
}
