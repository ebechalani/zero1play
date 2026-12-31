// @vitest-environment happy-dom
// The page of one item, while somebody else works on the same one.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, expect, it } from 'vitest';
import { zCollection, type SaveInput } from '@zero1/core';
import { LocaleProvider } from '@zero1/i18n';
import { TextField, UiProvider } from '@zero1/ui';
import { PortalProvider } from '../app/context.tsx';
import type { Workspace } from '../app/workspace.ts';
import { openWorkspace, words } from '../test-kit.tsx';
import { ItemPage } from './ItemPage.tsx';
import { useDraft } from './useDraft.ts';

afterEach(cleanup);

const collection = (name: string, baseVersion: number | null) =>
  ({ kind: 'collection', id: 'red', data: zCollection.parse({ id: 'red', name: words(name), resourceIds: [] }), status: 'draft', inCore: true, baseVersion }) as SaveInput;

function Page() {
  const draft = useDraft('collection', 'red')!;
  const { data, change } = draft;
  return (
    <ItemPage draft={draft} back="/collections" title="A collection">
      <TextField label="Name" value={data.name.en ?? ''} onChange={(en) => change({ name: { ...data.name, en } })} />
    </ItemPage>
  );
}

async function open(): Promise<Workspace> {
  const workspace = await openWorkspace([collection('red things', null)]);
  render(
    <LocaleProvider lang="en">
      <UiProvider>
        <PortalProvider workspace={workspace} user={{ id: 'a1', email: 'one@example.test', name: 'One' }} signOut={async () => {}}>
          <RouterProvider router={createMemoryRouter([{ path: '*', element: <Page /> }], { initialEntries: ['/collections/red'] })} />
        </PortalProvider>
      </UiProvider>
    </LocaleProvider>,
  );
  return workspace;
}
const name = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Name' });
const write = (value: string) => fireEvent.change(name(), { target: { value } });
const saveButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Save' });

it('shows what somebody else has saved as long as nothing was changed here, and builds on that', async () => {
  const workspace = await open();
  await workspace.backend.save(collection('red toys', 1));
  await act(() => workspace.load());
  expect(name().value).toBe('red toys');
  // Nothing here is unsaved work, so there is nothing to ask about.
  expect(saveButton().disabled).toBe(true);

  write('red cars');
  fireEvent.click(saveButton());
  await waitFor(() => expect(workspace.item('collection', 'red')).toMatchObject({ version: 3, data: { name: { en: 'red cars', fr: 'red toys' } } }));
});

it('keeps what was written here, and asks which version counts', async () => {
  const workspace = await open();
  write('red cars');
  await workspace.backend.save(collection('red toys', 1));
  await act(() => workspace.load());
  expect(name().value).toBe('red cars');
  fireEvent.click(saveButton());
  await screen.findByText('There is a newer version');
  expect(workspace.item('collection', 'red')?.data.name.en).toBe('red toys');
});

it('keeps the old text when somebody has gone back to it while the new one was being saved', async () => {
  const workspace = await open();
  const { save } = workspace.backend;
  let answer = () => {};
  const waiting = new Promise<void>((done) => (answer = done));
  workspace.backend.save = async (input) => {
    await waiting;
    return save(input);
  };
  write('red cars');
  fireEvent.click(saveButton());
  write('red things');
  await act(async () => answer());
  await waitFor(() => expect(workspace.item('collection', 'red')).toMatchObject({ version: 2, data: { name: { en: 'red cars' } } }));
  await waitFor(() => expect(saveButton().disabled).toBe(false));
  expect(name().value).toBe('red things');
});
