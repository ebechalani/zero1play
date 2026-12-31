// @vitest-environment happy-dom
// A story from an empty page to a child who plays it, also on another computer.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { newDialogue, newEnding, newGame, newStory, zCatalog, type Mission } from '@zero1/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { button, CATALOG, createWorld, farm, game, heading, openApp, PATIENT, toast, type OpenedApp } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const CLASSROOM = zCatalog.parse({ worlds: [{ id: 'my-classroom', name: { en: 'My Classroom' }, tagline: { en: 'Made for you' }, order: 1, backgroundId: null, palette: { primary: '#2563EB', secondary: '#FBBF24', accent: '#FF6B6B' } }] });
/** The field in the open scene. The name at the top of the editor can be changed as well. */
const titleField = async () => {
  const desk = await screen.findByLabelText('The scene', undefined, PATIENT);
  return within(desk).findByRole<HTMLInputElement>('textbox', { name: /^Title/ }, PATIENT);
};
/** What somebody says stands in a bubble, and is told to people who listen. */
const says = async (words: string) => expect(await screen.findAllByText(words, undefined, PATIENT)).not.toHaveLength(0);

/** Zero says something, then perhaps comes a game, and then it is over. */
function tell(id: string, title: string, { gameId, ...changes }: Partial<Mission> & { gameId?: string } = {}): Mission {
  const end = { ...newEnding(), text: { en: 'The hen is home again.' } };
  const play = gameId && { ...newGame(gameId), next: end.id };
  const talk = newDialogue();
  const first = { ...talk, lines: [{ ...talk.lines[0], text: { en: 'Where is my hen?' } }], next: play ? play.id : end.id };
  return newStory({ createdAt: '2026-05-20T10:00:00.000Z', id, status: 'published', title: { en: title }, startId: first.id, scenes: [first, ...(play ? [play] : []), end], ...changes });
}
const withStory = async (changes: Parameters<typeof tell>[2] = {}, path = '/activities?show=stories') =>
  openApp(path, {
    computer: (await createWorld([await farm(undefined, { catalog: { ...CATALOG, worlds: CLASSROOM.worlds } })])).computer(),
    prepare: async (app) => {
      await app.workshop.save(game('pairs', undefined, { title: { en: 'Animal pairs' } }));
      await app.workshop.saveStory(tell('hen', 'The lost hen', changes));
    },
  });
const own = ({ app }: OpenedApp) => app.workshop.getState().stories;
const choose = async (story: string, entry: string | RegExp) => {
  fireEvent.click(await button(`More for "${story}"`));
  fireEvent.click(await screen.findByRole('menuitem', { name: entry }, PATIENT));
};

