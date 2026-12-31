// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AVATAR, button, openApp, PATIENT, result } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('makes a player out of three answers, and all of them are optional', async () => {
  const { app } = await openApp('/players?from=/worlds');
  fireEvent.click(await button('New player'));
  fireEvent.click(await button('Next'));
  fireEvent.click(await button('Next'));
  fireEvent.click(await button('Let us go!'));
  await waitFor(() => expect(location.hash).toBe('#/worlds'), PATIENT);
  const { profiles, activeId } = app.profiles.getState();
  expect(profiles).toMatchObject([{ id: activeId, guest: false, companion: 'zero', age: null }]);
  // Whoever cannot write is called after the chosen animal.
  expect(profiles[0].name.length).toBeGreaterThan(1);
}, 90_000);

it('switches between children, each with their own stars', async () => {
  const { app, heard } = await openApp('/players?from=/worlds', {
    prepare: async (app) => {
      for (const name of ['Lina', 'Karim']) await app.profiles.select((await app.profiles.create({ name, avatar: AVATAR, companion: 'one', age: 6 })).id);
      await app.progress.finish(result(app.library.activity('farm')!));
    },
  });
  expect(app.progress.getState().attempts).toHaveLength(1);
  fireEvent.click(await button('Lina'));
  await waitFor(() => expect(app.profiles.getState().profiles.find(({ id }) => id === app.profiles.getState().activeId)?.name).toBe('Lina'), PATIENT);
  await waitFor(() => expect(app.progress.getState().attempts).toEqual([]), PATIENT);
  // Only a voice on this device may know who plays here.
  await waitFor(() => expect(heard).toContainEqual({ text: 'Hello Lina!', byStranger: 'Welcome!' }), PATIENT);
}, 90_000);

it('always shows who has played without a name, and no button can delete what was won', async () => {
  const { app } = await openApp('/players?from=/worlds', {
    prepare: async (app) => {
      const { createdAt } = await app.profiles.playAsGuest(AVATAR);
      // A game takes a moment. Only a test can finish one in the millisecond in which its player appears.
      await waitFor(() => expect(new Date().toISOString() > createdAt).toBe(true));
      await app.progress.finish(result(app.library.activity('farm')!));
      await app.profiles.select((await app.profiles.create({ name: 'Lina', avatar: AVATAR, companion: 'one', age: 6 })).id);
    },
  });
  await button('Lina');
  await button('New player');
  // The portrait is the way back. A second button to play without a name would promise a fresh start.
  expect(screen.queryByRole('button', { name: 'Just play' })).toBeNull();
  fireEvent.click(await button('Guest'));
  await waitFor(() => expect(app.profiles.active()).toMatchObject({ guest: true }), PATIENT);
  await waitFor(() => expect(app.progress.getState().attempts).toHaveLength(1), PATIENT);
  expect(app.profiles.getState().profiles).toHaveLength(2);
}, 90_000);

it('offers to play without a name when nobody does yet', async () => {
  const { app } = await openApp('/players?from=/worlds', {
    prepare: async (app) => {
      // Somebody without a name is there from the start, and nothing was played before Lina came.
      await app.profiles.playAsGuest(AVATAR);
      await app.profiles.select((await app.profiles.create({ name: 'Lina', avatar: AVATAR, companion: 'one', age: 6 })).id);
    },
  });
  await button('Lina');
  expect(screen.queryByRole('button', { name: 'Guest' })).toBeNull();
  fireEvent.click(await button('Just play'));
  await waitFor(() => expect(location.hash).toBe('#/worlds'), PATIENT);
  expect(app.profiles.active()).toMatchObject({ guest: true });
  expect(app.profiles.getState().profiles).toHaveLength(2);
}, 90_000);

it('lets a guest stay and keeps the stars', async () => {
  const { app } = await openApp('/players?keep=1&from=/worlds', {
    prepare: async (app) => {
      await app.profiles.playAsGuest(AVATAR);
      await app.progress.finish(result(app.library.activity('farm')!));
    },
  });
  const guest = app.profiles.getState().activeId;
  fireEvent.click(await button('Next'));
  fireEvent.click(await button('Next'));
  fireEvent.change(await screen.findByLabelText('Name or nickname', undefined, PATIENT), { target: { value: '  Maya ' } });
  fireEvent.click(await button('Let us go!'));
  await waitFor(() => expect(app.profiles.getState().profiles).toMatchObject([{ id: guest, name: 'Maya', guest: false }]), PATIENT);
  expect(app.progress.getState().attempts).toHaveLength(1);
}, 90_000);
