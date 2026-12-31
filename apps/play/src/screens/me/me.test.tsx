// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { zCatalog, type Activity } from '@zero1/core';
import type { Zero1App } from '@zero1/runtime';
import { ANIMALS, AVATAR, button, createWorld, farm, game, heading, openApp, PATIENT, result, toast } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The pretend browser has no printer. */
const plugInPrinter = () => {
  const print = vi.fn();
  vi.stubGlobal('print', print);
  return print;
};

const palette = { primary: '#8B5CF6', secondary: '#8B5CF6', accent: '#FBBF24' };
const place = (id: string, order: number, en: string, others = {}) => ({ id, order, name: { en, ...others }, tagline: {}, palette, backgroundId: null });
const present = (id: string, type: string, name: string, rule: object, order: number) => ({ id, type, order, name: { en: name }, description: { en: `${name}: that is how it was.` }, rule });
const catalog = zCatalog.parse({
  worlds: [place('kingdom', 1, 'Number Kingdom', { fr: 'Le royaume des nombres', ar: 'مَمْلَكَةُ الْأَعْدَاد' }), place('forest', 2, 'Letter Forest')],
  skills: [{ id: 'count', name: { en: 'Count to 5' }, worldId: 'kingdom', order: 1 }],
  rewards: [
    present('first', 'badge', 'First steps', { kind: 'activities', count: 1 }, 1),
    present('third', 'trophy', 'Bronze cup', { kind: 'activities', count: 3 }, 2),
    present('hat', 'accessory', 'A hat', { kind: 'activities', count: 1 }, 3),
  ],
});
const at = (id: string, worldId: string, changes: Partial<Activity> = {}) => game(id, ANIMALS, { worldId, skills: ['count'], ...changes });
const activities = [at('count', 'kingdom'), at('final', 'kingdom', { mastery: true }), at('letters', 'forest', { mastery: true })];
const computer = async () => (await createWorld([await farm(undefined, { activities, catalog })])).computer();

/** A child plays these games, one after the other. */
const playsAs =
  (name: string, ...games: [id: string, changes?: Parameters<typeof result>[1]][]) =>
  async (app: Zero1App) => {
    await app.profiles.select((await app.profiles.create({ name, avatar: AVATAR })).id);
    for (const [id, changes] of games) await app.progress.finish(result(app.library.activity(id)!, changes), 'en');
  };
const plays = (...games: [id: string, changes?: Parameters<typeof result>[1]][]) => playsAs('Maya', ...games);

it('leads from a stamp in the passport to the certificate, and prints it', async () => {
  const { app, heard } = await openApp('/me/progress', { computer: await computer(), prepare: plays(['count'], ['final']) });
  await heading('Maya');
  await button('2 games finished');
  await button('Letter Forest, a stamp for later');
  fireEvent.click(await button('Number Kingdom. We finished 2 of 2 games here. My certificate'));
  fireEvent.click(await button('My certificate', await screen.findByRole('dialog', undefined, PATIENT)));

  const paper = await screen.findByRole('group', { name: 'My certificate' }, PATIENT);
  for (const words of ['Certificate', 'Maya', 'for winning the big challenge:', 'Number Kingdom']) within(paper).getByText(words);
  // A voice from the internet reads it as well, but not the name.
  const certificate = heard.find(({ text }) => text.includes('Maya'))!;
  expect(certificate.byStranger).toBe(certificate.text.replace('Maya', 'me'));
  const print = plugInPrinter();
  fireEvent.click(await button('Print it'));
  await waitFor(() => expect(print).toHaveBeenCalledOnce(), PATIENT);
  expect(app.profiles.active()!.certificates).toHaveLength(1);
}, 90_000);

