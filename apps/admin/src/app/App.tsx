import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { RouterProvider } from 'react-router/dom';
import { AudioProvider } from '@zero1/audio';
import { AdminError, openBestStorage, type AdminBackend, type AdminUser } from '@zero1/core';
import { LibraryProvider } from '@zero1/engine-sdk';
import { ENGINES } from '@zero1/engines/logic.ts';
import type { Phrase } from '@zero1/i18n';
import { createNotes } from '@zero1/runtime/notes.ts';
import { StudioProvider, type StudioNotes } from '@zero1/studio';
import { UiProvider } from '@zero1/ui';
import { PortalProvider } from './context.tsx';
import { explain } from './errors.ts';
import { CannotLoad } from './failures.tsx';
import { PageLoading } from './Frame.tsx';
import { LanguageProvider } from './language.tsx';
import { createRouter } from './routes.tsx';
import { SignIn } from './SignIn.tsx';
import { ERRORS } from './strings.ts';
import { createWorkspace, type Workspace } from './workspace.ts';

export function App({ backend }: { backend: AdminBackend }) {
  return (
    <LanguageProvider>
      <UiProvider>
        <AudioProvider>
          <Session backend={backend} />
        </AudioProvider>
      </UiProvider>
    </LanguageProvider>
  );
}

type Stage =
  | { name: 'starting' }
  | { name: 'signed-out'; message?: Phrase }
  | { name: 'failed'; reason: Phrase; user?: AdminUser }
  | { name: 'open'; user: AdminUser; workspace: Workspace; notes: StudioNotes };

/** Who is there, and everything that has to be loaded for them. */
function Session({ backend }: { backend: AdminBackend }) {
  const [stage, setStage] = useState<Stage>({ name: 'starting' });

  const open = useCallback(
    async (user: AdminUser) => {
      setStage({ name: 'starting' });
      try {
        // An account that was signed out elsewhere gets the door back, not a broken page.
        const watched = watch(backend, () => setStage({ name: 'signed-out', message: ERRORS['signed-out'] }));
        const workspace = createWorkspace(watched, ENGINES);
        const [{ storage }] = await Promise.all([openBestStorage({ name: 'zero1-admin' }), workspace.load()]);
        setStage({ name: 'open', user, workspace, notes: await createNotes(storage) });
      } catch (error) {
        console.error(error);
        setStage({ name: 'failed', reason: explain(error), user });
      }
    },
    [backend],
  );
  const start = useCallback(async () => {
    setStage({ name: 'starting' });
    try {
      const user = await backend.currentUser();
      if (user) await open(user);
      else setStage({ name: 'signed-out' });
    } catch (error) {
      setStage({ name: 'failed', reason: explain(error) });
    }
  }, [backend, open]);
  useEffect(() => void start(), [start]);

  if (stage.name === 'starting') return <PageLoading />;
  if (stage.name === 'signed-out') return <SignIn key={stage.message?.id} backend={backend} message={stage.message} onDone={open} />;
  if (stage.name === 'failed') return <CannotLoad reason={stage.reason} onRetry={() => void (stage.user ? open(stage.user) : start())} />;
  return (
    <Portal
      {...stage}
      signOut={async () => {
        await backend.signOut().catch(() => undefined);
        setStage({ name: 'signed-out' });
      }}
    />
  );
}

function Portal({ user, workspace, notes, signOut }: { user: AdminUser; workspace: Workspace; notes: StudioNotes; signOut(): Promise<void> }): ReactNode {
  const router = useMemo(createRouter, []);
  const storeFile = useCallback(
    async (...[bytes, , details]: Parameters<Parameters<typeof StudioProvider>[0]['storeFile']>) => {
      const { file } = await workspace.upload(new Uint8Array(bytes), details?.name ?? 'recording');
      return { ...details, ...file };
    },
    [workspace],
  );
  return (
    <PortalProvider user={user} workspace={workspace} signOut={signOut}>
      <LibraryProvider library={workspace.library}>
        <StudioProvider engines={workspace.engines} notes={notes} storeFile={storeFile}>
          <RouterProvider router={router} />
        </StudioProvider>
      </LibraryProvider>
    </PortalProvider>
  );
}

/** Tells when the server no longer knows who is asking. */
function watch(backend: AdminBackend, onSignedOut: () => void): AdminBackend {
  return new Proxy(backend, {
    get(target, key: keyof AdminBackend) {
      const value = target[key];
      if (typeof value !== 'function') return value;
      return (...args: unknown[]) => {
        const result = (value as (...given: unknown[]) => unknown).apply(target, args);
        if (!(result instanceof Promise)) return result;
        return result.catch((error: unknown) => {
          if (error instanceof AdminError && error.code === 'signed-out') onSignedOut();
          throw error;
        });
      };
    },
  });
}
