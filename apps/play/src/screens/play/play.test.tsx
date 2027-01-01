// @vitest-environment happy-dom
// A child in a world: every game opens, every level can be chosen, and after a good game there is one more to try.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CATALOG } from '@zero1/content';
import { createActivity, zCatalog, type Activity, type Profile, type Reward, type SessionSnapshot } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { ANIMALS, AVATAR, button, cards, createWorld, farm, findAllPairs, game, giveRoom, halfway, heading, isOpen, openApp, PATIENT } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
  giveRoom();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const palette = { primary: '#8B5CF6', secondary: '#8B5CF6', accent: '#FBBF24' };
const present = (name: string, rule: object, order = 1) => ({ id: name.toLowerCase().replace(' ', '-'), type: 'badge', order, name: { en: name }, description: {}, rule });
const catalog = zCatalog.parse({
  worlds: [{ id: 'meadow', order: 1, name: { en: 'Meadow' }, tagline: {}, palette, backgroundId: null }],
  rewards: [present('First steps', { kind: 'activities', count: 1 })],
});
/** Games with a single round, one after the other on the path of a world. */
const GAMES = ['farm', 'barn', 'pond'].map((id, order) => game(id, ANIMALS, { worldId: 'meadow', order, rules: { ...game(id).rules, rounds: 1 } }));
const open = async (path: string, changes: Partial<Profile> = {}, { activities = GAMES, begun = [], rewards = catalog.rewards }: { activities?: Activity[]; begun?: SessionSnapshot[]; rewards?: Reward[] } = {}) =>
  openApp(path, {
    computer: (await createWorld([await farm(undefined, { activities, catalog: { ...catalog, rewards } })])).computer(),
    settings: { motion: 'reduced' },
    prepare: async (app) => {
      const { id } = await app.profiles.create({ name: 'Lina', age: 6, avatar: AVATAR });
      await app.profiles.update(id, changes);
      await app.profiles.select(id);
      for (const session of begun) await app.progress.saveSession(session);
    },
  });

/** One touch unwraps a present. The child can go on when everybody has seen what was in it. */
async function unwrap(present = 'A present for you!') {
  fireEvent.click(await button(present));
  await waitFor(() => expect(document.querySelector('.zp-done')!.getAttribute('data-step')).toBe('seen'), PATIENT);
}

/** How many rounds are finished. */
const round = () => screen.getByRole('progressbar').getAttribute('aria-valuenow');

it('asks the question of the level at which a game goes on', async () => {
  const template = CATALOG.templates.find(({ id }) => id === 'more-or-less')!;
  const more = createActivity({ engine: ENGINES.compare, template, catalog: CATALOG, resources: [], lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'more' });
  const { app, heard, go } = await open('/play/more', { age: 5 }, { activities: [more] });
  fireEvent.click(await button('Level: Easy'));
  fireEvent.click(within(await screen.findByRole('dialog', { name: 'Which level?' }, PATIENT)).getByRole('button', { name: 'Medium' }));
  await button('Level: Medium');
  // One of them is right, and the next round begins.
  await waitFor(() => expect(document.querySelectorAll('[data-answer="left"], [data-answer="right"]')).toHaveLength(2), PATIENT);
  for (const side of ['left', 'right']) fireEvent.click(document.querySelector(`[data-answer="${side}"]`)!);
  await waitFor(() => expect(app.progress.session('more')?.difficulty).toBe(2), PATIENT);
  go('/');
  await waitFor(() => expect(document.querySelector('.zp')).toBeNull(), PATIENT);
  heard.length = 0;
  go('/play/more');
  await button('Level: Medium');
  await waitFor(() => expect(heard[0]?.text).toBe('Where are there fewer?'), PATIENT);
}, 90_000);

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
  await findAllPairs();

  await unwrap();
  expect(app.progress.getState().attempts).toMatchObject([{ activityId: 'pond', difficulty: 2, stars: 3 }]);
  fireEvent.click(await button('One level higher: Hard'));
  fireEvent.click(await button('Level: Hard'));
  expect(within(await screen.findByRole('dialog', { name: 'Which level?' }, PATIENT)).getAllByRole('img').map((stars) => stars.getAttribute('aria-label'))).toEqual(['0 stars out of 3', '3 stars out of 3', '0 stars out of 3']);
}, 60_000);

