// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { lesson } from '@zero1/core/content/test-kit.ts';
import { button, createWorld, farm, heading, openApp, PATIENT } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const menuEntry = (name: string) => screen.findByRole('menuitem', { name }, PATIENT);

it('offers the lessons of the library, and a teacher presents an own version with notes', async () => {
  // The last game of the second lesson never came to this computer, and the third one has no game at all.
  const lessons = [lesson('week', ['farm', 'barn']), lesson('holidays', ['pond', 'beach']), lesson('elsewhere', ['beach'])];
  const world = await createWorld([await farm(undefined, { sequences: lessons })]);
  const { app } = await openApp('/browse', { computer: world.computer() });

  await screen.findByText('2 lessons · 3 games', {}, PATIENT);
  expect(screen.queryByText('elsewhere')).toBeNull();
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
