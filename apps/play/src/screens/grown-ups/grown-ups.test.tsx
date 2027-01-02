// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Zero1App } from '@zero1/runtime';
import { pack } from '@zero1/core/content/test-kit.ts';
import { story } from '@zero1/core/file/fixtures.ts';
import { AVATAR, button, createWorld, farm, game, heading, openApp, PATIENT, result, toast } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Two children, each of whom has played one game. The second one played last. */
const twoChildren = async (app: Zero1App) => {
  for (const name of ['Lina', 'Karim']) {
    await app.profiles.select((await app.profiles.create({ name, avatar: AVATAR, companion: 'one', age: 6 })).id);
    await app.progress.finish(result(app.library.activity('farm')!));
  }
};
const child = (app: Zero1App, name: string) => app.profiles.getState().profiles.find((one) => one.name === name);
const dialog = () => screen.findByRole('dialog', undefined, PATIENT);
const field = async (label: string, inside: HTMLElement = document.body) => within(inside).findByLabelText(label, undefined, PATIENT);
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } });
/** Opens the small menu beside a child. */
const choose = async (name: string, entry: string) => {
  const row = (await screen.findByText(name, { selector: 'strong' }, PATIENT)).closest('li')!;
  fireEvent.click(await button('More', row));
  fireEvent.click(await screen.findByRole('menuitem', { name: entry }, PATIENT));
};

it('changes a child, and the level that a grown-up chose stays', async () => {
  const { app } = await openApp('/grown-ups', { prepare: twoChildren });
  const row = (await screen.findByText('Lina', { selector: 'strong' }, PATIENT)).closest('li')!;
  fireEvent.click(await button('Change', row));
  const form = await dialog();
  type(await field('First name or nickname', form), '  ');
  fireEvent.click(await button('Save', form));
  await within(form).findByText('Please enter a name', undefined, PATIENT);
  type(await field('First name or nickname', form), 'Lina M.');
  fireEvent.click(await within(form).findByRole('radio', { name: 'Hard' }, PATIENT));
  type(await field('Plays in', form), 'ar');
  fireEvent.click(await button('Save', form));
  await screen.findByText('Lina M.', { selector: 'strong' }, PATIENT);
  expect(child(app, 'Lina M.')).toMatchObject({ level: 3, lang: 'ar', age: 6, companion: 'one' });
}, 90_000);

it('deletes a child only after a second yes, and nothing of anybody else', async () => {
  const { app } = await openApp('/grown-ups', { prepare: twoChildren });
  const { id } = child(app, 'Lina')!;
  const other = child(app, 'Karim')!.id;
  await choose('Lina', 'Delete this profile…');
  fireEvent.click(await button('Cancel', await dialog()));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), PATIENT);
  expect(child(app, 'Lina')).toBeDefined();

  await choose('Lina', 'Delete this profile…');
  fireEvent.click(await button('Delete', await dialog()));
  await toast('Lina was deleted');
  expect(child(app, 'Lina')).toBeUndefined();
  expect(await app.progress.attemptsOf(id)).toEqual([]);
  expect(await app.progress.attemptsOf(other)).toHaveLength(1);
}, 90_000);

it('deletes the play history of a child, but not what was won', async () => {
  const { app } = await openApp('/grown-ups', { prepare: twoChildren });
  const { id, rewards } = child(app, 'Lina')!;
  expect(rewards).not.toEqual([]);
  await choose('Lina', 'Delete the play history…');
  fireEvent.click(await button('Delete', await dialog()));
  await toast('The play history is deleted');
  expect(await app.progress.attemptsOf(id)).toEqual([]);
  expect(child(app, 'Lina')!.rewards).toEqual(rewards);
}, 90_000);