it('keeps the level of a game in which nothing can be wrong, also when the child leaves in the middle', async () => {
  const template = CATALOG.templates.find(({ id }) => id === 'press-any-key')!;
  const made = createActivity({ engine: ENGINES.typing, template, catalog: CATALOG, resources: [], lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'keys' });
  // A teacher wanted one level for everybody before this became a game without questions. The switch is not shown any more.
  const { go } = await open('/play/keys', {}, { activities: [{ ...made, adaptive: false }] });
  fireEvent.click(await button('Level: Easy'));
  fireEvent.click(within(await screen.findByRole('dialog', { name: 'Which level?' }, PATIENT)).getByRole('button', { name: 'Hard' }));
  await button('Level: Hard');
  go('/');
  await waitFor(() => expect(document.querySelector('.zp')).toBeNull(), PATIENT);
  go('/play/keys');
  await button('Level: Hard');
}, 60_000);

it('keeps the level of such a game also when it was chosen at the end', async () => {
  const template = CATALOG.templates.find(({ id }) => id === 'press-any-key')!;
  const made = createActivity({ engine: ENGINES.typing, template, catalog: CATALOG, resources: [], lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'keys' });
  const { app } = await open('/play/keys', { freeLevels: { keys: 1 } }, { activities: [{ ...made, rules: { ...made.rules, rounds: 1 } }] });
  await button('Level: Easy');
  await waitFor(() => {
    fireEvent.keyDown(window, { key: 'a', code: 'KeyA' });
    fireEvent.click(screen.getByRole('button', { name: 'I’m done' }));
  }, PATIENT);
  await unwrap();
  fireEvent.click(await button('One level higher: Medium'));
  await button('Level: Medium');
  await waitFor(() => expect(app.profiles.active()?.freeLevels).toEqual({ keys: 2 }), PATIENT);
}, 60_000);

it('keeps the level that a grown-up has chosen', async () => {
  const { app } = await open('/play/farm', { level: 2 });
  await findAllPairs();
  expect(screen.queryByRole('button', { name: /^Level/ })).toBeNull();
  await unwrap();
  await button('Play again');
  expect(app.progress.getState().attempts).toMatchObject([{ difficulty: 2, stars: 3 }]);
  expect(screen.queryByRole('button', { name: /^One level higher/ })).toBeNull();
}, 60_000);

it('starts the next game at its own level, whatever the child has chosen before', async () => {
  // Three pairs are enough here. The teacher wants the second game easy, and the third one was begun some time ago.
  const [first, second, third] = GAMES.map((one) => ({ ...one, config: { items: ANIMALS.slice(0, 3) } }));
  const activities = [first, { ...second, adaptive: false }, { ...third, rules: { ...third.rules, rounds: 3 } }];
  const { app } = await open('/play/farm', {}, { activities, begun: [halfway(activities[2], { difficulty: 2, roundIndex: 1 })] });
  fireEvent.click(await button('Level: Easy'));
  fireEvent.click(within(await screen.findByRole('dialog', { name: 'Which level?' }, PATIENT)).getByRole('button', { name: 'Hard' }));
  await button('Level: Hard');
  await findAllPairs();
  await unwrap();
  fireEvent.click(await button('Next game'));
  await waitFor(() => expect(location.hash).toBe('#/play/barn'), PATIENT);
  await findAllPairs();
  expect(screen.queryByRole('button', { name: /^Level/ })).toBeNull();
  fireEvent.click(await button('Next game'));

  await button('Level: Medium');
  expect(round()).toBe('1');
  expect(app.progress.getState().attempts.map(({ activityId, difficulty }) => [activityId, difficulty])).toEqual([
    ['farm', 3],
    ['barn', 1],
  ]);
}, 60_000);

it('goes on with a game that was begun, unless a grown-up has chosen another level since', async () => {
  const activities = GAMES.map((one) => ({ ...one, rules: { ...one.rules, rounds: 3 } }));
  const begun = ['farm', 'barn'].map((id, index) => halfway(activities[index], { difficulty: id === 'farm' ? 3 : 1, roundIndex: 1 }));
  const { go } = await open('/play/farm', { level: 1 }, { activities, begun });
  // The hard level that was begun would have twelve cards.
  await waitFor(() => expect(cards()).toHaveLength(6), PATIENT);
  expect(round()).toBe('0');
  go('/play/barn');
  await waitFor(() => expect(round()).toBe('1'), PATIENT);
}, 60_000);

