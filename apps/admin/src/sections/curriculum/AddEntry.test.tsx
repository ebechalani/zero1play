// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AdminError, type SaveInput } from '@zero1/core';
import { useItems } from '../../app/context.tsx';
import type { Workspace } from '../../app/workspace.ts';
import { openWorkspace, show, words } from '../../test-kit.tsx';
import { AddEntry } from './AddEntry.tsx';
import { treeOf } from './tree.ts';
import { ShownProvider, useView, view } from './view.ts';

let workspace: Workspace;
const tree = () => treeOf(workspace.all('curriculum'));
const below = (id: string) => tree().byId.get(id)!.children.map(({ data }) => [data.title.en, data.level, data.sample]);
const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const write = (label: string, name: string) => {
  fireEvent.change(field(label), { target: { value: name } });
  fireEvent.submit(field(label));
};
/** What is saved arrives, and the answer does not. */
const loseAnswerOnce = () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { saveMany } = workspace.backend;
  vi.spyOn(workspace.backend, 'saveMany').mockImplementationOnce(async (inputs) => {
    await saveMany(inputs);
    throw new AdminError('offline', 'No answer');
  });
};
const unplug = () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  return vi.spyOn(workspace.backend, 'saveMany').mockRejectedValue(new AdminError('offline', 'No connection'));
};

/** The form where the page shows it: below an entry, or on its own for a new curriculum. */
function Page() {
  const items = useItems('curriculum');
  const parent = useView(({ form }) => form?.id);
  const tree = treeOf(items);
  return (
    <ShownProvider value={{ items, tree, games: new Map(), found: null }}>
      <AddEntry key={parent} parent={tree.byId.get(parent ?? '') ?? null} />
    </ShownProvider>
  );
}

beforeEach(async () => {
  const node = (id: string, parentId: string | null, level: string) => ({ kind: 'curriculum', id, data: { id, parentId, level, title: words(id), order: 0, sample: true }, status: 'published', inCore: true, baseVersion: null }) as SaveInput;
  workspace = await openWorkspace([node('root', null, 'curriculum'), node('grade', 'root', 'grade')]);
  view.setState({ form: { kind: 'add', id: 'grade' } });
  show(<Page />, workspace);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('takes the names as quickly as they are written, in their order', async () => {
  for (const name of ['Autumn', 'Winter', 'Spring']) write('New term', name);
  await waitFor(() => expect(below('grade')).toHaveLength(3));
  expect(below('grade')).toEqual([
    ['Autumn', 'term', false],
    ['Winter', 'term', false],
    ['Spring', 'term', false],
  ]);
  expect(field('New term').value).toBe('');
});

it('keeps the names that could not be saved, and saves them with the next one', async () => {
  const connection = unplug();
  write('New term', 'Autumn');
  fireEvent.change(field('Kind'), { target: { value: 'unit' } });
  write('New unit', 'Animals');
  await screen.findByText('Autumn · Animals');
  expect(below('grade')).toEqual([]);

  connection.mockRestore();
  write('New unit', 'Numbers');
  await waitFor(() => expect(below('grade')).toHaveLength(3));
  expect(below('grade').map(([name, level]) => [name, level])).toEqual([
    ['Autumn', 'term'],
    ['Animals', 'unit'],
    ['Numbers', 'unit'],
  ]);
  expect(screen.queryByText('Autumn · Animals')).toBeNull();
});

it.each([
  ['the button', () => fireEvent.click(screen.getByText('Done'))],
  ['the keyboard', () => fireEvent.keyDown(field('New term'), { key: 'Escape' })],
])('is closed with %s only when everything is saved', async (_, close) => {
  const connection = unplug();
  write('New term', 'Autumn');
  close();
  await screen.findByText('Autumn');
  expect(view.getState().form).toEqual({ kind: 'add', id: 'grade' });

  connection.mockRestore();
  write('New term', 'Winter');
  close();
  await waitFor(() => expect(view.getState().form).toBeNull());
  expect(below('grade').map(([name]) => name)).toEqual(['Autumn', 'Winter']);
});

it('asks for the first grade of a new curriculum as soon as it is there', async () => {
  act(() => view.setState({ form: { kind: 'add', id: null } }));
  const connection = unplug();
  write('New curriculum', 'My school');
  await waitFor(() => expect(field('New curriculum').readOnly).toBe(false));
  expect(field('New curriculum').value).toBe('My school');

  connection.mockRestore();
  fireEvent.submit(field('New curriculum'));
  fireEvent.submit(field('New curriculum'));
  await screen.findByLabelText('New grade');
  const schools = tree().roots.filter(({ data }) => data.title.en === 'My school');
  expect(schools).toHaveLength(1);
  write('New grade', 'KG1');
  await waitFor(() => expect(below(schools[0].id)).toEqual([['KG1', 'grade', false]]));
});

it('makes nothing twice when only the answer of the server got lost', async () => {
  loseAnswerOnce();
  write('New term', 'Autumn');
  await screen.findByText('Autumn');
  write('New term', 'Winter');
  await waitFor(() => expect(below('grade').map(([name]) => name)).toEqual(['Autumn', 'Winter']));
  expect(screen.queryByText('Autumn')).toBeNull();

  act(() => view.setState({ form: { kind: 'add', id: null } }));
  loseAnswerOnce();
  write('New curriculum', 'My scool');
  await waitFor(() => expect(field('New curriculum').readOnly).toBe(false));
  // Before they try it again, somebody corrects the name.
  write('New curriculum', 'My school');
  await screen.findByLabelText('New grade');
  expect(tree().roots.map(({ data }) => data.title.en)).toEqual(['root', 'My school']);
});

it('does not swallow the names when somebody else has deleted the entry above them', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await workspace.backend.remove('curriculum', 'grade');
  write('New term', 'Autumn');
  await screen.findByText('Not saved yet');
  expect(screen.getByText('Autumn')).toBeTruthy();
  expect(workspace.all('curriculum').map(({ id }) => id)).toEqual(['root']);
});
