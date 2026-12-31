// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import type { Recorder } from '@zero1/audio';
import { zTemplate, zWorld, type SaveInput } from '@zero1/core';
import { LibraryProvider } from '@zero1/engine-sdk';
import { ENGINES } from '@zero1/engines/logic.ts';
import { LocaleProvider } from '@zero1/i18n';
import { StudioProvider } from '@zero1/studio';
import { memoryNotes } from '@zero1/studio/demo/world.tsx';
import { UiProvider } from '@zero1/ui';
import { PortalProvider } from '../../app/context.tsx';
import { game, openWorkspace, picture, words } from '../../test-kit.tsx';
import { Screen } from './Activity.tsx';

// A microphone that always hears something.
vi.mock('@zero1/audio', async (original) => ({
  ...(await original<typeof import('@zero1/audio')>()),
  createRecorder(): Recorder {
    let recording = false;
    return {
      start: async () => void (recording = true),
      async stop() {
        recording = false;
        return { bytes: new Uint8Array([1, 2, 3]), mime: 'audio/webm', durationMs: 1500 };
      },
      cancel: () => void (recording = false),
      get recording() {
        return recording;
      },
      level: 0.5,
      elapsedMs: 1500,
    };
  },
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const PATIENT = { timeout: 10_000 };
const press = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }, PATIENT));

const PAIRS = zTemplate.parse({ id: 'pairs', name: { en: 'Pairs' }, description: {}, engineId: 'memory', group: 'matching' });

const FOREST = zWorld.parse({ id: 'forest', name: words('forest'), tagline: {}, palette: { primary: 'green', secondary: 'green', accent: 'green' }, backgroundId: null, order: 1 });