it('hands over every present once: with the game that brought it, or else in the room', async () => {
  const sky = { ...present('Blue sky', { kind: 'welcome' }, 1), description: { en: 'Everybody gets this.' } };
  const { rewards } = zCatalog.parse({ rewards: [sky, present('First steps', { kind: 'activities', count: 1 }, 2), present('Dream bed', { kind: 'stars', count: 3 }, 3)] });
  const { app, computer, go } = await open('/play/farm', {}, { rewards });
  await findAllPairs();
  await unwrap();
  await heading('First steps');
  // What welcomes everybody belongs to no game. The second present stays wrapped.
  await button('One more present!');
  fireEvent.click(await button('Back'));
  await waitFor(() => expect(location.hash).toBe('#/worlds/meadow'), PATIENT);
  expect(app.profiles.active()!.rewards.map(({ id, opened }) => [id, opened])).toEqual([['blue-sky', undefined], ['first-steps', true], ['dream-bed', undefined]]);

  const say = vi.spyOn(app.audio, 'say');
  go('/me');
  const dialog = await screen.findByRole('dialog', { name: 'A present for you!' }, PATIENT);
  await within(dialog).findByText('Blue sky', undefined, PATIENT);
  // Whoever cannot read hears what it is, and what it is for.
  await waitFor(() => expect(say).toHaveBeenLastCalledWith('Blue sky. Everybody gets this.', 'en'), PATIENT);
  // A quick finger touches twice. It does not send the next present away, which nobody has seen yet.
  const hooray = await button('Hooray!', dialog);
  fireEvent.click(hooray);
  fireEvent.click(hooray);
  // A window that closes shows its last words for a moment, but nobody can touch them any more.
  expect(within(dialog).getByText('Dream bed').closest('[inert]')).toBeNull();
  await waitFor(() => {
    fireEvent.click(hooray);
    expect(app.profiles.active()!.rewards.every(({ seen }) => seen)).toBe(true);
  }, PATIENT);

  // With nothing left to unwrap, the room is just the room.
  const { app: again } = await openApp('/worlds/meadow', { computer });
  await again.profiles.update(again.profiles.active()!.id, ({ rewards: won }) => ({ rewards: won.map((one) => ({ ...one, seen: false, opened: true })) }));
  location.hash = '#/me';
  dispatchEvent(new PopStateEvent('popstate'));
  await waitFor(() => expect(again.profiles.active()!.rewards.every(({ seen }) => seen)).toBe(true), PATIENT);
  expect(screen.queryByRole('dialog')).toBeNull();
}, 90_000);

it('lets a child who only had a look leave with one touch, and asks when a game would wait', async () => {
  const { app } = await open('/worlds/meadow');
  fireEvent.click(await button('Game 1: farm'));
  await waitFor(() => expect(cards().length).toBeGreaterThan(0), PATIENT);
  fireEvent.click(await button('Stop playing'));
  await waitFor(() => expect(location.hash).toBe('#/worlds/meadow'), PATIENT);

  fireEvent.click(await button('Game 1: farm'));
  await waitFor(() => expect(cards().length > 0 && !cards().some(isOpen)).toBe(true), PATIENT);
  const [first] = cards();
  const twin = cards().find((card) => card !== first && card.dataset.card!.split(':')[0] === first!.dataset.card!.split(':')[0])!;
  fireEvent.click(first!);
  fireEvent.click(twin);
  await waitFor(() => expect(cards().filter((card) => /correct|matched/.test(card.dataset.state!))).toHaveLength(2), PATIENT);
  fireEvent.click(await button('Stop playing'));
  const dialog = await screen.findByRole('dialog', { name: 'Stop playing?' }, PATIENT);
  within(dialog).getByText(/Your game waits/);
  fireEvent.click(await button('Stop', dialog));
  await waitFor(() => expect(location.hash).toBe('#/worlds/meadow'), PATIENT);
  await waitFor(() => expect(app.progress.getState().sessions).toMatchObject([{ activityId: 'farm' }]), PATIENT);

  // Whoever starts again does not find the old game later, even without a single move.
  fireEvent.click(await button('Game 1: farm'));
  await waitFor(() => expect(cards().length).toBeGreaterThan(0), PATIENT);
  fireEvent.click(await button('Stop playing'));
  fireEvent.click(await button('Start again', await screen.findByRole('dialog', { name: 'Stop playing?' }, PATIENT)));
  await waitFor(() => expect(app.progress.getState().sessions).toEqual([]), PATIENT);
  fireEvent.click(await button('Stop playing'));
  await waitFor(() => expect(location.hash).toBe('#/worlds/meadow'), PATIENT);
  expect(app.progress.getState().sessions).toEqual([]);
}, 90_000);

