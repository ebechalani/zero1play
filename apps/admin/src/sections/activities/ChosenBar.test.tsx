// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { zWorld, type SaveInput } from '@zero1/core';
import { LibraryProvider } from '@zero1/engine-sdk';
import { game, openWorkspace, show, words } from '../../test-kit.tsx';
import { gamesIn } from '../worlds/games.ts';
import { ChosenBar } from './ChosenBar.tsx';

afterEach(cleanup);

const world = (id: string, order: number) =>
  ({
    kind: 'world',
    id,
    data: zWorld.parse({ id, name: words(id), tagline: {}, palette: { primary: '#22c55e', secondary: '#facc15', accent: '#2563eb' }, backgroundId: null, order }),
    status: 'published',
    inCore: true,
    baseVersion: null,
  }) as SaveInput;

/** Two games of the sea are chosen. */
async function open(newOnes: string[] = []) {
  const workspace = await openWorkspace([
    world('sea', 1),
    world('wood', 2),
    game('fish', [], { worldId: 'sea', order: 0, isNew: newOnes.includes('fish') }),
    game('whale', [], { worldId: 'sea', order: 1, mastery: true, isNew: newOnes.includes('whale') }),
    game('oak', [], { worldId: 'wood', order: 0 }),
  ]);
  const selection = { chosen: new Set(['whale', 'fish']), toggle: vi.fn(), set: vi.fn() };
  show(
    <LibraryProvider library={workspace.library}>
      <ChosenBar found={gamesIn(workspace.all('activity'), 'sea')} selection={selection} />
    </LibraryProvider>,
    workspace,
  );
  const move = async (to: string) => {
    fireEvent.click(await screen.findByRole('button', { name: 'Move to a world' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: to }));
  };
  return { workspace, move };
}
const path = ({ all }: Awaited<ReturnType<typeof open>>['workspace'], worldId: string) => gamesIn(all('activity'), worldId).map(({ id, data }) => (data.mastery ? `${id}!` : id));

it('moves the chosen games behind what somebody else has just put there, and back again', async () => {
  const { workspace, move } = await open();
  await workspace.backend.save(game('owl', [], { worldId: 'wood', order: 9, mastery: true }));
  await workspace.backend.save(game('elm', [], { worldId: 'wood', order: 1 }));
  await move('wood');
  await screen.findByText('2 activities changed');
  expect(path(workspace, 'wood')).toEqual(['oak', 'elm', 'fish', 'whale', 'owl!']);
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  await waitFor(() => expect(path(workspace, 'sea')).toEqual(['fish', 'whale!']));
  expect(path(workspace, 'wood')).toEqual(['oak', 'elm', 'owl!']);
});

it.each([
  ['puts the sign "New" on all of the chosen games when one of them lacks it', ['fish'], ['fish', 'whale']],
  ['takes the sign "New" off when all of them have it', ['fish', 'whale'], []],
])('%s', async (_, before, after) => {
  const { workspace } = await open(before);
  fireEvent.click(await screen.findByRole('button', { name: 'Who sees it' }));
  const sign = await screen.findByRole('menuitemcheckbox', { name: /^Sign “New”/ });
  expect(sign.getAttribute('aria-checked')).toBe(String(before.length === 2));
  fireEvent.click(sign);
  await waitFor(() => expect(workspace.all('activity').flatMap(({ id, data }) => (data.isNew ? [id] : [])).toSorted()).toEqual(after));
});

it('puts nothing into a world that somebody else has just deleted', async () => {
  const { workspace, move } = await open();
  await workspace.backend.remove('world', 'wood');
  await move('wood');
  await waitFor(() => expect(workspace.item('world', 'wood')).toBeUndefined());
  expect(path(workspace, 'sea')).toEqual(['fish', 'whale!']);
});
