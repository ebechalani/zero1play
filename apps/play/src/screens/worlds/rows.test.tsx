// @vitest-environment happy-dom
// All the games in rows, one for each kind: what a child sees first, and the way into a row and back.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { zCatalog, zMission, type Activity } from '@zero1/core';
import { ANIMALS, AVATAR, button, createWorld, farm, game, giveRoom, heading, openApp, PATIENT, result } from '../../test-kit.tsx';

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
const kind = (id: string, group: string, order: number) => ({ id, engineId: 'memory', name: { en: id }, description: {}, group, order });
const catalog = zCatalog.parse({ worlds: [island('meadow', 'Meadow', 1), island('my-classroom', 'My Classroom', 9)], templates: [kind('pairs', 'matching', 1), kind('duel', 'strategy', 2)] });
const some = (name: string, templateId: string, count: number) => Array.from({ length: count }, (_, index) => game(`${name}-${index + 1}`, ANIMALS, { worldId: 'meadow', order: index, templateId }));
const MANY = [...some('pair', 'pairs', 40), ...some('duel', 'duel', 2)];
const ours = (id: string, title: string): Activity => game(id, ANIMALS, { worldId: null, origin: 'teacher', title: { en: title } });

const open = async (path: string, own: Activity[] = [], activities = MANY) =>
  openApp(path, {
    computer: (await createWorld([await farm(undefined, { activities, catalog })])).computer(),
    settings: { motion: 'reduced' },
    prepare: async (app) => {
      await app.profiles.select((await app.profiles.create({ name: 'Maya', avatar: AVATAR })).id);
      for (const activity of own) await app.workshop.save(activity);
    },
  });
const rows = () => [...document.querySelectorAll<HTMLElement>('.browse-part')].map((row) => [row.querySelector('h2')!.textContent, row.querySelectorAll('li').length]);

it('shows a row for each kind of game, and leads into a row and back to it', async () => {
  const { app, heard } = await open('/browse');
  await screen.findByText('42 games', {}, PATIENT);
  // A short row has nothing more to show.
  await waitFor(() => expect(rows()).toEqual([['Match and rememberShow all 40', 8], ['Board games and skill', 2]]), PATIENT);

  fireEvent.click(await button('Match and remember Show all 40'));
  await screen.findByText('40 games', {}, PATIENT);
  expect(heard.at(-1)?.text).toBe('Match and remember');
  await heading('Match and remember');
  expect(screen.getAllByRole('listitem')).toHaveLength(20);
  await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(40), PATIENT);

  // After a game comes the next one of its kind, and then the way leads back to the row.
  fireEvent.click(await button('pair-40'));
  await waitFor(() => expect(location.hash).toContain('#/play/pair-40'), PATIENT);
  await app.progress.finish(result(app.library.activity('pair-40')!), 'en');
  fireEvent.click(await button('Stop playing'));
  await screen.findByText('40 games', {}, PATIENT);
  await waitFor(() => expect(document.activeElement?.textContent).toBe('pair-40'), PATIENT);
  fireEvent.click(await button('Back'));
  await screen.findByText('42 games', {}, PATIENT);
  await waitFor(() => expect(document.activeElement?.textContent).toBe('Match and rememberShow all 40'), PATIENT);
  fireEvent.click(await button('Back'));
  await waitFor(() => expect(location.hash).toBe('#/worlds'), PATIENT);
}, 90_000);

it('comes back from a game to its card in the row', async () => {
  await open('/browse');
  fireEvent.click(await button('duel-2'));
  await waitFor(() => expect(location.hash).toContain('#/play/duel-2'), PATIENT);
  fireEvent.click(await button('Stop playing'));
  await waitFor(() => expect(rows()).toHaveLength(2), PATIENT);
  expect(document.activeElement?.textContent).toBe('duel-2');
  expect(document.activeElement?.closest<HTMLElement>('.browse-part')?.dataset.part).toBe('strategy');
}, 60_000);

it('leads out of the list from wherever somebody has gone in it', async () => {
  await open('/browse?from=%2Fworlds%2Fmeadow');
  fireEvent.click(await button('Match and remember Show all 40'));
  await screen.findByText('40 games', {}, PATIENT);
  fireEvent.click(within(screen.getByRole('group', { name: 'Worlds and packs' })).getByRole('button', { name: 'All the games' }));
  await waitFor(() => expect(rows()).toHaveLength(2), PATIENT);
  fireEvent.click(await button('Back'));
  await waitFor(() => expect(location.hash).toBe('#/worlds/meadow'), PATIENT);
}, 60_000);

