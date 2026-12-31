// @vitest-environment happy-dom
// The album: empty at first, then a wall of paintings, and one of them large with everything that can be done with it.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { KeptPicture } from '@zero1/core';
import type { Zero1App } from '@zero1/runtime';
import { ANIMALS, AVATAR, button, createWorld, farm, game, heading, openApp, PATIENT, toast } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
  // The pretend browser neither reads nor writes pictures.
  vi.spyOn(HTMLImageElement.prototype, 'decode').mockResolvedValue();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect() {}, drawImage() {} } as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) => done(new Blob(['a file'], { type })));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const PAINT = { engine: { id: 'paint', version: '1.0.0' }, config: {} };
const activities = [game('dreams', ANIMALS, { title: { en: 'Dreams' }, ...PAINT }), game('clouds', ANIMALS, { title: { en: 'Clouds' }, ...PAINT })];
const computer = async () => (await createWorld([await farm(undefined, { activities })])).computer();
const drawing = (color: string): KeptPicture => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3" width="4" height="3"><path d="M0 0H4V3H0Z" fill="${color}"/></svg>`;
  return { bytes: new TextEncoder().encode(svg), mime: 'image/svg+xml', width: 4, height: 3 };
};
/** Maya paints these, one after the other. The day is another one each time. */
const paints =
  (...games: string[]) =>
  async (app: Zero1App) => {
    await app.profiles.select((await app.profiles.create({ name: 'Maya', avatar: AVATAR })).id);
    for (const [index, id] of games.entries()) {
      vi.spyOn(Date.prototype, 'toISOString').mockReturnValue(`2026-05-0${index + 1}T10:00:00.000Z`);
      await app.pictures.keep(drawing(`#00000${index}`), id);
    }
    vi.mocked(Date.prototype.toISOString).mockRestore?.();
  };

it('has room for pictures at first, and leads to a game that makes one', async () => {
  const { heard } = await openApp('/me/pictures', { computer: await computer(), prepare: paints() });
  await heading('My album');
  await screen.findByText('Here is room for your pictures.', undefined, PATIENT);
  expect(heard.map(({ text }) => text)).toContain('Here is room for your pictures.');
  fireEvent.click(await button('Let’s paint!'));
  await waitFor(() => expect(location.hash).toMatch(/^#\/play\/(dreams|clouds)\?from=/), PATIENT);
}, 90_000);

it('hangs the newest picture first, and beside the cups there is a way to them', async () => {
  await openApp('/me', { computer: await computer(), prepare: paints('dreams', 'clouds', 'gone-by-now') });
  fireEvent.click(await button('My album'));
  await button('My picture, picture 1 of 3');
  const names = screen.getAllByRole('button', { name: /picture \d of 3/ }).map((one) => one.getAttribute('aria-label'));
  expect(names).toEqual(['My picture, picture 1 of 3', 'Clouds, picture 2 of 3', 'Dreams, picture 3 of 3']);
}, 90_000);

it('shows one picture large, and goes to the others with buttons, keys and a finger', async () => {
  await openApp('/me/pictures', { computer: await computer(), prepare: paints('dreams', 'clouds') });
  fireEvent.click(await button('Clouds, picture 1 of 2'));
  await heading('Clouds');
  await screen.findByText('Painted on 2 May 2026', undefined, PATIENT);
  expect(screen.getByLabelText<HTMLButtonElement>('The picture before').disabled).toBe(true);
  const told = document.querySelector('[aria-live="polite"].sr-only.no-paper')!;
  fireEvent.click(await button('The next picture'));
  await heading('Dreams');
  // The very same element, or a screen reader would not say what is new in it.
  expect(told.isConnected && told.textContent).toBe('Dreams, picture 2 of 2');
  fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
  await heading('Clouds');
  // "Back" of the browser is no arrow.
  fireEvent.keyDown(document.body, { key: 'ArrowRight', altKey: true });
  await heading('Clouds');
  const paper = screen.getByRole('figure');
  paper.setPointerCapture = () => {};
  fireEvent.pointerDown(paper, { pointerId: 1, isPrimary: true, button: 0, clientX: 300, clientY: 200 });
  fireEvent.pointerUp(paper, { pointerId: 1, isPrimary: true, clientX: 180, clientY: 210 });
  await heading('Dreams');
  // The way back leads to the wall first, and there to the picture that was looked at.
  fireEvent.click(await button('Back'));
  await heading('My album');
  await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('Dreams, picture 2 of 2'), PATIENT);
}, 90_000);

it('saves a picture as a file, and prints it', async () => {
  const { saved } = await openApp('/me/pictures', { computer: await computer(), prepare: paints('dreams') });
  fireEvent.click(await button('Dreams, picture 1 of 1'));
  fireEvent.click(await button('Save it'));
  await waitFor(() => expect(saved).toHaveLength(1), PATIENT);
  expect(saved[0]).toMatchObject({ name: 'Dreams 2026-05-01.png', mime: 'image/png' });
  const print = vi.fn();
  vi.stubGlobal('print', print);
  fireEvent.click(await button('Print it'));
  await waitFor(() => expect(print).toHaveBeenCalledOnce(), PATIENT);
}, 90_000);

it('asks once before a picture is thrown away', async () => {
  const { app } = await openApp('/me/pictures', { computer: await computer(), prepare: paints('dreams', 'clouds') });
  const ask = async () => {
    fireEvent.click(await button('Throw away'));
    return screen.findByRole('dialog', { name: 'Throw this picture away?' }, PATIENT);
  };
  fireEvent.click(await button('Clouds, picture 1 of 2'));
  const question = await ask();
  // Everybody knows which one is meant.
  within(question).getByRole('img', { name: 'Clouds' });
  fireEvent.click(await button('Keep it', question));
  expect(app.pictures.getState().pictures).toHaveLength(2);
  let walls = 0;
  const watch = new MutationObserver(() => (walls += document.querySelectorAll('.pictures-wall').length));
  watch.observe(document.body, { childList: true, subtree: true });
  fireEvent.click(await button('Throw away', await ask()));
  // The next one comes in its place, and the wall is not seen in between.
  await heading('Dreams');
  expect(walls).toBe(0);
  expect(app.pictures.getState().pictures).toMatchObject([{ activityId: 'dreams' }]);
  watch.disconnect();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), PATIENT);
  fireEvent.click(await button('Throw away', await ask()));
  await screen.findByText('Here is room for your pictures.', undefined, PATIENT);
  // The button that was pressed is gone, so the keys go on from the only one that is left.
  const paint = await button('Let’s paint!');
  await waitFor(() => expect(document.activeElement).toBe(paint), PATIENT);
}, 90_000);

