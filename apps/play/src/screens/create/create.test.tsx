// @vitest-environment happy-dom
// From an idea to finished games: with a template, and with Zero1 Magic.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { CATALOG as OURS } from '@zero1/content/catalog/index.ts';
import type { Recorder } from '@zero1/audio';
import { readActivityFile, type Resource } from '@zero1/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ANIMALS, button, createWorld, farm, game, heading, openApp, PATIENT, toast, type OpenedApp } from '../../test-kit.tsx';

// A microphone that always hears the same short sound.
vi.mock('@zero1/audio', async (original) => ({
  ...(await original<typeof import('@zero1/audio')>()),
  createRecorder(): Recorder {
    let recording = false;
    return {
      start: async () => void (recording = true),
      async stop() {
        recording = false;
        return { bytes: new TextEncoder().encode('RIFF    WAVEfmt '), mime: 'audio/wav', durationMs: 1500 };
      },
      cancel: () => void (recording = false),
      get recording() {
        return recording;
      },
      level: 0.5,
      elapsedMs: 1500,
    };
  },
}));

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Farm animals in the library, and every template that Zero1 ships. */
async function open(path: string, changes: (animal: Resource) => Partial<Resource> = () => ({})): Promise<OpenedApp> {
  const pack = await farm();
  const resources = pack.resources.map((animal) => ({ ...animal, kind: 'animal' as const, category: 'animals', ...changes(animal) }));
  const catalog = { ...OURS, collections: [{ id: 'set-pets', name: { en: 'Pets' }, color: '#14B8A6', resourceIds: ['cat', 'dog', 'nowhere'] }] };
  return openApp(path, { computer: (await createWorld([{ ...pack, resources, catalog }])).computer() });
}
const own = ({ app }: OpenedApp) => app.workshop.getState().activities;
/** A picture in the library. Its name may be followed by what it is used for. */
const picture = (name: string) => screen.findByRole('button', { name: new RegExp(`^${name}\\b`) }, PATIENT);

