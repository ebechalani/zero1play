import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { ContentState, Lang, LocalizedText, Profile } from '@zero1/core';
import { LocaleProvider } from '@zero1/i18n';
import { useStore } from 'zustand';
import type { Zero1App } from './app.ts';
import type { NotesState } from './notes.ts';
import type { PicturesState } from './pictures.ts';
import type { Signal } from './platform/index.ts';
import type { ProfilesState } from './profiles.ts';
import type { ProgressState } from './progress.ts';
import type { Settings } from './settings.ts';
import type { WorkshopState } from './workshop.ts';

const AppContext = createContext<Zero1App | null>(null);

export function useApp(): Zero1App {
  const app = useContext(AppContext);
  if (!app) throw new Error('useApp needs an AppProvider above it.');
  return app;
}

/** Gives screens access to the app and shows interface texts in the chosen language. */
export function AppProvider({ app, children }: { app: Zero1App; children: ReactNode }) {
  const lang = useStore(app.settings, (settings) => settings.lang);
  const numerals = useStore(app.settings, (settings) => settings.numerals);
  const tashkeel = useStore(app.settings, (settings) => settings.tashkeel);
  const revision = useSyncExternalStore(app.library.subscribe, () => app.library.revision);
  // An administrator can reword interface texts without a new version of the app.
  const overrides = useMemo(
    () => new Map<string, LocalizedText>(app.library.catalog.translations.map(({ id, text }) => [id, text])),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the catalogue
    [app, revision],
  );
  return (
    <AppContext value={app}>
      <LocaleProvider lang={lang} numerals={numerals} tashkeel={tashkeel} overrides={overrides}>
        {children}
      </LocaleProvider>
    </AppContext>
  );
}

export const useSettings = <T,>(select: (settings: Settings) => T): T => useStore(useApp().settings, select);
export const useProfiles = <T,>(select: (state: ProfilesState) => T): T => useStore(useApp().profiles, select);
export const useProgress = <T,>(select: (state: ProgressState) => T): T => useStore(useApp().progress, select);
export const usePictures = <T,>(select: (state: PicturesState) => T): T => useStore(useApp().pictures, select);
export const useWorkshop = <T,>(select: (state: WorkshopState) => T): T => useStore(useApp().workshop, select);
/** Another number each time that another window of the app has changed this. As the key of an editor it makes it start again with the newest state. */
export const useChangedElsewhere = (id: string): number => useStore(useApp().workshop.changedElsewhere, (times) => times[id] ?? 0);
export const useNotes = <T,>(select: (state: NotesState) => T): T => useStore(useApp().notes, select);

/** Installed packs, available updates and running downloads. */
export function useContent(): ContentState {
  const { content } = useApp();
  return useSyncExternalStore(content.subscribe, content.getState);
}

export function useSignal<T>(signal: Signal<T>): T {
  return useSyncExternalStore(signal.subscribe, signal.now);
}

export function useActiveProfile(): Profile | null {
  return useProfiles((state) => state.profiles.find((profile) => profile.id === state.activeId) ?? null);
}

/** The language activities are played in: the child's own, the chosen one, or that of the interface. */
export function usePlayLang(): Lang {
  const profile = useActiveProfile();
  return useSettings((settings) => profile?.lang ?? settings.playLang ?? settings.lang);
}
