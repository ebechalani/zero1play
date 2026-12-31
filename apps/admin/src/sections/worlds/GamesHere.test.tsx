// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { zWorld, type SaveInput } from '@zero1/core';
import { LibraryProvider } from '@zero1/engine-sdk';
import { game, openWorkspace, show, words } from '../../test-kit.tsx';
import { gamesIn } from './games.ts';
import { GamesHere } from './GamesHere.tsx';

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

it('brings games to the end of the path as it is now, also when somebody else has just changed it', async () => {
  const workspace = await openWorkspace([world('sea', 1), world('wood', 2), game('oak', [], { worldId: 'wood', order: 0 }), game('whale', [], { worldId: 'sea', mastery: true })]);
  const { data } = workspace.item('world', 'wood')!;
  show(
    <LibraryProvider library={workspace.library}>
      <GamesHere world={data} games={gamesIn(workspace.all('activity'), 'wood')} isSaved />
    </LibraryProvider>,
    workspace,
  );
  // The other one adds a challenge and one more game to this path.
  await workspace.backend.save(game('owl', [], { worldId: 'wood', order: 9, mastery: true }));
  await workspace.backend.save(game('elm', [], { worldId: 'wood', order: 1 }));

  fireEvent.click(await screen.findByRole('button', { name: 'Bring games here' }));
  const picker = await screen.findByRole('dialog');
  fireEvent.click(await within(picker).findByText('whale'));
  fireEvent.click(within(picker).getByRole('button', { name: /^Add/ }));
  await screen.findByText('1 game is now in “wood”');
  await waitFor(() => expect(gamesIn(workspace.all('activity'), 'wood').map(({ id, data: { mastery } }) => [id, mastery])).toEqual([['oak', false], ['elm', false], ['whale', false], ['owl', true]]));
});
