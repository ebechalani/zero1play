// @vitest-environment happy-dom
// A teacher at the whiteboard, with teams, a lesson and a remote control.
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { lesson } from '@zero1/core/content/test-kit.ts';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ANIMALS, AVATAR, button, createWorld, farm, findAllPairs, game, giveRoom, heading, openApp, PATIENT, type OpenOptions } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const open = async (path: string, options: OpenOptions = {}) =>
  openApp(path, { computer: (await createWorld([await farm(undefined, { sequences: [lesson('week', ['farm', 'barn'])] })])).computer(), settings: { motion: 'reduced' }, ...options });
/** Which round it is, and how many there are. */
const round = async () => {
  const [, at, count] = (await screen.findByText(/^Round \d+ of \d+$/, undefined, PATIENT)).textContent.match(/(\d+) of (\d+)/)!;
  return { at: Number(at), count: Number(count) };
};
const isRound = (at: number) => screen.findByText(new RegExp(`^Round ${at} of`), undefined, PATIENT);
const press = (key: string) => act(() => fireEvent.keyDown(document.body, { key }));
/** Goes through all rounds that are left. */
const toTheEnd = async () => {
  for (let { at, count } = await round(); at <= count; at++) {
    await isRound(at);
    fireEvent.click(await button(at < count ? 'Next round' : 'Finish'));
  }
  await screen.findByText('Well done, everybody!', undefined, PATIENT);
};
/** The end of a game has buttons of its own. They come after those of the toolbar. */
const atTheEnd = async (name: string) => (await screen.findAllByRole('button', { name }, PATIENT)).at(-1)!;
const teams = async () => {
  fireEvent.click(await button('Teams and turns'));
  const dialog = await screen.findByRole('dialog', { name: 'Teams and turns' }, PATIENT);
  fireEvent.click(within(dialog).getByRole('radio', { name: 'Teams' }));
  fireEvent.change(within(dialog).getByRole('textbox', { name: 'Name of team 2' }), { target: { value: 'Robots' } });
  fireEvent.click(await button('Start', dialog));
  await screen.findByText('Team 1 plays now', undefined, PATIENT);
};
/** The points above the game. */
const points = () => within(document.querySelector<HTMLElement>('.present-group')!).getAllByLabelText(/^\d+ points?$/).map((number) => Number(number.textContent));

it('leads teams through a game, and nobody has progress or stars from it', async () => {
  const { app } = await open('/present/activity/farm', { prepare: (app) => app.profiles.create({ name: 'Lina', age: 6, avatar: AVATAR }) });
  await teams();
  expect((await round()).count).toBeGreaterThan(1);

  // An answer that was shown brings no point, but it is the next team's turn.
  fireEvent.click(await button('Show the answer'));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Show the answer' }).hasAttribute('disabled')).toBe(true), PATIENT);
  fireEvent.click(await button('Next round'));
  await screen.findByText('Robots plays now', undefined, PATIENT);
  await isRound(2);
  expect(points()).toEqual([0, 0]);

  fireEvent.click(await button('One more point for Robots'));
  expect(points()).toEqual([0, 1]);
  await toTheEnd();
  expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(expect.arrayContaining(['Robots1 point', 'Team 10 points']));

  fireEvent.click(await atTheEnd('Restart'));
  await isRound(1);
  expect(points()).toEqual([0, 0]);
  expect(app.progress.getState().attempts).toEqual([]);
}, 120_000);

it('keeps the notes of the teacher off the board until they ask for them', async () => {
  const week = lesson('week', ['farm', 'barn']);
  week.steps[0].note = { en: 'Ask Karim first.' };
  await open('/present/lesson/week', { computer: (await createWorld([await farm(undefined, { sequences: [week] })])).computer() });
  await isRound(1);
  fireEvent.click(await button('Activities of this lesson. There is a note for you.'));
  const show = await button('Show my notes');
  expect(screen.queryByText('Ask Karim first.')).toBeNull();
  fireEvent.click(show);
  await screen.findByText('Ask Karim first.', undefined, PATIENT);
  fireEvent.click(await button('Hide my notes'));
  await waitFor(() => expect(screen.queryByText('Ask Karim first.')).toBeNull(), PATIENT);
}, 120_000);

