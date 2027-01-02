import { useState, type ReactNode } from 'react';
import { RouterProvider } from 'react-router/dom';
import { AudioProvider } from '@zero1/audio';
import { LibraryProvider } from '@zero1/engine-sdk';
import { PlayLanguage } from '@zero1/player/play-language.ts';
import { AppProvider, useActiveProfile, usePlayLang, type Zero1App } from '@zero1/runtime';
import { StudioProvider } from '@zero1/studio';
import { SoundFeedbackProvider, UiProvider } from '@zero1/ui';
import { usePlayerSettings } from '../parts/players.ts';
import { createRouter } from './routes.tsx';
import { useIgnoreSwipes } from './swipes.ts';

interface AppProps {
  app: Zero1App;
  /** One that has begun to load the first screen already. */
  router?: ReturnType<typeof createRouter>;
}

export function App({ app, router: early }: AppProps) {
  const [router] = useState(() => early ?? createRouter());
  useIgnoreSwipes();
  return (
    <AppProvider app={app}>
      <AudioProvider engine={app.audio}>
        <SoundFeedbackProvider play={(name) => app.audio.sfx(name)}>
          <UiProvider>
            <LibraryProvider library={app.library}>
              <Studio app={app}>
                <RouterProvider router={router} />
              </Studio>
            </LibraryProvider>
          </UiProvider>
        </SoundFeedbackProvider>
      </AudioProvider>
    </AppProvider>
  );
}

/** What the studio needs from this device. */
function Studio({ app, children }: { app: Zero1App; children: ReactNode }) {
  const playerSettings = usePlayerSettings();
  const companion = useActiveProfile()?.companion;
  return (
    <StudioProvider engines={app.engines} notes={app.notes} storeFile={app.workshop.storeFile} playerSettings={playerSettings} companion={companion}>
      <PlayLanguage value={usePlayLang()}>{children}</PlayLanguage>
    </StudioProvider>
  );
}
