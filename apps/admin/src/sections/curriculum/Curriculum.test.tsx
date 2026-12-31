// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import type { SaveInput } from '@zero1/core';
import { LocaleProvider } from '@zero1/i18n';
import { UiProvider } from '@zero1/ui';
import { PortalProvider } from '../../app/context.tsx';
import { game, openWorkspace, words } from '../../test-kit.tsx';
import { Screen } from './Curriculum.tsx';

const node = (id: string, parentId: string | null, level: string, order = 0) => ({ kind: 'curriculum', id, data: { id, parentId, level, title: words(id), order, sample: false }, status: 'published', inCore: true, baseVersion: null }) as SaveInput;

async function open(...nodes: SaveInput[]) {
  const workspace = await openWorkspace(nodes);
  // The page asks before somebody leaves it, and that takes a real router.
  render(
    <LocaleProvider lang="en">
      <UiProvider>
        <PortalProvider workspace={workspace} user={{ id: 'a1', email: 'one@example.test', name: 'One' }} signOut={async () => {}}>
          <main id="page" className="portal-page">
            <RouterProvider router={createMemoryRouter([{ path: '*', element: <Screen /> }])} />
          </main>
        </PortalProvider>
      </UiProvider>
    </LocaleProvider>,
  );
  return workspace;
}
const forms = () => document.querySelectorAll<HTMLFormElement>('.entry-form');
const edit = (name: string) => fireEvent.click(screen.getByRole('button', { name: `Edit “${name}”` }));
const write = (name: string) => fireEvent.change(forms()[0].querySelector('input')!, { target: { value: name } });
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('goes on when somebody else has deleted the entry that is being edited', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const workspace = await open(node('school', null, 'curriculum'), node('first', 'school', 'grade'), node('second', 'school', 'grade', 1000));
  edit('first');
  await waitFor(() => expect(forms()).toHaveLength(1));
  await workspace.backend.remove('curriculum', 'first');
  write('first of all');
  fireEvent.submit(forms()[0]);
  await screen.findByText('This does not exist any more.');
  expect(screen.queryByText(/is saved/)).toBeNull();
  await waitFor(() => expect(forms()).toHaveLength(0));

  // The next one opens and can be saved.
  edit('second');
  await waitFor(() => expect(forms()).toHaveLength(1));
  write('second to none');
  await act(async () => fireEvent.submit(forms()[0]));
  await waitFor(() => expect(workspace.item('curriculum', 'second')?.data.title.en).toBe('second to none'));
});

it('tells what somebody else has written there in the meantime, and brings it back', async () => {
  const workspace = await open(node('school', null, 'curriculum'), node('first', 'school', 'grade'));
  edit('first');
  await waitFor(() => expect(forms()).toHaveLength(1));
  const { version, data } = workspace.item('curriculum', 'first')!;
  await workspace.backend.save({ kind: 'curriculum', id: 'first', data: { ...data, title: { en: 'their first', fr: 'le premier' } }, status: 'published', inCore: true, baseVersion: version });
  write('my first');
  await act(async () => fireEvent.submit(forms()[0]));
  await screen.findByText('Something else had just been written here');
  expect(workspace.item('curriculum', 'first')?.data.title).toEqual({ en: 'my first', fr: 'le premier' });
  expect(screen.getByText(/Undo brings this back: .their first/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  await waitFor(() => expect(workspace.item('curriculum', 'first')?.data.title).toEqual({ en: 'their first', fr: 'le premier' }));
});

it('deletes only what was seen, and takes the links out of every game that has one by then', async () => {
  const memory = game('memory', [], { objectiveIds: ['red', 'blue'] });
  const workspace = await open(node('school', null, 'curriculum'), node('colours', 'school', 'unit'), node('red', 'colours', 'objective'), node('blue', 'colours', 'objective', 1000), memory);
  fireEvent.click(screen.getByRole('button', { name: 'More for “colours”' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
  const question = (await screen.findByText('Delete “colours”?')).closest('dialog')!;
  // While the question is open, somebody else moves one entry away, adds another one and links a game.
  const { version, data } = workspace.item('curriculum', 'red')!;
  await workspace.backend.saveMany([
    { kind: 'curriculum', id: 'red', data: { ...data, parentId: 'school' }, status: 'published', inCore: true, baseVersion: version },
    node('green', 'colours', 'objective', 2000),
    game('sorting', [], { objectiveIds: ['blue', 'green'] }),
  ]);
  fireEvent.click(within(question).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(workspace.item('curriculum', 'colours')).toBeUndefined());
  expect((await workspace.backend.list('curriculum')).map(({ id }) => id)).toEqual(['school', 'red', 'green']);
  expect((await workspace.backend.list('activity')).map(({ data: { objectiveIds } }) => objectiveIds)).toEqual([['red'], ['green']]);
  // What has lost its place is shown a moment later, because it often gets one right away.
  await screen.findByText('Without a place', {}, { timeout: 4000 });
});
