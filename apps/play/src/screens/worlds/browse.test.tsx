// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { zCatalog } from '@zero1/core';
import { lesson, pack } from '@zero1/core/content/test-kit.ts';
import { ANIMALS, AVATAR, button, createWorld, farm, game, heading, openApp, PATIENT } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const menuEntry = (name: string) => screen.findByRole('menuitem', { name }, PATIENT);

it('shows the games of a world by its picture, and comes back from a game to the same place', async () => {
  const palette = { primary: '#8B5CF6', secondary: '#8B5CF6', accent: '#FBBF24' };
  const worlds = [
    { id: 'forest', name: { en: 'Letter Forest' }, order: 2 },
    { id: 'kingdom', name: { en: 'Number Kingdom' }, order: 1 },
    { id: 'empty', name: { en: 'Nobody here' }, order: 3 },
  ];
  const activities = [game('letters', ANIMALS, { worldId: 'forest', order: 1 }), game('words', ANIMALS, { worldId: 'forest', order: 2 }), game('numbers', ANIMALS, { worldId: 'kingdom' })];
  const catalog = zCatalog.parse({ worlds: worlds.map((world) => ({ ...world, tagline: {}, palette, backgroundId: null })) });
  const { app } = await openApp('/browse', {
    computer: (await createWorld([await farm(undefined, { activities, catalog })])).computer(),
    prepare: async (app) => void (await app.profiles.select((await app.profiles.create({ name: 'Maya', avatar: AVATAR })).id)),
  });
  const say = vi.spyOn(app.audio, 'say');
  const row = await screen.findByRole('group', { name: 'Worlds and packs' }, PATIENT);
  expect(within(row).getAllByRole('button').map((one) => one.textContent)).toEqual(['All the games', 'Number Kingdom', 'Letter Forest']);

  fireEvent.click(await button('Letter Forest'));
  await screen.findByText('2 games', {}, PATIENT);
  expect(say).toHaveBeenLastCalledWith('Letter Forest', 'en');
  fireEvent.click(await button('words'));
  await waitFor(() => expect(location.hash).toContain('#/play/words'), PATIENT);
  fireEvent.click(await button('Stop playing'));

  await screen.findByText('2 games', {}, PATIENT);
  expect((await button('Letter Forest')).getAttribute('aria-pressed')).toBe('true');
  expect(document.activeElement).toBe(await button('words'));
}, 60_000);

it('shows what is in a downloaded pack, and goes on with its next game', async () => {
  const world = await createWorld();
  const computer = world.computer();
  const pictures = ['whale', 'crab'];
  const games = [game('first-dive', pictures, { order: 1 }), game('second-dive', pictures, { order: 2 })];
  await world.server.publish([await farm(), await pack('ocean', pictures, { name: { en: 'Under the sea' }, activities: games, sequences: [lesson('sea-lesson', ['first-dive', 'second-dive'])] })]);
  const { app, go } = await openApp('/browse', {
    computer,
    prepare: async (app) => {
      await app.content.check();
      await app.content.install(['ocean']);
      await app.profiles.select((await app.profiles.create({ name: 'Maya', avatar: AVATAR })).id);
    },
  });
  const say = vi.spyOn(app.audio, 'say');
  await screen.findByText('1 lesson · 5 games', {}, PATIENT);
  fireEvent.click(await button('Under the sea'));
  await screen.findByText('1 lesson · 2 games', {}, PATIENT);
  expect(say).toHaveBeenLastCalledWith('Under the sea', 'en');
  // Children only find what they can play. The menus for teachers come with the magnifier.
  expect(screen.queryByRole('button', { name: 'More for first-dive' })).toBeNull();
  fireEvent.click(await button('Search for a game or a picture'));
  await button('More for first-dive');
  await screen.findByText('1 lesson · 2 games', {}, PATIENT);
  fireEvent.click(await button('Search for a game or a picture'));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'More for first-dive' })).toBeNull(), PATIENT);

  fireEvent.click(await button('first-dive'));
  await waitFor(() => expect(location.hash).toContain('#/play/first-dive'), PATIENT);
  fireEvent.click(await button('Stop playing'));
  await screen.findByText('1 lesson · 2 games', {}, PATIENT);
  expect((await button('Under the sea')).getAttribute('aria-pressed')).toBe('true');
  expect(document.activeElement).toBe(await button('first-dive'));

  // A pack that was removed is still in the address of somebody who comes back.
  await app.content.remove('ocean');
  go('/worlds');
  go('/browse?pack=ocean');
  await screen.findByText('3 games', {}, PATIENT);
  expect((await button('All the games')).getAttribute('aria-pressed')).toBe('true');
}, 60_000);

