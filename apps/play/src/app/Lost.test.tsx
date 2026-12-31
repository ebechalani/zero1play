// @vitest-environment happy-dom
// A device has damaged something. A grown-up reads what it was, also when it was a painting.
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { STORE_NAMES } from '@zero1/core';
import { AVATAR, createWorld, openApp, PATIENT } from '../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('names everything that was lost', async () => {
  const computer = (await createWorld()).computer();
  const first = await computer.start();
  await first.profiles.select((await first.profiles.create({ name: 'Maya', avatar: AVATAR })).id);
  let isRepaired = false;
  computer.storage = {
    ...computer.storage,
    async repair() {
      isRepaired = true;
      return [...STORE_NAMES, 'pictures' as const].map((store) => ({ store, id: 'gone' }));
    },
  };
  computer.gate = (call) => {
    if (call === 'pictures.findBy' && !isRepaired) throw new Error('Failed to read large IndexedDB value');
  };
  await openApp('/', { computer });
  await screen.findByText('Something on this device was damaged', undefined, PATIENT);
  const lines = within(screen.getByRole('dialog')).getAllByRole('listitem').map(({ textContent }) => textContent);
  expect(lines).toHaveLength(STORE_NAMES.length);
  expect(lines).toContain('Pictures in the children’s albums: 2');
}, 90_000);
