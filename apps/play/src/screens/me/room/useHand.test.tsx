// @vitest-environment happy-dom
import { act, fireEvent, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { zCatalog } from '@zero1/core';
import { AVATAR, createWorld, farm, openApp, PATIENT } from '../../../test-kit.tsx';

const THINGS = ['rug', 'sofa', 'bed'];
const present = (id: string, order: number) => ({ id, type: 'furniture', order, name: { en: id }, description: { en: id }, rule: { kind: 'welcome' } });
const inDrawer = (id: string) => document.querySelector(`[data-reward="${id}"]`)!;
const pointer = (target: Element | Window, type: string, clientX: number, clientY: number) =>
  fireEvent(target, new PointerEvent(type, { clientX, clientY, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, bubbles: true }));

/** The drawer of a child's room is open. The rug and the sofa have just been placed in another window. */
async function open() {
  // Nothing has a size in this browser.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.closest('.drawer') ? new DOMRect(0, 900, 1600, 200) : new DOMRect(0, 0, 1600, 900);
  });
  const world = await createWorld([await farm(undefined, { catalog: zCatalog.parse({ rewards: THINGS.map(present) }) })]);
  const [computer, other] = [world.computer(), world.computer()];
  other.storage = computer.storage;
  let id = '';
  await openApp('/me', {
    computer,
    prepare: async ({ profiles }) => {
      ({ id } = await profiles.create({ name: 'Maya', avatar: AVATAR }));
      await profiles.update(id, { rewards: THINGS.map((one) => ({ id: one, earnedAt: '2026-05-20T10:00:00.000Z', seen: true, opened: true as const })) });
      await profiles.select(id);
    },
  });
  await waitFor(() => fireEvent.click(document.querySelector('.chest-open')!), PATIENT);
  await waitFor(() => expect(inDrawer('bed')).not.toBeNull(), PATIENT);
  const { profiles } = await other.start();
  const place = async () => {
    for (const [rewardId, x] of [['rug', 0.3], ['sofa', 0.7]] as const) await profiles.placeItem(id, { rewardId, x, y: 0.9, scale: 1, flip: false });
  };
  const stored = async () => (await computer.storage.docs('profiles').get(id))!.room.items.map((item) => item.rewardId).sort();
  return { place, stored };
}
/** The press that comes back to this window is also the one that takes hold of something. */
const comeBack = () => act(() => void window.dispatchEvent(new Event('focus')));
const seesBoth = () => waitFor(() => expect(document.querySelectorAll('[data-thing]')).toHaveLength(2), PATIENT);

it('puts what is carried to what another window has placed meanwhile', async () => {
  const { place, stored } = await open();
  await place();
  comeBack();
  pointer(inDrawer('bed'), 'pointerdown', 100, 950);
  await seesBoth();
  pointer(window, 'pointermove', 500, 600);
  pointer(window, 'pointerup', 800, 700);
  await waitFor(async () => expect(await stored()).toEqual(['bed', 'rug', 'sofa']), PATIENT);
}, 60_000);

it('does the same with a tap on the place for it', async () => {
  const { place, stored } = await open();
  pointer(inDrawer('bed'), 'pointerdown', 100, 950);
  pointer(window, 'pointerup', 100, 950);
  await place();
  comeBack();
  pointer(document.querySelector('.room-scene')!, 'pointerdown', 800, 700);
  await seesBoth();
  pointer(window, 'pointerup', 800, 700);
  await waitFor(async () => expect(await stored()).toEqual(['bed', 'rug', 'sofa']), PATIENT);
}, 60_000);