it('begins with an empty page and is kept from its first change on', async () => {
  const opened = await openApp('/activities?show=stories');
  await heading('Tell your own stories');
  fireEvent.click((await screen.findAllByRole('button', { name: 'New story' }, PATIENT))[0]);
  await waitFor(() => expect(location.hash).toMatch(/^#\/activities\/story\/[\w-]+\?new=1$/), PATIENT);
  const title = await titleField();
  expect(own(opened)).toEqual([]);
  // There is nothing yet that children could play.
  expect((await button('Finish')).hasAttribute('disabled')).toBe(true);

  fireEvent.change(title, { target: { value: 'The lost hen' } });
  fireEvent.click(await button('Back'));
  await heading('The lost hen');
  expect(own(opened)).toMatchObject([{ title: { en: 'The lost hen' }, status: 'draft' }]);
  await screen.findByText('Not finished', undefined, PATIENT);

  // The address of the new story still leads to it, for example after the page was loaded again.
  opened.go(`/activities/story/${own(opened)[0].id}?new=1`);
  expect((await titleField()).value).toBe('The lost hen');
}, 90_000);

it('is finished by the teacher and played to its end by a child', async () => {
  const opened = await withStory({ status: 'draft' }, '/worlds/my-classroom');
  opened.app.settings.update({ motion: 'reduced' });
  await button(/Animal pairs/);
  expect(screen.queryByRole('button', { name: /The lost hen/ })).toBeNull();

  opened.go('/activities/story/hen');
  fireEvent.click(await button('Finish'));
  const dialog = await screen.findByRole('dialog', { name: 'Your story is ready' }, PATIENT);
  await waitFor(() => expect(own(opened)[0].status).toBe('published'), PATIENT);
  fireEvent.click(await button('Play', dialog));

  await says('Where is my hen?');
  fireEvent.click(await button('Next'));
  await says('The hen is home again.');
  await waitFor(() => expect(opened.app.progress.getState().missionsDone).toEqual(['hen']), PATIENT);
  opened.go('/worlds/my-classroom');
  fireEvent.click(await button(/The lost hen/));
  await waitFor(() => expect(location.hash).toBe('#/story/hen?from=%2Fworlds%2Fmy-classroom'), PATIENT);
}, 90_000);

it('travels to another computer together with its games', async () => {
  const opened = await withStory({ gameId: 'pairs' });
  await choose('The lost hen', /^Save as a file/);
  await waitFor(() => expect(opened.saved).toHaveLength(1), PATIENT);
  const [{ name, bytes }] = opened.saved;
  expect(name).toBe('The_lost_hen.zero1');

  const home = await openApp('/activities', { computer: (await createWorld()).computer() });
  await heading('Your games will live here');
  await home.arrive([{ name, bytes }]);
  // It begins right away.
  await toast('"The lost hen" was added');
  await says('Where is my hen?');
  expect(home.app.workshop.getState().activities.map(({ title }) => title.en)).toEqual(['Animal pairs']);
  home.go('/activities?show=stories');
  await heading('The lost hen');
  expect(own(home)).toHaveLength(1);
}, 90_000);

it('is copied, hidden, deleted and brought back', async () => {
  const opened = await withStory();
  await heading('The lost hen');
  await choose('The lost hen', 'Duplicate');
  await heading('The lost hen (copy)');
  await choose('The lost hen', 'Hide from children');
  await toast('Children no longer see it');
  expect(opened.app.workshop.story('hen')!.status).toBe('hidden');

  await choose('The lost hen', 'Delete');
  await toast('"The lost hen" was deleted');
  expect(own(opened)).toHaveLength(1);
  fireEvent.click(await button('Undo'));
  await heading('The lost hen');
  expect(opened.app.workshop.story('hen')!.status).toBe('hidden');
}, 90_000);

it('can begin as a copy of one of ours, which stays as it is', async () => {
  const ours = tell('rocket', 'Repair the rocket', { origin: 'zero1' });
  const { computer } = await createWorld([await farm(undefined, { missions: [ours] })]);
  const opened = await openApp('/create', { computer: computer() });
  fireEvent.click(await button(/^Tell a story/));
  const dialog = await screen.findByRole('dialog', { name: 'How does your story begin?' }, PATIENT);
  fireEvent.click(await button(/^Repair the rocket/, dialog));
  expect((await titleField()).value).toBe('Repair the rocket (copy)');
  const [copy] = own(opened);
  expect(copy).toMatchObject({ origin: 'teacher', status: 'draft' });
  expect(location.hash).toBe(`#/activities/story/${copy.id}`);
  expect(opened.app.library.missions()[0].title).toEqual({ en: 'Repair the rocket' });

  // Among all the games it can be played, and with the tools of grown-ups copied as well.
  opened.go('/browse?tools=1');
  await screen.findByText('1 story · 3 games', undefined, PATIENT);
  fireEvent.click(await button('More for Repair the rocket'));
  fireEvent.click(within(await screen.findByRole('menu', undefined, PATIENT)).getByRole('menuitem', { name: 'Make my own version' }));
  await waitFor(() => expect(own(opened)).toHaveLength(2), PATIENT);
}, 90_000);
