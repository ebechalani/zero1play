// @vitest-environment happy-dom
// A painting takes a moment to become a file. What happens to it when the child does not wait, or when a game says everything twice.
import { act, cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { KeptPicture } from '@zero1/core';
import type { StageApi } from '@zero1/engine-sdk';
import { ANIMALS, AVATAR, createWorld, farm, game, giveRoom, openApp, PATIENT } from '../../test-kit.tsx';

const stage = vi.hoisted(() => ({ api: null as unknown }));
vi.mock('@zero1/engines/views.ts', async (original) => ({
  ...(await original<object>()),
  loadEngineView: async () => ({
    Stage({ api }: { api: unknown }) {
      stage.api = api;
      return <p>The easel</p>;
    },
  }),
}));

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
  giveRoom();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const drawing = (color: string): KeptPicture => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3" width="4" height="3"><path d="M0 0H4V3H0Z" fill="${color}"/></svg>`;
  return { bytes: new TextEncoder().encode(svg), mime: 'image/svg+xml', width: 4, height: 3 };
};
async function start() {
  const paint = game('dreams', ANIMALS, { title: { en: 'Dreams' }, engine: { id: 'paint', version: '1.0.0' }, config: {} });
  paint.rules.rounds = 1;
  const opened = await openApp('/play/dreams', {
    computer: (await createWorld([await farm(undefined, { activities: [paint] })])).computer(),
    settings: { motion: 'reduced' },
    prepare: async (app) => {
      await app.profiles.create({ name: 'Sami', avatar: AVATAR });
      await app.profiles.select((await app.profiles.create({ name: 'Lina', avatar: AVATAR })).id);
    },
  });
  await screen.findByText('The easel', undefined, PATIENT);
  return { ...opened, api: stage.api as StageApi };
}

it('gives a painting to the child who has painted it, also when somebody else plays by then', async () => {
  const { app, api, go } = await start();
  const [sami, lina] = app.profiles.getState().profiles;
  go('/players');
  await waitFor(() => expect(screen.queryByText('The easel')).toBeNull(), PATIENT);
  await app.profiles.select(sami.id);
  api.keep(drawing('red'));
  await waitFor(async () => expect(await app.storage.docs('pictures').getAll()).toMatchObject([{ profileId: lina.id }]), PATIENT);
  expect(app.pictures.getState().pictures).toEqual([]);
}, 90_000);

it('shows a painting once at the end, also when the game hands it over twice', async () => {
  const { app, api } = await start();
  await act(async () => {
    api.keep(drawing('red'));
    api.keep(drawing('red'));
    api.keep(drawing('blue'));
    api.attempt({ question: 'made', correct: true });
    api.complete();
  });
  await waitFor(() => expect(document.querySelector('.zp-done')).not.toBeNull(), PATIENT);
  expect(app.pictures.getState().pictures).toHaveLength(2);
  expect(document.querySelectorAll('.zp-done .z1-frame')).toHaveLength(2);
}, 90_000);
