// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { AdminItem } from '@zero1/core';
import type { Workspace } from '../app/workspace.ts';
import { game, openWorkspace, picture, show } from '../test-kit.tsx';
import { useRemove } from './useRemove.tsx';

afterEach(cleanup);

const onDone = vi.fn();
function Page({ item }: { item: AdminItem }) {
  const remove = useRemove();
  return (
    <button type="button" onClick={() => void remove(item).then(onDone)}>
      Remove it
    </button>
  );
}
/** The open question about the ball. */
const question = async () => within((await screen.findByText('Delete “ball”?')).closest('dialog')!);
const yes = async () => fireEvent.click((await question()).getByRole('button', { name: 'Delete' }));
const isThere = async (workspace: Workspace) => (await workspace.backend.list('resource')).some(({ id }) => id === 'ball');

it('asks once more when somebody else has begun to use it in the meantime', async () => {
  const workspace = await openWorkspace([picture('ball'), picture('kite'), game('toys', ['ball', 'kite'])]);
  show(<Page item={workspace.item('resource', 'ball') as AdminItem} />, workspace);
  fireEvent.click(screen.getByRole('button', { name: 'Remove it' }));
  expect((await question()).getByText('toys')).toBeTruthy();
  await workspace.backend.save(game('park', ['ball', 'kite']));
  await yes();
  await waitFor(async () => expect((await question()).getByText('park')).toBeTruthy());
  expect(await isThere(workspace)).toBe(true);
  await yes();
  await waitFor(() => expect(onDone).toHaveBeenCalledWith(true));
  expect(await isThere(workspace)).toBe(false);
});
