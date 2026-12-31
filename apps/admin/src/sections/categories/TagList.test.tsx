// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AdminError, type SaveInput } from '@zero1/core';
import { openWorkspace, picture, show } from '../../test-kit.tsx';
import { TagList } from './TagList.tsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const tag = (id: string, name: object, baseVersion: number | null = null) => ({ kind: 'tag', id, data: { id, name }, status: 'published', inCore: true, baseVersion }) as SaveInput;

/** The list with the tags of a farm. A hen carries two of them. */
async function open() {
  const workspace = await openWorkspace([tag('farm', { en: 'farm' }), tag('yard', { en: 'yard' }), picture('hen', { tags: ['farm', 'yard', 'bird'] }), picture('pig')]);
  show(
    <main className="portal-page">
      <TagList isAdding={false} onAdded={() => {}} />
    </main>,
    workspace,
  );
  return workspace;
}
type Workspace = Awaited<ReturnType<typeof open>>;

/** Meanwhile somebody else calls the farm something else, also on the hen, and puts the tag on the pig. */
const rename = ({ backend }: Workspace) =>
  backend.saveMany([
    tag('farm', { en: 'on the farm', fr: 'ferme' }, 1),
    { ...picture('hen', { tags: ['on the farm', 'yard', 'bird'] }), baseVersion: 1 },
    { ...picture('pig', { tags: ['on the farm'] }), baseVersion: 1 },
  ]);
/** What is really saved, and not only what this page knows. */
const savedTags = async ({ backend }: Workspace) => (await backend.list('resource')).map(({ data }) => data.tags);

it('tells what somebody else has called a tag in the meantime, and brings it back', async () => {
  const workspace = await open();
  fireEvent.click(screen.getByRole('button', { name: /^farm/ }));
  const field = await screen.findByDisplayValue('farm');
  await rename(workspace);
  fireEvent.change(field, { target: { value: 'farmyard' } });
  await act(async () => fireEvent.submit(field.closest('form')!));
  await screen.findByText('Something else had just been written here');
  expect(workspace.item('tag', 'farm')?.data.name).toEqual({ en: 'farmyard', fr: 'ferme' });
  expect(await savedTags(workspace)).toEqual([['farmyard', 'yard', 'bird'], ['farmyard']]);
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  await waitFor(() => expect(workspace.item('tag', 'farm')?.data.name).toEqual({ en: 'on the farm', fr: 'ferme' }));
  expect(await savedTags(workspace)).toEqual([['on the farm', 'yard', 'bird'], ['on the farm']]);
});

it('leaves the names of somebody else alone, and the pictures that carry them', async () => {
  const workspace = await open();
  fireEvent.click(screen.getByRole('button', { name: /^farm/ }));
  const field = await screen.findByDisplayValue('farm');
  await rename(workspace);
  fireEvent.change(within(field.closest('form')!).getAllByRole('textbox')[2], { target: { value: 'مَزْرَعَة' } });
  await act(async () => fireEvent.submit(field.closest('form')!));
  await waitFor(() => expect(workspace.item('tag', 'farm')?.data.name).toEqual({ en: 'on the farm', fr: 'ferme', ar: 'مَزْرَعَة' }));
  expect(await savedTags(workspace)).toEqual([['on the farm', 'yard', 'bird'], ['on the farm']]);
});

it.each([
  ['whatever it is called', rename],
  ['also when nobody has changed the tag itself', ({ backend }: Workspace) => backend.save({ ...picture('pig', { tags: ['farm'] }), baseVersion: 1 })],
])('takes a tag off everything that carries it by then, %s', async (_, meanwhile) => {
  const workspace = await open();
  fireEvent.click(screen.getByRole('button', { name: /^farm/ }));
  await meanwhile(workspace);
  fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
  const question = (await screen.findByText('Delete “farm”?')).closest('dialog')!;
  fireEvent.click(within(question).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(workspace.item('tag', 'farm')).toBeUndefined());
  expect(await savedTags(workspace)).toEqual([['yard', 'bird'], []]);
});

it('joins two tags with the names that they have by then', async () => {
  const workspace = await open();
  for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box);
  await rename(workspace);
  fireEvent.click(screen.getByRole('button', { name: 'Join into one' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('radio', { name: /^farm/ }));
  await act(async () => fireEvent.submit(dialog.querySelector('form')!));
  await waitFor(() => expect(workspace.item('tag', 'yard')).toBeUndefined());
  expect(workspace.item('tag', 'farm')?.data.name).toEqual({ en: 'on the farm', fr: 'ferme' });
  expect(await savedTags(workspace)).toEqual([['on the farm', 'bird'], ['on the farm']]);
});

it('gives the pictures the corrected name of a new tag, even when the first answer of the server gets lost', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const workspace = await open();
  const { saveMany } = workspace.backend;
  vi.spyOn(workspace.backend, 'saveMany').mockImplementationOnce(async (inputs) => {
    await saveMany(inputs);
    throw new AdminError('offline', 'No answer');
  });
  const save = (from: string, to: string) =>
    act(async () => {
      const field = screen.getByDisplayValue(from);
      fireEvent.change(field, { target: { value: to } });
      fireEvent.submit(field.closest('form')!);
    });
  fireEvent.click(screen.getByRole('button', { name: 'bird (1)' }));
  await save('bird', 'brids');
  await waitFor(async () => expect(await savedTags(workspace)).toEqual([['farm', 'yard', 'brids'], []]));
  await save('brids', 'birds');
  await waitFor(async () => expect(await savedTags(workspace)).toEqual([['farm', 'yard', 'birds'], []]));
  expect((await workspace.backend.list('tag')).map(({ data }) => data.name.en)).toEqual(['farm', 'yard', 'birds']);
});
