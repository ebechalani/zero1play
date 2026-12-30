// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { zCatalog } from '@zero1/core';
import { lesson } from '@zero1/core/content/test-kit.ts';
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
  const row = await screen.findByRole('group', { name: 'World' }, PATIENT);
  expect(within(row).getAllByRole('button').map((one) => one.textContent)).toEqual(['All the games', 'Number Kingdom', 'Letter Forest']);

  fireEvent.click(await button('Letter Forest'));
  await screen.findByText('2 games', {}, PATIENT);
  expect(say).toHaveBeenLastCalledWith('Letter Forest', 'en');
  fireEvent.click(await button('words'));
  await waitFor(() => expect(location.hash).toContain('#/play/words'), PATIENT);
  fireEvent.click(await button('Stop playing'));
  fireEvent.click(await button('Stop'));

  await screen.findByText('2 games', {}, PATIENT);
  expect((await button('Letter Forest')).getAttribute('aria-pressed')).toBe('true');
  expect(document.activeElement).toBe(await button('words'));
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

  fireEvent.click(await button('More for week'));
  fireEvent.click(await menuEntry('Make my own version'));
  await heading('week');
  const [note] = await screen.findAllByRole('textbox', { name: 'What do you want to say here?' }, PATIENT);
  fireEvent.change(note, { target: { value: 'Who has seen a cow?' } });
  await waitFor(() => expect(app.workshop.getState().lessons[0].steps[0].note).toEqual({ en: 'Who has seen a cow?' }), PATIENT);
  expect(app.library.sequences().find(({ id }) => id === 'week')?.steps[0].note).toBeUndefined();

  fireEvent.click(await button('Present on the board'));
  fireEvent.click(await button('Activities of this lesson. There is a note for you.'));
  await screen.findByText('Who has seen a cow?', {}, PATIENT);
}, 120_000);