it('leads back from a game to its lesson, and from the lesson to where it was opened', async () => {
  const lessons = [lesson('week', ['farm', 'barn'])];
  await openApp('/browse?kind=lesson', {
    computer: (await createWorld([await farm(undefined, { sequences: lessons })])).computer(),
    prepare: async (app) => void (await app.profiles.select((await app.profiles.create({ name: 'Maya', avatar: AVATAR })).id)),
  });
  await screen.findByText('1 lesson', {}, PATIENT);
  fireEvent.click(await button('week'));
  fireEvent.click(await button('Start'));
  await waitFor(() => expect(location.hash).toContain('#/play/farm'), PATIENT);
  fireEvent.click(await button('Stop playing'));
  await waitFor(() => expect(location.hash).toContain('#/lesson/week'), PATIENT);
  fireEvent.click(await button('Back'));
  await screen.findByText('1 lesson', {}, PATIENT);
  expect(location.hash).toBe('#/browse?kind=lesson&at=week');
}, 60_000);

it('offers the lessons of the library, and a teacher presents an own version with notes', async () => {
  // The last game of the second lesson never came to this computer, and the third one has no game at all.
  const lessons = [lesson('week', ['farm', 'barn']), lesson('holidays', ['pond', 'beach']), lesson('elsewhere', ['beach'])];
  const world = await createWorld([await farm(undefined, { sequences: lessons })]);
  const { app } = await openApp('/browse', { computer: world.computer() });

  await screen.findByText('2 lessons · 3 games', {}, PATIENT);
  expect(screen.queryByText('elsewhere')).toBeNull();
  fireEvent.click(await button('Search for a game or a picture'));
  expect(document.activeElement).toBe(screen.getByRole('searchbox'));
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'week' } });
  await screen.findByText('1 lesson', {}, PATIENT);

  // The button of the device for going back leads to the search, whatever was chosen from the menu.
  fireEvent.click(await button('More for week'));
  fireEvent.click(await menuEntry('Play'));
  await button('Start');
  history.back();
  await screen.findByText('1 lesson', {}, PATIENT);
  expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('week');

  fireEvent.click(await button('More for week'));
  fireEvent.click(await menuEntry('Make my own version'));
  await heading('week');
  const [note] = await screen.findAllByRole('textbox', { name: 'What do you want to say here?' }, PATIENT);
  fireEvent.change(note, { target: { value: 'Who has seen a cow?' } });
  await waitFor(() => expect(app.workshop.getState().lessons[0].steps[0].note).toEqual({ en: 'Who has seen a cow?' }), PATIENT);
  expect(app.library.sequences().find(({ id }) => id === 'week')?.steps[0].note).toBeUndefined();

  fireEvent.click(await button('Present on the board'));
  fireEvent.click(await button('Activities of this lesson. There is a note for you.'));
  // Everybody in the room sees the board, so the note waits until the teacher asks for it.
  const show = await button('Show my notes');
  expect(screen.queryByText('Who has seen a cow?')).toBeNull();
  fireEvent.click(show);
  await screen.findByText('Who has seen a cow?', {}, PATIENT);
}, 120_000);
