// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AVATAR, button, openApp, PATIENT } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('greets a child by name, but keeps the name from a voice that comes from the internet', async () => {
  const { heard } = await openApp('/', {
    prepare: async (app) => app.profiles.select((await app.profiles.create({ name: 'Maya', avatar: AVATAR })).id),
  });
  fireEvent.click(await button('Listen to Zero'));
  await waitFor(() => expect(heard).toContainEqual({ text: 'Hello Maya!', byStranger: 'Hello! Nice to see you.' }), PATIENT);
}, 90_000);

it('says who made the app, on the first screen and on the page about it', async () => {
  const CREDIT = 'Created by Eddy Bachaalany for Zero1 Education';
  await openApp('/');
  await screen.findByText(CREDIT, undefined, PATIENT);
  cleanup();
  await openApp('/grown-ups?part=about');
  await screen.findByText(CREDIT, undefined, PATIENT);
}, 90_000);