it('puts everything into one list as soon as somebody looks for something', async () => {
  await open('/browse');
  fireEvent.click(await button('Search for a game or a picture'));
  await waitFor(() => expect(rows()).toHaveLength(2), PATIENT);
  fireEvent.change(await screen.findByRole('searchbox', {}, PATIENT), { target: { value: 'duel' } });
  await screen.findByText('2 games', {}, PATIENT);
  expect(rows()).toEqual([]);
}, 60_000);

it('has the games of the class first, with their sign, for the child and for the teacher', async () => {
  const { app } = await open('/browse', [ours('zoo', 'Our zoo'), ours('snow', 'Our snow')]);
  await waitFor(() => expect(rows().map(([name]) => name)).toEqual(['My Classroom', 'Match and rememberShow all 40', 'Board games and skill']), PATIENT);
  const cards = () => within(document.querySelector<HTMLElement>('[data-part="my-classroom"]')!).getAllByRole('listitem').map((card) => card.querySelector('.browse-open')!.textContent);
  expect(cards()).toEqual(['Our snowNew', 'Our zooNew']);
  await app.progress.finish(result(app.workshop.activity('zoo')!), 'en');
  await waitFor(() => expect(cards()).toEqual(['Our snowNew', 'Our zoo']), PATIENT);
  expect(within(screen.getByRole('group', { name: 'Worlds and packs' })).getAllByRole('button').map((one) => one.textContent)).toEqual(['All the games', 'My Classroom', 'Meadow']);

  // Its teacher changes it here, without a copy.
  fireEvent.click(await button('Search for a game or a picture'));
  fireEvent.change(await screen.findByRole('searchbox', {}, PATIENT), { target: { value: 'snow' } });
  await screen.findByText('1 game', {}, PATIENT);
  fireEvent.click(await button('More for Our snow'));
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Change it' }, PATIENT));
  await waitFor(() => expect(location.hash).toContain('/snow'), PATIENT);
  expect(app.workshop.getState().activities).toHaveLength(2);
}, 90_000);

it('shows a game of the class and the same game of a pack that came later, each once', async () => {
  // A file had brought the game, and then its pack arrived.
  await open('/browse', [ours('duel-1', 'Duel from a file')]);
  fireEvent.click(await button('Search for a game or a picture'));
  const type = async (value: string) => fireEvent.change(await screen.findByRole('searchbox', {}, PATIENT), { target: { value } });
  const cards = () => screen.queryAllByRole('listitem').map((card) => card.querySelector('.browse-title')!.textContent);
  for (let i = 0; i < 2; i++) {
    await type('duel');
    await waitFor(() => expect(cards()).toEqual(['Duel from a file', 'duel-1', 'duel-2']), PATIENT);
    await type('pair-7');
    await waitFor(() => expect(cards()).toEqual(['pair-7']), PATIENT);
  }
  expect(vi.mocked(console.error).mock.calls.flat().filter((one) => String(one).includes('same key'))).toEqual([]);
}, 90_000);

it('finds the games of the class also by the name of their island', async () => {
  await open('/browse', [ours('zoo', 'Our zoo')]);
  fireEvent.click(await button('Search for a game or a picture'));
  fireEvent.change(await screen.findByRole('searchbox', {}, PATIENT), { target: { value: 'my classroom' } });
  await screen.findByText('1 game', {}, PATIENT);
  expect(screen.getAllByRole('listitem').map((card) => card.querySelector('.browse-title')!.textContent)).toEqual(['Our zoo']);
}, 90_000);

it('names a story without a title, for whoever listens to the screen', async () => {
  const scenes = [{ id: 'end', type: 'ending' as const, text: { en: 'The end' } }];
  const { app, go } = await open('/worlds', []);
  await app.workshop.saveStory(zMission.parse({ schema: 1, id: 'tale', version: 1, title: {}, startId: 'end', scenes, origin: 'teacher', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }));
  await button('New in your class: A story');
  go('/worlds/my-classroom');
  await button('A story New');
  go('/browse');
  await button('A story New');
}, 90_000);

it('leads to what is new in the class from the first screen and from the map, until it was played', async () => {
  const { app, go } = await open('/', [ours('zoo', 'Our zoo')]);
  const news = 'New in your class: Our zoo';
  await button(news);
  fireEvent.click(await button('All the games'));
  await screen.findByText('43 games', {}, PATIENT);
  fireEvent.click(await button('Back'));
  await button(news);

  go('/worlds');
  expect((await button('My Classroom, 0 of 1 games done, 1 new game')).hasAttribute('data-invited')).toBe(true);
  await button('All the games');
  fireEvent.click(await button(news));
  await waitFor(() => expect(location.hash).toContain('#/play/zoo'), PATIENT);
  await app.progress.finish(result(app.workshop.activity('zoo')!), 'en');
  fireEvent.click(await button('Stop playing'));
  await button('My Classroom, 1 of 1 games done');
  expect(screen.queryByRole('button', { name: news })).toBeNull();
}, 90_000);
