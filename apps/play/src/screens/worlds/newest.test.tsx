// @vitest-environment happy-dom
// The sign "New": a child finds the newest games from the map, on their island and in the list of all games.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { zCatalog } from '@zero1/core';
import { ANIMALS, AVATAR, button, createWorld, farm, game, giveRoom, openApp, PATIENT, result } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
  giveRoom();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const palette = { primary: '#8B5CF6', secondary: '#8B5CF6', accent: '#FBBF24' };
const island = (id: string, name: string, order: number) => ({ id, name: { en: name }, order, tagline: {}, palette, backgroundId: null });
const catalog = zCatalog.parse({ worlds: [island('meadow', 'Meadow', 1), island('forest', 'Forest', 2)] });
const inMeadow = (id: string, order: number, isNew = false) => game(id, ANIMALS, { worldId: 'meadow', order, isNew });
const MEADOW = [inMeadow('farm', 1), inMeadow('kites', 2, true), inMeadow('boats', 3, true)];
const open = async (path: string, activities = [...MEADOW, game('owls', ANIMALS, { worldId: 'forest' })]) =>
  openApp(path, {
    computer: (await createWorld([await farm(undefined, { activities, catalog })])).computer(),
    settings: { motion: 'reduced' },
    prepare: async (app) => void (await app.profiles.select((await app.profiles.create({ name: 'Maya', avatar: AVATAR })).id)),
  });

it('leads from the map to the new games of an island, until they are played', async () => {
  const { app, go } = await open('/worlds');
  await button('Forest, 0 of 1 games done');
  fireEvent.click(await button('Meadow, 0 of 3 games done, 2 new games'));
  await button('Game 1: farm');
  await button('Game 3: boats, new');
  await app.progress.finish(result(app.library.activity('boats')!), 'en');
  await button('Game 3: boats, done');
  await button('Game 2: kites, new');
  go('/worlds');
  await button('Meadow, 1 of 3 games done, 1 new game');
}, 60_000);

it('keeps the new games together in the list, also those that were played', async () => {
  const { app } = await open('/browse');
  const list = () => screen.getAllByRole('listitem').map((card) => card.querySelector('.browse-open')!.textContent);
  fireEvent.click(await button('New games'));
  await screen.findByText('2 games', {}, PATIENT);
  expect(list()).toEqual([expect.stringContaining('kites'), expect.stringContaining('boats')]);
  expect(list().every((card) => card!.includes('New'))).toBe(true);

  // After one of them comes the other one, and both are still there afterwards.
  fireEvent.click(await button(/^kites/));
  await waitFor(() => expect(location.hash).toContain('#/play/kites'), PATIENT);
  await app.progress.finish(result(app.library.activity('kites')!), 'en');
  fireEvent.click(await button('Stop playing'));
  await screen.findByText('2 games', {}, PATIENT);
  await waitFor(() => expect(list().map((card) => card!.includes('New'))).toEqual([false, true]), PATIENT);
  expect((await button('New games')).getAttribute('aria-pressed')).toBe('true');
}, 60_000);

it('changes to the new games when the news leads there from the list itself', async () => {
  const { go } = await open('/browse');
  await screen.findByText('4 games', {}, PATIENT);
  go('/browse?new=1&at=kites');
  await screen.findByText('2 games', {}, PATIENT);
  expect((await button('New games')).getAttribute('aria-pressed')).toBe('true');
  await waitFor(() => expect(document.activeElement?.textContent).toContain('kites'));
}, 60_000);

it('keeps what was typed while a small window lies over the list', async () => {
  const { go } = await open('/browse');
  fireEvent.click(await button('Search for a game or a picture'));
  fireEvent.change(await screen.findByRole('searchbox', {}, PATIENT), { target: { value: 'owls' } });
  await screen.findByText('1 game', {}, PATIENT);
  go('/browse?panel=sound');
  await screen.findByRole('dialog', {}, PATIENT);
  expect(screen.getByText('1 game')).toBeTruthy();
}, 60_000);

it('offers nothing new where nothing is new', async () => {
  await open('/browse?new=1', [inMeadow('farm', 1)]);
  await screen.findByText('1 game', {}, PATIENT);
  const row = screen.getByRole('group', { name: 'Worlds and packs' });
  expect(within(row).getAllByRole('button').map((one) => one.textContent)).toEqual(['All the games', 'Meadow']);
  expect((await button('All the games')).getAttribute('aria-pressed')).toBe('true');
}, 60_000);