it('saves the results as a table', async () => {
  const { saved } = await openApp('/grown-ups', { prepare: twoChildren });
  fireEvent.click(await button('Save all results as a table'));
  await waitFor(() => expect(saved).toHaveLength(1), PATIENT);
  expect(saved[0].name).toMatch(/^Zero1 results \d{4}-\d\d-\d\d\.csv$/);
  const table = new TextDecoder().decode(saved[0].bytes);
  expect(table).toContain('Lina');
  expect(table).toContain('Karim');
}, 90_000);

it('keeps children out with a code, and lets a grown-up in who has forgotten it', async () => {
  const { app, go } = await openApp('/grown-ups?part=code');
  fireEvent.click(await button('Choose a code'));
  const form = await dialog();
  type(await field('New code, 4 digits', form), '12');
  fireEvent.click(await button('Save', form));
  await within(form).findByText('A code has 4 digits', undefined, PATIENT);
  type(await field('New code, 4 digits', form), '١٢٣٤');
  type(await field('The same code again', form), '4321');
  fireEvent.click(await button('Save', form));
  await within(form).findByText('The two codes are different', undefined, PATIENT);
  type(await field('The same code again', form), '1234');
  fireEvent.click(await button('Save', form));
  await toast('The code is set');
  // The code itself is written down nowhere.
  expect(JSON.stringify(app.settings.getState())).not.toContain('1234');
  fireEvent.click(await button('Lock now'));
  await button('Play');

  go('/create');
  await screen.findByText('Enter your 4-digit code', undefined, PATIENT);
  const enter = async (code: string) => {
    for (const digit of code) fireEvent.click(await button(digit));
  };
  await enter('1111');
  await screen.findByText('That is not the code. Please try again.', undefined, PATIENT);
  expect(screen.queryByRole('heading', { name: 'Create' })).toBeNull();
  // Whoever has forgotten it answers a question that children cannot answer yet.
  fireEvent.click(await button('I forgot the code'));
  const question = await dialog();
  const [a, b] = question.textContent.match(/\d+/g)!.map(Number);
  type(await within(question).findByRole('textbox', undefined, PATIENT), String(a * b));
  fireEvent.submit(question.querySelector('form#forgotten-code')!);
  await heading('Create');
  expect(app.settings.getState().pin).toBeNull();
}, 120_000);

it('shows the part that another screen leads to, also on a phone', async () => {
  const seen: (string | null)[] = [];
  vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
    seen.push(this.getAttribute('aria-current') && this.textContent);
  });
  await openApp('/grown-ups?part=storage');
  await waitFor(() => expect(seen).toContain('Storage and privacy'), PATIENT);
}, 90_000);

it('says which lessons and activities need a pack before it is removed', async () => {
  const SPACE = ['rocket', 'star', 'moon', 'robot'];
  const world = await createWorld([await farm(), await pack('space', SPACE, { activities: [game('space-pairs', SPACE)] })]);
  const { app } = await openApp('/grown-ups?part=content', {
    computer: world.computer(),
    prepare: async (app) => {
      await app.content.check();
      await app.content.install(['space']);
      await app.workshop.save(game('mine', SPACE, { origin: 'teacher', title: { en: 'My space game' } }));
      await app.workshop.saveLesson({ title: { en: 'Friday' }, steps: [{ activityId: 'space-pairs' }, { activityId: 'farm' }] });
    },
  });
  fireEvent.click(await button('Remove'));
  const question = await dialog();
  await within(question).findByText(/My space game/, undefined, PATIENT);
  await within(question).findByText(/Friday/, undefined, PATIENT);
  fireEvent.click(await button('Remove', question));
  await toast(/is removed$/);
  expect(app.library.activity('space-pairs')).toBeUndefined();
  // The own game has kept its pictures.
  const { items } = app.workshop.activity('mine')!.config as { items: string[] };
  expect(items.map((id) => app.library.resource(id)?.id ?? app.workshop.activity('mine')!.snapshots.find((one) => one.id === id)?.id)).toEqual(SPACE);
}, 120_000);

