// @vitest-environment happy-dom
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { RoomItem } from '@zero1/core';
import { AppProvider, useActiveProfile } from '@zero1/runtime';
import { AVATAR, createWorld } from '@zero1/runtime/test-kit.ts';
import { UiProvider } from '@zero1/ui';
import { useRoom, type RoomControls } from './useRoom.ts';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const thing = (rewardId: string): RoomItem => ({ id: `item-${rewardId}`, rewardId, x: 0.5, y: 0.5, scale: 1, flip: false });
const comeBack = () => document.dispatchEvent(new Event('visibilitychange'));

/** The room of a child, as one window of the app shows it. The other window has only what is stored. */
async function open() {
  const computer = (await createWorld()).computer();
  const other = (await createWorld()).computer();
  other.storage = computer.storage;
  computer.isShared = other.isShared = true;
  const app = await computer.start();
  const { id } = await app.profiles.create({ name: 'Maya', avatar: AVATAR });
  await app.profiles.select(id);
  const page = {} as { room: RoomControls };
  function Page() {
    page.room = useRoom(useActiveProfile()!, []);
    return null;
  }
  render(
    <AppProvider app={app}>
      <UiProvider>
        <Page />
      </UiProvider>
    </AppProvider>,
  );
  const stored = async () => (await computer.storage.docs('profiles').get(id))!.room;
  return { app, computer, id, page, elsewhere: await other.start(), stored };
}
const things = (room: { items: readonly RoomItem[] }) => room.items.map(({ rewardId }) => rewardId);

it('shows what was placed in another window, and adds to that', async () => {
  const { app, id, page, elsewhere, stored } = await open();
  act(() => page.room.paper('stars'));
  await waitFor(async () => expect((await stored()).wallpaper).toBe('stars'));
  expect(page.room.canUndo).toBe(true);
  for (const one of ['rug', 'sofa']) await elsewhere.profiles.placeItem(id, thing(one));
  act(comeBack);
  await waitFor(() => expect(page.room.count).toBe(2));
  // What was done here before belongs to a room that is not there any more.
  expect(page.room.canUndo).toBe(false);

  act(() => page.room.change([thing('bed')]));
  await waitFor(async () => expect(things(await stored())).toEqual(['rug', 'sofa', 'bed']));
  // A change of the child that has nothing to do with the room leaves everything as it is.
  await act(() => app.profiles.update(id, { name: 'Maya B.' }));
  expect(page.room.canUndo).toBe(true);
  act(() => page.room.undo());
  await waitFor(async () => expect(things(await stored())).toEqual(['rug', 'sofa']));
});

it('keeps on the screen what could not be saved yet', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { app, computer, id, page, elsewhere, stored } = await open();
  computer.gate = (call) => {
    if (call === 'atomic') throw new Error('No room');
  };
  act(() => page.room.change([thing('bed')]));
  await elsewhere.profiles.placeItem(id, thing('rug'));
  act(comeBack);
  await waitFor(() => expect(things(app.profiles.active()!.room)).toEqual(['rug']));
  expect(page.room.count).toBe(1);
  computer.gate = null;
  act(() => page.room.paper('stars'));
  await waitFor(async () => expect(await stored()).toMatchObject({ wallpaper: 'stars', items: [{ rewardId: 'bed' }] }));
});