it('listens to a remote control and to keys, but not while somebody writes', async () => {
  const { app } = await open('/present/activity/farm');
  await isRound(1);
  press('PageDown');
  await isRound(2);
  press('PageUp');
  await isRound(1);
  press('h');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Hint' }).getAttribute('aria-pressed')).toBe('true'), PATIENT);
  press('c');
  fireEvent.click(await button('Show the controls'));
  await isRound(1);

  fireEvent.click(await button('Teams and turns'));
  const dialog = await screen.findByRole('dialog', undefined, PATIENT);
  fireEvent.click(within(dialog).getByRole('radio', { name: 'Students' }));
  const names = within(dialog).getByRole('textbox', { name: /First names/ });
  fireEvent.keyDown(names, { key: 'a' });
  fireEvent.change(names, { target: { value: 'Maya, Karim ; Maya' } });
  fireEvent.click(await button('Start', dialog));
  expect(screen.getByRole('button', { name: 'Show the answer' }).hasAttribute('disabled')).toBe(false);
  expect(screen.getAllByRole('button', { name: /^(Maya|Karim)$/ })).toHaveLength(3);
  expect(app.progress.getState().attempts).toEqual([]);
}, 120_000);

it('goes through a lesson, one game after the other', async () => {
  await open('/present/lesson/week');
  await isRound(1);
  await teams();
  fireEvent.click(await button('One more point for Robots'));
  await toTheEnd();
  fireEvent.click(await button('Next activity'));
  await isRound(1);

  // Beginning again takes back the points of this game, but not those of the one before.
  fireEvent.click(await button('One more point for Team 1'));
  fireEvent.click(await button('One more point for Robots'));
  expect(points()).toEqual([1, 2]);
  fireEvent.click(await button('Restart'));
  await waitFor(() => expect(points()).toEqual([0, 1]), PATIENT);

  await toTheEnd();
  expect(screen.queryByRole('button', { name: 'Next activity' })).toBeNull();
  fireEvent.click(await atTheEnd('End the presentation'));
  await waitFor(() => expect(location.hash).not.toContain('/present/'), PATIENT);
}, 120_000);

it('begins again at another level, and the next activity has its own', async () => {
  await open('/present/lesson/week');
  const isLevel = async (name: string) => {
    fireEvent.click((await screen.findAllByRole('button', { name: 'Level' }, PATIENT))[0]);
    expect((await screen.findByRole('radio', { name }, PATIENT)).getAttribute('aria-checked') ?? String((screen.getByRole('radio', { name }) as HTMLInputElement).checked)).toBe('true');
  };
  await isRound(1);
  press('PageDown');
  await isRound(2);
  await isLevel('Easy');
  fireEvent.click(screen.getByRole('radio', { name: 'Hard' }));
  await isRound(1);
  await isLevel('Hard');
  await toTheEnd();
  fireEvent.click(await atTheEnd('Restart'));
  await isRound(1);
  await isLevel('Hard');
  await toTheEnd();
  fireEvent.click(await button('Next activity'));
  await isRound(1);
  await isLevel('Easy');
}, 120_000);

it('shows which button comes next when everything is right, but not after the end', async () => {
  giveRoom();
  const activities = [game('farm', ANIMALS, { rules: { ...game('farm').rules, rounds: 1 } })];
  await open('/present/activity/farm', { computer: (await createWorld([await farm(undefined, { activities })])).computer() });
  const calls = () => screen.getByRole('button', { name: 'Finish' }).hasAttribute('data-call');
  await isRound(1);
  expect(calls()).toBe(false);
  await findAllPairs();
  await waitFor(() => expect(calls()).toBe(true), PATIENT);
  fireEvent.click(await button('Finish'));
  await screen.findByText('Well done, everybody!', undefined, PATIENT);
  expect(calls()).toBe(false);
}, 120_000);

it('says so when there is nothing to show', async () => {
  await open('/present/lesson/nowhere');
  await heading('There is nothing to present here');
}, 60_000);