it('reads the certificate of a child without a name in whole sentences', async () => {
  const { app, heard, go } = await openApp('/', { computer: await computer(), prepare: playsAs('', ['final']) });
  // In Arabic, "to" and "me" are one word, so nothing may be put together from two parts.
  for (const [lang, words] of [
    ['en', 'Certificate. This certificate goes to me, for winning the big challenge: Number Kingdom. Well done!'],
    ['fr', 'Diplôme. Ce diplôme est pour moi, pour avoir réussi le grand défi : Le royaume des nombres. Bravo !'],
    ['ar', 'شَهَادَةُ تَقْدِير. هٰذِهِ الشَّهَادَةُ لِي, لِلنَّجَاحِ فِي التَّحَدِّي الْكَبِير: مَمْلَكَةُ الْأَعْدَاد. عَمَلٌ رَائِع!'],
  ] as const) {
    app.settings.update({ lang });
    go('/me/certificate/kingdom');
    // French has narrow spaces before some signs.
    await waitFor(() => expect(heard.map(({ text }) => text.replace(/\s/g, ' '))).toContain(words), PATIENT);
    go('/me');
    await waitFor(() => expect(document.querySelector('.certificate-room')).toBeNull(), PATIENT);
  }
}, 90_000);

it('keeps the stamp of a world whose certificate is won, also when a grown-up has deleted the play history', async () => {
  const { app } = await openApp('/me/progress', {
    computer: await computer(),
    prepare: async (app) => {
      await plays(['final'])(app);
      await app.progress.clearHistory(app.profiles.active()!.id);
    },
  });
  expect(app.progress.getState().attempts).toEqual([]);
  fireEvent.click(await button('Number Kingdom. We finished 0 of 2 games here. My certificate'));
  const dialog = await screen.findByRole('dialog', undefined, PATIENT);
  within(dialog).getByText('We finished 0 of 2 games here.');
  // The stamp is there already. Nobody has to earn it a second time.
  expect(within(dialog).queryByText('Play here once, and the stamp is yours.')).toBeNull();
  await button('My certificate', dialog);
}, 90_000);

it('shows the way to a certificate that still waits, and knows of none elsewhere', async () => {
  const { go } = await openApp('/me/certificate/forest', { computer: await computer(), prepare: plays(['letters', { firstTry: 1, mistakes: 9 }]) });
  await screen.findByText('A certificate waits for you here: Letter Forest!', {}, PATIENT);
  await screen.findByText('Two stars in the big challenge, and the certificate is yours.', {}, PATIENT);
  expect(screen.queryByRole('button', { name: 'Print it' })).toBeNull();
  fireEvent.click(await button('Let’s go!'));
  await waitFor(() => expect(location.hash).toBe('#/worlds/forest'), PATIENT);
  go('/me/certificate/nowhere');
  await waitFor(() => expect(location.hash).toBe('#/me/progress'), PATIENT);
}, 90_000);

it('puts what was won last into the light, and says how to win the others', async () => {
  await openApp('/me/trophies', { computer: await computer(), prepare: plays(['count']) });
  await screen.findByText('First steps: that is how it was.', {}, PATIENT);
  screen.getByRole('img', { name: 'Won: 1 of 2' });
  // Things to wear belong to the mirror.
  expect(screen.queryByRole('button', { name: /A hat/ })).toBeNull();
  fireEvent.click(await button(/Bronze cup/));
  await screen.findByText('1 of 3', {}, PATIENT);
  await button('Let’s go!');
}, 90_000);

it('tells grown-ups about one child, on the screen, on paper and as a table', async () => {
  const { app, saved, go } = await openApp('/', { computer: await computer(), prepare: plays(['count', { missed: ['cow'], firstTry: 3, mistakes: 3 }], ['count'], ['final']) });
  const { id } = app.profiles.active()!;
  go(`/me/progress?child=${id}`);
  await heading('Maya');
  expect(screen.getAllByRole('term').map((term) => `${term.textContent}: ${term.nextSibling?.textContent}`)).toEqual([
    // The same game twice is one game.
    'Games finished: 2',
    'Stars: 6',
    'Time played: 3 min',
    'Right the first time: 83%',
  ]);
  within(await screen.findByRole('table', undefined, PATIENT)).getByRole('rowheader', { name: /Number Kingdom/ });
  const print = plugInPrinter();
  fireEvent.click(await button('Print'));
  await waitFor(() => expect(print).toHaveBeenCalledOnce(), PATIENT);
  fireEvent.click(await button('Save as a table'));
  await toast(/is saved/);
  expect(saved[0].name).toMatch(/^Zero1 results Maya \d{4}-\d\d-\d\d\.csv$/);
  go('/me/progress?child=nobody');
  await screen.findByText('This child is not on this device', {}, PATIENT);
}, 90_000);
