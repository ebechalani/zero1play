// @vitest-environment happy-dom
import { cleanup, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { pack } from '@zero1/core/content/test-kit.ts';
import { button, createWorld, farm, game, heading, openApp, PATIENT, toast } from '../../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const SPACE = ['rocket', 'star', 'moon', 'robot'];
const space = () => pack('space', SPACE, { activities: [game('space-pairs', SPACE)] });

it('downloads a pack, plays without the internet, and hands it on with a USB stick', async () => {
  const world = await createWorld();
  const computer = world.computer();
  await world.server.publish([await farm(), await space()]);
  const { app } = await openApp('/packs', { computer, prepare: (app) => app.content.check() });
  fireEvent.click(await button(/space/i));
  fireEvent.click(await button(/^Download/));
  await button('Play');
  expect(app.library.resource('rocket')).toBeDefined();

  computer.online.set(false);
  const { app: offline } = await openApp('/packs/space', { computer });
  await button('Play');
  const { bytes } = await offline.workshop.exportPack('space');

  // A computer that has never been online.
  const remote = world.computer();
  remote.online.set(false);
  const other = await openApp('/packs', { computer: remote });
  other.choose([{ name: 'space.zero1pack', bytes }]);
  fireEvent.click(await button('Open a pack from a USB stick'));
  await toast(/The pack ".*" is ready/);
  await waitFor(() => expect(location.hash).toBe('#/packs/space'), PATIENT);
  expect(other.app.library.activity('space-pairs')).toBeDefined();
}, 120_000);

it('says it when a pack is not there', async () => {
  await openApp('/packs/atlantis');
  await heading('This pack is not here');
  fireEvent.click(await button('Zero1 Packs'));
  await waitFor(() => expect(location.hash).toBe('#/packs'), PATIENT);
}, 60_000);
