// @vitest-environment happy-dom
// What a teacher does with games that are already made.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ANIMALS, button, createWorld, game, heading, openApp, PATIENT, toast, type OpenedApp } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const withTwoGames = () =>
  openApp('/activities', {
    prepare: async (app) => {
      await app.workshop.save(game('pairs', ANIMALS, { title: { en: 'Animal pairs' } }));
      await app.workshop.save(game('shadows', ANIMALS, { title: { en: 'Shadows' } }));
    },
  });
const titles = () => screen.queryAllByRole('heading', { level: 2 }).map((title) => title.textContent);
const own = ({ app }: OpenedApp) => app.workshop.getState().activities;
/** Opens the menu of a game and chooses an entry. */
const choose = async (game: string, entry: string | RegExp) => {
  fireEvent.click(await button(`More for "${game}"`));
  fireEvent.click(await screen.findByRole('menuitem', { name: entry }, PATIENT));
};

it('copies, hides, deletes and brings back', async () => {
  const opened = await withTwoGames();
  await heading('Animal pairs');
  await choose('Animal pairs', 'Duplicate');
  await toast('A copy is ready');
  expect(own(opened)).toHaveLength(3);
  expect(new Set(own(opened).map(({ id }) => id)).size).toBe(3);

  await choose('Shadows', 'Hide from children');
  await toast('Children no longer see it');
  expect(opened.app.workshop.activity('shadows')!.status).toBe('hidden');

  await choose('Shadows', 'Delete');
  await toast('"Shadows" was deleted');
  expect(titles()).not.toContain('Shadows');
  fireEvent.click(await button('Undo'));
  await heading('Shadows');
  expect(opened.app.workshop.activity('shadows')!.status).toBe('hidden');
}, 90_000);

it('saves several games in one file, which another computer can open', async () => {
  const opened = await withTwoGames();
  fireEvent.click(await button('Select several'));
  fireEvent.click(await button('Select all'));
  fireEvent.click(await button('Save as one file'));
  await waitFor(() => expect(opened.saved).toHaveLength(1), PATIENT);
  const [{ name, bytes }] = opened.saved;
  expect(name).toMatch(/\.zero1$/);

  const home = await openApp('/activities', { computer: (await createWorld()).computer() });
  await heading('Your games will live here');
  home.choose([{ name, bytes }]);
  fireEvent.click((await screen.findAllByRole('button', { name: 'Open a file' }, PATIENT))[0]);
  await toast('2 activities were added');
  expect(titles().toSorted()).toEqual(['Animal pairs', 'Shadows']);
  expect(screen.getAllByText('From a file')).toHaveLength(2);
}, 90_000);

it('finds games by their title and by their pictures', async () => {
  await withTwoGames();
  const search = (await screen.findAllByRole('searchbox', { name: 'Search by title or picture' }, PATIENT))[0];
  fireEvent.change(search, { target: { value: 'shad' } });
  await waitFor(() => expect(titles()).toEqual(['Shadows']), PATIENT);
  fireEvent.change(search, { target: { value: 'duck' } });
  await waitFor(() => expect(titles()).toHaveLength(2), PATIENT);
  fireEvent.change(search, { target: { value: 'submarine' } });
  await heading('Nothing found');
  fireEvent.click(await button('Show everything'));
  await waitFor(() => expect(titles()).toHaveLength(2), PATIENT);
}, 90_000);

it('goes back to an earlier version, and the newer one stays available', async () => {
  const opened = await withTwoGames();
  await opened.app.workshop.save({ ...opened.app.workshop.activity('pairs')!, title: { en: 'New pairs' } });
  await heading('New pairs');
  await choose('New pairs', 'Earlier versions');
  const dialog = await screen.findByRole('dialog', undefined, PATIENT);
  fireEvent.click((await within(dialog).findAllByRole('button', { name: /Use this version/ }, PATIENT))[0]);
  await toast('The earlier version is back');
  expect(opened.app.workshop.activity('pairs')!.title).toEqual({ en: 'Animal pairs' });
  const titlesBefore = (await opened.app.workshop.revisions('pairs')).map(({ activity }) => activity.title.en);
  expect(titlesBefore).toContain('New pairs');
}, 90_000);

it('makes a lesson of the chosen games and keeps everything after a restart', async () => {
  const opened = await withTwoGames();
  fireEvent.click(await button('Select several'));
  fireEvent.click(await button('Select all'));
  fireEvent.click(await button('Make a lesson'));
  await waitFor(() => expect(location.hash).toMatch(/^#\/activities\/lesson\//), PATIENT);
  const [lesson] = opened.app.workshop.getState().lessons;
  expect(lesson.steps).toHaveLength(2);

  const { app } = await openApp('/activities?show=lessons', { computer: opened.computer });
  await heading('Our lesson');
  expect(app.workshop.getState().activities).toHaveLength(2);
}, 90_000);
