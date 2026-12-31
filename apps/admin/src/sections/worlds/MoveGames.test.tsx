// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { zReward, zWorld, type ItemKind, type SaveInput } from '@zero1/core';
import { game, openWorkspace, show, words } from '../../test-kit.tsx';
import { gamesIn } from './games.ts';
import { MoveGames } from './MoveGames.tsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const ready = (kind: ItemKind, data: { id: string }) => ({ kind, id: data.id, data, status: 'published', inCore: true, baseVersion: null }) as SaveInput;
const world = (id: string, order: number) => ready('world', zWorld.parse({ id, name: words(id), tagline: {}, palette: { primary: '#22c55e', secondary: '#facc15', accent: '#2563eb' }, backgroundId: null, order }));
const reward = (id: string, worldId: string) => ready('reward', zReward.parse({ id, name: words(id), description: {}, type: 'badge', rule: { kind: 'activities', count: 1, worldId } }));

/** The sea has a game, and a shell is won there. */
async function ask(onDelete?: () => void) {
  const workspace = await openWorkspace([world('sea', 1), world('wood', 2), game('boats', [], { worldId: 'sea' }), reward('shell', 'sea'), reward('acorn', 'wood')]);
  const sea = workspace.item('world', 'sea')!;
  show(<MoveGames open world={sea.data} games={gamesIn(workspace.all('activity'), 'sea')} onClose={() => {}} onDelete={onDelete} />, workspace);
  await screen.findByText('Where should the games go?');
  return workspace;
}

it('gives the games of a deleted world a new home, and names the rewards that are won there', async () => {
  const onDelete = vi.fn();
  const workspace = await ask(onDelete);
  expect(screen.getByText('shell')).toBeTruthy();
  expect(screen.queryByText('acorn')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Move the games and delete' }));
  await waitFor(() => expect(workspace.item('world', 'sea')).toBeUndefined());
  expect(onDelete).toHaveBeenCalledOnce();
  expect(workspace.item('activity', 'boats')?.data.worldId).toBe('wood');
});

it('says nothing about rewards when the world stays', async () => {
  await ask();
  expect(screen.queryByText('shell')).toBeNull();
});

it('takes a game along that somebody else has put there a moment ago, but only when the world goes', async () => {
  const workspace = await ask(() => {});
  await workspace.backend.save(game('shells', [], { worldId: 'sea' }));
  fireEvent.click(screen.getByRole('button', { name: 'Move the games and delete' }));
  await waitFor(() => expect(workspace.item('world', 'sea')).toBeUndefined());
  expect(gamesIn(workspace.all('activity'), 'wood').map(({ id }) => id)).toEqual(['boats', 'shells']);
  cleanup();

  const stays = await ask();
  await stays.backend.save(game('shells', [], { worldId: 'sea' }));
  fireEvent.click(screen.getByRole('button', { name: /^Move/ }));
  await waitFor(() => expect(stays.item('activity', 'boats')?.data.worldId).toBe('wood'));
  expect(stays.item('activity', 'shells')?.data.worldId).toBe('sea');
});

it('leaves everything where it is when somebody else has just deleted the other world', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const workspace = await ask(() => {});
  await workspace.backend.remove('world', 'wood');
  fireEvent.click(screen.getByRole('button', { name: 'Move the games and delete' }));
  await screen.findByText('This does not exist any more.');
  expect(await workspace.backend.list('world')).toMatchObject([{ id: 'sea' }]);
  expect(await workspace.backend.list('activity')).toMatchObject([{ id: 'boats', data: { worldId: 'sea' } }]);
});
