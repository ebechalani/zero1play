// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminError, type SaveInput } from '@zero1/core';
import { useItems } from '../../app/context.tsx';
import type { Workspace } from '../../app/workspace.ts';
import { openWorkspace, show, words } from '../../test-kit.tsx';
import { PasteDialog } from './PasteDialog.tsx';
import { treeOf, type Entry } from './tree.ts';
import { ShownProvider, view } from './view.ts';

const TABLE = 'KG1\tAutumn\nKG1\tSpring\nKG2\tAutumn';
const node = (id: string, parentId: string | null, level: string, order = 0) =>
  ({ kind: 'curriculum', id, data: { id, parentId, level, title: words(id), order, sample: false }, status: 'published', inCore: true, baseVersion: null }) as SaveInput;

let workspace: Workspace;
const onClose = vi.fn();
/** What stands on the server, as a list with its depth. */
const saved = async () => {
  const list = (entries: readonly Entry[], depth = 0): string[] => entries.flatMap(({ data, children }) => [`${' '.repeat(depth)}${data.title.en}`, ...list(children, depth + 1)]);
  return list(treeOf(await workspace.backend.list('curriculum')).roots);
};
const ALL = ['school', ' KG1', '  Autumn', '  Spring', ' KG2', '  Autumn'];

function Page() {
  const items = useItems('curriculum');
  const tree = treeOf(items);
  return (
    <ShownProvider value={{ items, tree, games: new Map(), found: null }}>
      <PasteDialog entry={tree.byId.get('school')!} text={TABLE} onClose={onClose} />
    </ShownProvider>
  );
}
const paste = () => {
  cleanup();
  show(<Page />, workspace);
  fireEvent.click(screen.getByRole('button', { name: /^Add \d|^Complete/ }));
};

beforeEach(async () => {
  onClose.mockClear();
  view.setState({ turned: new Set() });
  workspace = await openWorkspace([node('school', null, 'curriculum')]);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('a pasted table', () => {
  it('is added, and everything new is in view', async () => {
    paste();
    await screen.findByText('5 entries are added');
    expect(await saved()).toEqual(ALL);
    expect(onClose).toHaveBeenCalledOnce();
    const grades = workspace.all('curriculum').filter(({ data }) => data.level === 'grade').map(({ id }) => id);
    expect([...view.getState().turned].sort()).toEqual(grades.sort());
  });

  it('is not added twice when only the answer of the server got lost', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { saveMany } = workspace.backend;
    vi.spyOn(workspace.backend, 'saveMany').mockImplementationOnce(async (inputs) => {
      await saveMany(inputs);
      throw new AdminError('offline', 'No answer');
    });
    paste();
    await waitFor(async () => expect(await saved()).toEqual(ALL));
    expect(onClose).not.toHaveBeenCalled();
    // Whoever closes the dialog and pastes the same table again gets no second one.
    paste();
    await screen.findByText('All of this is there already.');
    expect(await saved()).toEqual(ALL);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('is added to what somebody else has pasted meanwhile', async () => {
    await workspace.backend.saveMany([node('KG1', 'school', 'grade'), node('Autumn', 'KG1', 'term', 1)]);
    paste();
    await screen.findByText('3 entries are added');
    expect(await saved()).toEqual(ALL);
  });
});