it('promises nothing that an app without a library cannot do, because every pack is inside', async () => {
  const world = await createWorld([await farm(), await pack('space', ['rocket', 'moon'], { activities: [game('space-pairs', ['rocket', 'moon'])] })]);
  const computer = world.computer({ installed: true, allInside: true, contentUrl: '', trustedKeys: {} });
  const prepare = async (app: Zero1App) => void Object.assign(app.platform.appUpdate, { supported: false });
  const { go } = await openApp('/grown-ups?part=content', { computer, prepare });
  await screen.findByText('You have everything there is. New packs come with a new version of the app.', undefined, PATIENT);
  expect(screen.getAllByText('Part of the app')).toHaveLength(2);
  for (const name of ['Remove', 'Copy to a file', 'Look now', 'There is no previous version']) expect(screen.queryByRole('button', { name }), name).toBeNull();

  go('/grown-ups?part=about');
  await screen.findByText(/does not look for new versions by itself/, undefined, PATIENT);
  expect(screen.queryByRole('button', { name: 'Look for a new version' })).toBeNull();

  go('/packs');
  await heading('You have everything there is');
  await screen.findByText('New packs come with a new version of the app.', undefined, PATIENT);
  expect(screen.queryByRole('button', { name: /USB|Look for/ })).toBeNull();
  fireEvent.click(await button(/space/i));
  fireEvent.click(await button('Play'));
  await waitFor(() => expect(location.hash).toMatch(/^#\/play\/space-pairs/), PATIENT);
}, 120_000);

it('saves everything that a teacher has made, and all of it comes back', async () => {
  const prepare = async (app: Zero1App) => {
    await app.workshop.save(game('mine', ['cow', 'pig'], { title: { en: 'My animals' } }));
    await app.workshop.saveLesson({ title: { en: 'Monday' }, steps: [{ activityId: 'mine' }, { activityId: 'farm' }] });
    await app.workshop.saveLesson({ title: { en: 'Tuesday' }, steps: [{ activityId: 'farm' }] });
    await app.workshop.saveStory(story('tale', ['mine']));
  };
  const { saved } = await openApp('/grown-ups?part=storage', { prepare });
  fireEvent.click(await button('Delete everything…'));
  const question = await dialog();
  await within(question).findByText('Children: 0 · Games: 1 · Lessons: 2 · Stories: 1', undefined, PATIENT);
  fireEvent.click(await button('Save my games, lessons and stories first', question));
  await toast(/^"My_activities_.*" is saved$/);
  expect(saved.map(({ name }) => name)).toEqual([expect.stringMatching(/^My_activities_\d{4}-\d\d-\d\d\.zero1$/)]);

  const { app, choose: pick } = await openApp('/activities');
  pick([{ name: saved[0].name, bytes: saved[0].bytes }]);
  fireEvent.click((await screen.findAllByRole('button', { name: 'Open a file' }, PATIENT))[0]);
  await toast('Everything from the file was added');
  await toast('Games: 1 · Lessons: 2 · Stories: 1');
  const { activities, lessons, stories } = app.workshop.getState();
  expect([activities, lessons, stories].map((list) => list.map(({ title }) => title.en))).toEqual([['My animals'], ['Tuesday', 'Monday'], ['Story tale']]);
}, 90_000);

it('deletes everything, but only for somebody who has read what that means', async () => {
  const { app } = await openApp('/grown-ups?part=storage', { prepare: twoChildren });
  const again = vi.spyOn(app, 'eraseEverything').mockResolvedValue();
  fireEvent.click(await button('Delete everything…'));
  const question = await dialog();
  const yes = await button('Delete everything', question);
  expect(yes).toHaveProperty('disabled', true);
  fireEvent.click(yes);
  expect(again).not.toHaveBeenCalled();
  fireEvent.click(await within(question).findByRole('checkbox', { name: 'I know that this cannot be undone' }, PATIENT));
  fireEvent.click(yes);
  await waitFor(() => expect(again).toHaveBeenCalledOnce(), PATIENT);
}, 90_000);
