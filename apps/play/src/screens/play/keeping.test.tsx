// @vitest-environment happy-dom
// What a child has painted: shown at the end of the game, and kept in the album. A class at the board keeps nothing.
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { StorageFullError } from '@zero1/core';
import { ANIMALS, AVATAR, button, createWorld, farm, game, giveRoom, openApp, PATIENT, toast } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
  giveRoom();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const level = { size: 'small', mirrors: 0, colours: 2, lying: false, rounds: 1 };
const free = { engine: { id: 'grid-paint', version: '1.0.0' }, config: { mode: 'free', levels: { 1: level, 2: level, 3: level } } };
const start = async (path: string) =>
  openApp(path, {
    computer: (await createWorld([await farm(undefined, { activities: [game('squares', ANIMALS, { title: { en: 'Squares' }, ...free })] })])).computer(),
    settings: { motion: 'reduced' },
    prepare: async (app) => app.profiles.select((await app.profiles.create({ name: 'Lina', age: 4, avatar: AVATAR })).id),
  });

/** Two squares get a colour, and the big button ends the game. */
async function paint() {
  const squares = await waitFor(() => {
    const found = document.querySelectorAll<HTMLElement>('[data-look="sheet"] > [data-square]');
    expect(found.length).toBeGreaterThan(4);
    return found;
  }, PATIENT);
  fireEvent.click(squares[0]);
  fireEvent.click(squares[3]);
  fireEvent.click(document.querySelector('.gp-tool[data-look="finish"], [data-look="finish"]')!);
  await waitFor(() => expect(document.querySelector('.zp-done')).not.toBeNull(), PATIENT);
}

it('keeps a painting, and shows it in a frame at the end', async () => {
  const { app } = await start('/play/squares');
  await paint();
  expect(app.pictures.getState().pictures).toMatchObject([{ activityId: 'squares', mime: 'image/svg+xml' }]);
  expect(document.querySelectorAll('.zp-done .z1-frame')).toHaveLength(1);
  await screen.findByText('Your picture is in your album.', undefined, PATIENT);
}, 90_000);

it('goes on when the device is full, and says so', async () => {
  const { app } = await start('/play/squares');
  vi.spyOn(app.pictures, 'keep').mockRejectedValue(new StorageFullError());
  await paint();
  await toast('The picture is not in the album');
  expect(document.querySelector('.zp-done .z1-frame')).toBeNull();
  expect(screen.queryByText(/in your album/)).toBeNull();
}, 90_000);

it('keeps nothing on the board of a class, and promises nothing', async () => {
  const { app } = await start('/present/activity/squares');
  const squares = () => document.querySelectorAll<HTMLElement>('[data-look="sheet"] > [data-square]');
  await waitFor(() => expect(squares().length).toBeGreaterThan(4), PATIENT);
  fireEvent.click(squares()[0]);
  fireEvent.click(document.querySelector('[data-look="finish"]')!);
  // The teacher ends the game as soon as the picture is ready.
  const finish = await button('Finish');
  await waitFor(() => expect(finish.dataset.call).toBeDefined(), PATIENT);
  fireEvent.click(finish);
  await screen.findByText('Well done, everybody!', undefined, PATIENT);
  expect(app.pictures.getState().pictures).toEqual([]);
  expect(document.querySelector('.z1-frame')).toBeNull();
}, 90_000);
