// @vitest-environment happy-dom
// A child in a world: every game opens, every level can be chosen, and after a good game there is one more to try.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { zCatalog, type Profile } from '@zero1/core';
import { ANIMALS, AVATAR, button, createWorld, farm, game, openApp, PATIENT } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
  // Games and paths are laid out only where there is room.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const palette = { primary: '#8B5CF6', secondary: '#8B5CF6', accent: '#FBBF24' };
const catalog = zCatalog.parse({
  worlds: [{ id: 'meadow', order: 1, name: { en: 'Meadow' }, tagline: {}, palette, backgroundId: null }],
  rewards: [{ id: 'first', type: 'badge', name: { en: 'First steps' }, description: {}, rule: { kind: 'activities', count: 1 } }],
});
/** Games with a single round, one after the other on the path of a world. */
const activities = ['farm', 'barn', 'pond'].map((id, order) => game(id, ANIMALS, { worldId: 'meadow', order, rules: { ...game(id).rules, rounds: 1 } }));
const open = async (path: string, changes: Partial<Profile> = {}) =>
  openApp(path, {
    computer: (await createWorld([await farm(undefined, { activities, catalog })])).computer(),
    settings: { motion: 'reduced' },
    prepare: async (app) => {
      const { id } = await app.profiles.create({ name: 'Lina', age: 6, avatar: AVATAR });
      await app.profiles.update(id, changes);
      await app.profiles.select(id);
    },
  });

const cards = () => [...document.querySelectorAll<HTMLButtonElement>('.mem-card')];
const isOpen = (card: HTMLElement) => card.dataset.open !== undefined;
/** Turns the cards in pairs, without a single mistake. */
async function playToTheEnd() {
  await waitFor(() => expect(cards().length > 0 && !cards().some(isOpen)).toBe(true), PATIENT);
  for (const key of cards().map((card) => card.dataset.card!).sort()) {
    await waitFor(() => {
      const card = cards().find((one) => one.dataset.card === key)!;
      if (!isOpen(card)) fireEvent.click(card);
      expect(isOpen(card)).toBe(true);
    }, PATIENT);
  }
}

it('opens any game of a world, at the level that a child wants, and offers one level more', async () => {
  const { app } = await open('/worlds/meadow');
  await button('Game 1: farm');
  // Nothing before the third game was played.
  fireEvent.click(await button('Game 3: pond'));
  fireEvent.click(await button('Level: Easy'));
  const dialog = await screen.findByRole('dialog', { name: 'Which level?' }, PATIENT);
  expect(within(dialog).getByRole('button', { name: 'Easy' }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Medium' }));
  await button('Level: Medium');
  await playToTheEnd();

  fireEvent.click(await button('A present for you!'));
  expect(app.progress.getState().attempts).toMatchObject([{ activityId: 'pond', difficulty: 2, stars: 3 }]);
  fireEvent.click(await button('Open the present'));
  fireEvent.click(await button('One level higher: Hard'));
  fireEvent.click(await button('Level: Hard'));
  expect(within(await screen.findByRole('dialog', { name: 'Which level?' }, PATIENT)).getAllByRole('img').map((stars) => stars.getAttribute('aria-label'))).toEqual(['0 stars out of 3', '3 stars out of 3', '0 stars out of 3']);
}, 60_000);

it('keeps the level that a grown-up has chosen', async () => {
  const { app } = await open('/play/farm', { level: 2 });
  await playToTheEnd();
  expect(screen.queryByRole('button', { name: /^Level/ })).toBeNull();
  fireEvent.click(await button('A present for you!'));
  fireEvent.click(await button('Open the present'));
  await button('Play again');
  expect(app.progress.getState().attempts).toMatchObject([{ difficulty: 2, stars: 3 }]);
  expect(screen.queryByRole('button', { name: /^One level higher/ })).toBeNull();
}, 60_000);