it('goes on with the next picture when another window throws the open one away', async () => {
  const { app } = await openApp('/me/pictures', { computer: await computer(), prepare: paints('dreams', 'clouds') });
  fireEvent.click(await button('Dreams, picture 2 of 2'));
  await heading('Dreams');
  await app.pictures.remove(app.pictures.getState().pictures[1].id);
  await heading('Clouds');
  await waitFor(() => expect(location.hash).toContain(app.pictures.getState().pictures[0].id), PATIENT);
  await app.pictures.remove(app.pictures.getState().pictures[0].id);
  await heading('My album');
  await waitFor(() => expect(location.hash).toBe('#/me/pictures'), PATIENT);
}, 90_000);

it('says so when a picture could not be thrown away', async () => {
  const { app } = await openApp('/me/pictures', { computer: await computer(), prepare: paints('dreams') });
  fireEvent.click(await button('Dreams, picture 1 of 1'));
  vi.spyOn(app.pictures, 'remove').mockRejectedValue(new Error('no'));
  fireEvent.click(await button('Throw away'));
  fireEvent.click(await button('Throw away', await screen.findByRole('dialog', undefined, PATIENT)));
  await toast('The picture is still here.');
  await heading('Dreams');
}, 90_000);

it('hangs a picture up in the room, and takes it down again', async () => {
  const { app, go } = await openApp('/me/pictures', { computer: await computer(), prepare: paints('dreams') });
  const [{ id }] = app.pictures.getState().pictures;
  const hung = () => app.profiles.active()!.room.items.filter(({ rewardId }) => rewardId === id);
  fireEvent.click(await button('Dreams, picture 1 of 1'));
  fireEvent.click(await button('Hang it up'));
  await waitFor(() => expect(hung()).toHaveLength(1), PATIENT);
  go('/me');
  const wall = await waitFor(() => {
    const thing = document.querySelector<HTMLElement>('.room-thing[data-hangs]');
    expect(thing?.getAttribute('aria-label')).toBe('Dreams');
    return thing!;
  }, PATIENT);
  expect(within(wall).queryByRole('img')).toBeNull();
  go(`/me/pictures?look=${id}`);
  fireEvent.click(await button('Take it down'));
  await waitFor(() => expect(hung()).toHaveLength(0), PATIENT);
  expect(app.pictures.getState().pictures).toHaveLength(1);
}, 90_000);