it('gives the stars also to a child who is quicker than the cheering for the last round', async () => {
  const { app } = await open('/play/farm');
  await findAllPairs();
  await waitFor(() => expect(round()).toBe('1'), PATIENT);
  fireEvent.click(await button('Stop playing'));
  await waitFor(() => expect(app.progress.getState().attempts).toMatchObject([{ activityId: 'farm', stars: 3 }]), PATIENT);
  expect(screen.queryByRole('dialog')).toBeNull();
  await unwrap();
  expect(app.progress.getState().sessions).toEqual([]);
}, 60_000);

it('gives them as soon as the last pair is found, before the cheering has begun', async () => {
  const { app } = await open('/play/farm');
  await findAllPairs();
  await waitFor(() => expect(document.querySelector('.mem-table')!.hasAttribute('data-over')).toBe(true), PATIENT);
  expect(round()).toBe('0');
  fireEvent.click(await button('Stop playing'));
  await waitFor(() => expect(app.progress.getState().attempts).toMatchObject([{ activityId: 'farm', stars: 3 }]), PATIENT);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(app.progress.getState().sessions).toEqual([]);
}, 60_000);

it('keeps them for a child who leaves with the back button of the tablet', async () => {
  const { app } = await open('/worlds/meadow');
  fireEvent.click(await button('Game 1: farm'));
  await findAllPairs();
  await waitFor(() => expect(document.querySelector('.mem-table')!.hasAttribute('data-over')).toBe(true), PATIENT);
  history.back();
  await waitFor(() => expect(location.hash).toBe('#/worlds/meadow'), PATIENT);
  await waitFor(() => expect(app.progress.getState().attempts).toMatchObject([{ activityId: 'farm', stars: 3, completed: true }]), PATIENT);
  expect(app.progress.getState().sessions).toEqual([]);
  // Nobody has seen the present yet, so it waits in the room.
  expect(app.profiles.active()!.rewards).toMatchObject([{ id: 'first-steps', seen: false }]);
}, 60_000);

it('has a round behind it as soon as that is solved', async () => {
  const activities = GAMES.map((one) => ({ ...one, rules: { ...one.rules, rounds: 2 } }));
  const { app } = await open('/worlds/meadow', {}, { activities });
  fireEvent.click(await button('Game 1: farm'));
  await findAllPairs();
  await waitFor(() => expect(document.querySelector('.mem-table')!.hasAttribute('data-over')).toBe(true), PATIENT);
  history.back();
  await waitFor(() => expect(location.hash).toBe('#/worlds/meadow'), PATIENT);
  await waitFor(() => expect(app.progress.getState().sessions).toMatchObject([{ activityId: 'farm', roundIndex: 1 }]), PATIENT);
  expect(app.progress.getState().attempts).toEqual([]);
}, 60_000);

it('has a finished game also when the tablet is put away during the cheering', async () => {
  const { app } = await open('/play/farm');
  await findAllPairs();
  await waitFor(() => expect(round()).toBe('1'), PATIENT);
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  await waitFor(() => expect(app.progress.getState().attempts).toMatchObject([{ activityId: 'farm', stars: 3 }]), PATIENT);
  expect(app.progress.getState().sessions).toEqual([]);
}, 60_000);

it('asks as soon as a child has touched something, and keeps a game only when there is something to keep', async () => {
  const { app } = await open('/worlds/meadow');
  fireEvent.click(await button('Game 1: farm'));
  await waitFor(() => expect(cards().length > 0 && !cards().some(isOpen)).toBe(true), PATIENT);
  fireEvent.click(cards()[0]!);
  fireEvent.click(await button('Stop playing'));
  const dialog = await screen.findByRole('dialog', { name: 'Stop playing?' }, PATIENT);
  expect(within(dialog).queryByText(/Your game waits/)).toBeNull();
  fireEvent.click(await button('Keep playing', dialog));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Stop playing?' })).toBeNull(), PATIENT);
  expect(cards().filter(isOpen)).toHaveLength(1);
  fireEvent.click(await button('Stop playing'));
  fireEvent.click(await button('Stop', await screen.findByRole('dialog', { name: 'Stop playing?' }, PATIENT)));
  await waitFor(() => expect(location.hash).toBe('#/worlds/meadow'), PATIENT);
  expect(app.progress.getState().sessions).toEqual([]);
}, 90_000);