/** The page of a game in the portal, with its words open. */
async function open(path: string, pets = game('pets', ['cat', 'dog'])) {
  const workspace = await openWorkspace([
    picture('cat'), picture('dog'), pets,
    { kind: 'template', id: 'pairs', data: PAIRS, status: 'published', inCore: true, baseVersion: null },
    { kind: 'world', id: 'forest', data: FOREST, status: 'published', inCore: true, baseVersion: null } as SaveInput,
  ]);
  const storeFile = vi.fn(async (bytes: Uint8Array, _mime: string, details = {}) => ({ hash: 'a'.repeat(64), mime: 'audio/webm' as const, bytes: bytes.length, ...details }));
  const Frame = () => (
    <>
      <Link to="/elsewhere">Elsewhere</Link>
      <Outlet />
    </>
  );
  const router = createMemoryRouter(
    [
      {
        element: <Frame />,
        children: [
          { path: '/activities/new/:templateId', element: <Screen /> },
          { path: '/activities/:id', element: <Screen /> },
          { path: '*', element: <p>Another page</p> },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <LocaleProvider lang="en">
      <UiProvider>
        <PortalProvider workspace={workspace} user={{ id: 'a1', email: 'one@example.test', name: 'One' }} signOut={async () => {}}>
          <LibraryProvider library={workspace.library}>
            <StudioProvider engines={ENGINES} notes={memoryNotes()} storeFile={storeFile}>
              <RouterProvider router={router} />
            </StudioProvider>
          </LibraryProvider>
        </PortalProvider>
      </UiProvider>
    </LocaleProvider>,
  );
  fireEvent.click(await screen.findByRole('tab', { name: 'Words' }, PATIENT));
  return { workspace, storeFile, router };
}
const startRecording = async () => {
  await press('Record');
  await screen.findByRole('button', { name: 'Stop' }, PATIENT);
};

/** Somebody is recording the instructions of a game. */
async function record() {
  const { workspace, storeFile } = await open('/activities/pets');
  await startRecording();
  return { voice: () => workspace.item('activity', 'pets')!.data.voice.en?.durationMs, storeFile };
}

it('saves a voice that is still being recorded together with the rest', async () => {
  const { voice } = await record();
  // Nothing else has changed, but there is something to save.
  await press('Save');
  await waitFor(() => expect(voice()).toBe(1500), PATIENT);
  await screen.findByRole('button', { name: 'Saved' }, PATIENT);
});

it('asks before somebody leaves such a recording behind, and then keeps nothing of it', async () => {
  const { voice, storeFile } = await record();
  fireEvent.click(screen.getByRole('link', { name: 'Elsewhere' }));
  await press('Leave');
  await screen.findByText('Another page', undefined, PATIENT);
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(voice()).toBeUndefined();
  expect(storeFile).not.toHaveBeenCalled();
});

it('gives a new game its address while somebody is recording already, without a question', async () => {
  const { workspace, router } = await open('/activities/new/pairs?with=cat,dog');
  const { save } = workspace.backend;
  let arrive = () => {};
  vi.spyOn(workspace.backend, 'save').mockImplementationOnce(async (input) => {
    await new Promise<void>((resolve) => (arrive = resolve));
    return save(input);
  });
  await press('Save');
  await startRecording();
  arrive();
  const made = () => workspace.all('activity').find(({ id }) => id !== 'pets');
  await waitFor(() => expect(router.state.location.pathname).toBe(`/activities/${made()?.id}`), PATIENT);
  expect(screen.queryByText('Leave without saving?')).toBeNull();

  // The voice is still being recorded, and is saved with the rest.
  await press('Save');
  await waitFor(() => expect(made()?.data.voice.en?.durationMs).toBe(1500), PATIENT);
});

it('shows what somebody else has saved as long as nothing was changed here, and builds on that', async () => {
  const { workspace } = await open('/activities/pets');
  const title = () => screen.findByRole<HTMLInputElement>('textbox', { name: 'Title' }, PATIENT);
  const colleague = async (title: string, instructions: string) => {
    const { kind, id, data, status, inCore, version } = workspace.item('activity', 'pets')!;
    await workspace.backend.save({ kind, id, data: { ...data, title: words(title), instructions: words(instructions) }, status, inCore, baseVersion: version });
    await act(() => workspace.load());
    // The editor begins again, with its first page.
    fireEvent.click(await screen.findByRole('tab', { name: 'Words' }, PATIENT));
  };
  expect((await title()).value).toBe('pets');
  await colleague('theirs', 'Find the pairs');
  expect((await title()).value).toBe('theirs');
  await screen.findByRole('button', { name: 'Saved' }, PATIENT);

  fireEvent.change(await title(), { target: { value: 'mine' } });
  await press('Save');
  await screen.findByRole('button', { name: 'Saved' }, PATIENT);
  expect(workspace.item('activity', 'pets')).toMatchObject({ version: 3, data: { title: { en: 'mine' }, instructions: words('Find the pairs') } });

  // What was written here is not replaced. Saving asks which one counts.
  fireEvent.change(await title(), { target: { value: 'mine again' } });
  await colleague('theirs again', 'Find the pairs');
  expect((await title()).value).toBe('mine again');
  await press('Save');
  await screen.findByText('There is a newer version', undefined, PATIENT);
});

it('gives a challenge its stars, because they win the certificate', async () => {
  const { data } = game('pets', ['cat', 'dog']);
  await open('/activities/pets', game('pets', ['cat', 'dog'], { worldId: 'forest', rules: { ...data.rules, scoring: 'none' } }));
  const tab = async (name: string) => fireEvent.click(await screen.findByRole('tab', { name }, PATIENT));
  const stars = () => screen.getByRole<HTMLInputElement>('switch', { name: /^Stars at the end/ });
  await tab('Rules');
  expect([stars().checked, stars().disabled]).toEqual([false, false]);
  await tab('Place');
  fireEvent.click(await screen.findByRole('switch', { name: /^Challenge of this world/ }, PATIENT));
  await tab('Rules');
  expect([stars().checked, stars().disabled]).toEqual([true, true]);
});
