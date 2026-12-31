// @vitest-environment happy-dom
import { act, cleanup, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import type { SaveInput } from '@zero1/core';
import { useItems } from '../../app/context.tsx';
import type { Workspace } from '../../app/workspace.ts';
import { openWorkspace, show, words } from '../../test-kit.tsx';
import { MoveDialog } from './MoveDialog.tsx';
import { treeOf } from './tree.ts';
import { ShownProvider } from './view.ts';

const node = (id: string, parentId: string | null, level: string) => ({ kind: 'curriculum', id, data: { id, parentId, level, title: words(id), order: 0, sample: false }, status: 'published', inCore: true, baseVersion: null }) as SaveInput;
const treeIn = (workspace: Workspace) => treeOf(workspace.all('curriculum'));

function Page({ id }: { id: string }) {
  const items = useItems('curriculum');
  const tree = treeOf(items);
  return (
    <ShownProvider value={{ items, tree, games: new Map(), found: null }}>
      <MoveDialog entry={tree.byId.get(id)!} onClose={() => {}} />
    </ShownProvider>
  );
}
const places = () => screen.queryAllByRole<HTMLInputElement>('radio').map(({ checked, labels }) => `${labels![0].querySelector('bdi')!.textContent}${checked ? ' *' : ''}`);
const move = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Move' });
afterEach(cleanup);

it('brings something without a place to the only one there is', async () => {
  const workspace = await openWorkspace([node('school', null, 'curriculum'), node('grade', 'gone', 'grade')]);
  expect(treeIn(workspace).lost.map(({ id }) => id)).toEqual(['grade']);
  show(<Page id="grade" />, workspace);
  expect(places()).toEqual(['school *']);
  await act(async () => move().click());
  expect(treeIn(workspace).byId.get('grade')?.parent?.id).toBe('school');
  expect(treeIn(workspace).lost).toEqual([]);
});

it('lets people choose when there are several, and says when there is none', async () => {
  show(<Page id="unit" />, await openWorkspace([node('school', null, 'curriculum'), node('grade', 'school', 'grade'), node('unit', 'gone', 'unit')]));
  expect(places()).toEqual(['school', 'grade']);
  expect(move().disabled).toBe(true);
  await act(async () => screen.getAllByRole('radio')[1].click());
  expect(move().disabled).toBe(false);
  cleanup();

  show(<Page id="unit" />, await openWorkspace([node('unit', 'gone', 'unit')]));
  expect(places()).toEqual([]);
  expect(screen.getByText(/Add a curriculum first/)).toBeTruthy();
  expect(move().disabled).toBe(true);
});