it('begins with a template and its pictures, and children see the game when it is finished', async () => {
  const opened = await open('/create');
  fireEvent.click(await button(/^Memory cards/));
  const dialog = await screen.findByRole('dialog', undefined, PATIENT);
  const use = await button('Use', dialog);
  expect(use.hasAttribute('disabled')).toBe(true);
  for (const name of ANIMALS) fireEvent.click(await picture(name));
  fireEvent.click(use);

  await waitFor(() => expect(location.hash).toMatch(/^#\/create\/edit\/act/), PATIENT);
  const [game] = own(opened);
  expect(game).toMatchObject({ templateId: 'memory-pictures', status: 'draft', origin: 'teacher', config: { items: ANIMALS } });

  fireEvent.click(await button('Finish'));
  const ready = await screen.findByRole('dialog', { name: 'Your game is ready' }, PATIENT);
  await waitFor(() => expect(own(opened)[0].status).toBe('published'), PATIENT);
  for (const way of ['Play', 'Present on the board', 'Print a worksheet', 'Save as a file', 'More games with these pictures']) await button(way, ready);
  fireEvent.click(await button('More games with these pictures', ready));
  await heading('Your pictures');
  for (const name of ANIMALS) await button(`Take "${name}" out`);
}, 120_000);

it('leads to our games with their menus, and back again', async () => {
  const { app } = await open('/create');
  const [ours] = app.library.activities().filter(({ status }) => status === 'published');
  fireEvent.click(await button(/^Use one of our games/));
  fireEvent.click(await button(`More for ${ours.title.en}`));
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Play' }, PATIENT));
  await waitFor(() => expect(location.hash).toContain(`#/play/${ours.id}`), PATIENT);
  fireEvent.click(await button('Stop playing'));
  await button(`More for ${ours.title.en}`);
  fireEvent.click(await button('Back'));
  await waitFor(() => expect(location.hash).toBe('#/create'), PATIENT);
}, 60_000);

it('makes a whole lesson of a sentence, which children see when the teacher has looked at it', async () => {
  const opened = await open('/create/magic');
  await heading('Games appear here');
  fireEvent.change(await screen.findByRole('textbox', { name: /What would you like to do/ }, PATIENT), { target: { value: 'Two easy games about the cow, the duck, the hen and the unicorn' } });
  fireEvent.click(await button('Find pictures'));

  await screen.findByText('No pictures for: unicorn', undefined, PATIENT);
  for (const name of ['cow', 'duck', 'hen']) await button(`Take "${name}" out`);
  expect(screen.queryByRole('button', { name: 'Take "cat" out' })).toBeNull();
  await screen.findByText('2 games chosen', undefined, PATIENT);

  fireEvent.click(await button('Make a lesson'));
  await waitFor(() => expect(location.hash).toMatch(/^#\/activities\/lesson\//), PATIENT);
  const [lesson] = opened.app.workshop.getState().lessons;
  expect(lesson.status).toBe('hidden');
  expect(lesson.steps.map(({ activityId }) => activityId).toSorted()).toEqual(own(opened).map(({ id }) => id).toSorted());
  expect(own(opened)).toHaveLength(2);
  expect(own(opened).every(({ difficulty }) => difficulty === 1)).toBe(true);
}, 120_000);

it('turns a ready-made set into games, and asks for what is missing', async () => {
  const opened = await open('/create/magic', ({ id }) => (id === 'cat' ? { name: { fr: 'chat' } } : {}));
  fireEvent.click(await button('Pets'));
  // Only what is really in the library counts.
  await button('Take "dog" out');
  expect(screen.getAllByRole('button', { name: /^Take ".*" out$/ })).toHaveLength(2);
  await heading('More games are possible');

  fireEvent.click(await button('Choose all'));
  fireEvent.click(await button('Choose none'));
  await screen.findByText('0 games chosen', undefined, PATIENT);
  expect((await button('Open in the studio')).hasAttribute('disabled')).toBe(true);
  fireEvent.click(within(screen.getByRole('main')).getAllByRole('button', { pressed: false })[0]);
  fireEvent.click(await button('Open in the studio'));
  await waitFor(() => expect(location.hash).toMatch(/^#\/create\/edit\//), PATIENT);
  expect(own(opened)).toHaveLength(1);
  expect(own(opened)[0].status).toBe('draft');
}, 120_000);

it('keeps a voice that is still being recorded when the teacher finishes or leaves', async () => {
  const opened = await openApp('/activities', { prepare: (app) => Promise.all(['one', 'two'].map((id) => app.workshop.save(game(id, ANIMALS, { origin: 'teacher', title: { en: `Game ${id}` } })))) });
  const record = async (id: string) => {
    opened.go(`/create/edit/${id}`);
    await screen.findAllByText(`Game ${id}`, undefined, PATIENT);
    fireEvent.click(await screen.findByRole('tab', { name: 'Words' }, PATIENT));
    fireEvent.click(await button('Record'));
    await button('Stop');
  };
  const voice = (id: string) => opened.app.workshop.activity(id)?.voice.en?.durationMs;

  // The dialog covers the button that ends the recording. A file that is saved from it has the voice.
  await record('one');
  const finish = await button('Finish');
  fireEvent.click(finish);
  fireEvent.click(await button('Save as a file', await screen.findByRole('dialog', { name: 'Your game is ready' }, PATIENT)));
  await waitFor(() => expect(opened.saved).toHaveLength(1), PATIENT);
  expect(voice('one')).toBe(1500);
  const file = await readActivityFile(opened.saved[0].bytes);
  expect(file.activities.map((one) => one.voice.en?.durationMs)).toEqual([1500]);

  await record('two');
  opened.go('/activities');
  await waitFor(() => expect(voice('two')).toBe(1500), PATIENT);
}, 120_000);

it('keeps what was there before every visit, however soon somebody comes back', async () => {
  const opened = await openApp('/activities', { prepare: (app) => app.workshop.save(game('mine', ANIMALS, { origin: 'teacher', title: { en: 'First' } })) });
  const rename = async (from: string, to: string) => {
    opened.go('/create/edit/mine');
    fireEvent.change(await screen.findByDisplayValue(from, undefined, PATIENT), { target: { value: to } });
    // The same visit goes on for a while.
    await waitFor(() => expect(own(opened)[0].title.en).toBe(to), PATIENT);
    fireEvent.change(await screen.findByDisplayValue(to, undefined, PATIENT), { target: { value: `${to}!` } });
    opened.go('/activities');
    await waitFor(() => expect(own(opened)[0].title.en).toBe(`${to}!`), PATIENT);
  };
  await rename('First', 'Second');
  await rename('Second!', 'Third');
  await rename('Third!', 'Fourth');
  expect((await opened.app.workshop.revisions('mine')).map(({ activity }) => activity.title.en)).toEqual(['Third!', 'Second!', 'First']);
}, 120_000);

it('says so when a game or a template is not here', async () => {
  const opened = await open('/create/edit/elsewhere');
  await heading('This activity is not on this device');
  opened.go('/create/new/no-such-game');
  await heading('This game is not available here');
}, 60_000);

it('tells the teacher when nothing could be kept', async () => {
  const opened = await open('/create/magic');
  fireEvent.click(await button('Pets'));
  const make = await button('Only the games');
  vi.spyOn(opened.app.workshop, 'save').mockRejectedValue(new Error('No room'));
  fireEvent.click(make);
  await toast('That could not be saved');
  expect(location.hash).toBe('#/create/magic');
}, 60_000);
