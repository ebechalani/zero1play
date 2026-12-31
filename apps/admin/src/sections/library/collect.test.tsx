// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminError, zCollection, type SaveInput } from '@zero1/core';
import type { Workspace } from '../../app/workspace.ts';
import { openWorkspace, picture, show, words } from '../../test-kit.tsx';
import { CollectDialog } from './collect.tsx';

let workspace: Workspace;
const onClose = vi.fn();
/** What the server has, with the pictures of each collection. */
const saved = async () => (await workspace.backend.list('collection')).map(({ data }) => [data.name.en, data.resourceIds]);
const choose = (id: string) => fireEvent.change(screen.getByLabelText('Collection'), { target: { value: id } });
const add = () => fireEvent.click(screen.getByRole('button', { name: 'Add' }));

beforeEach(async () => {
  onClose.mockClear();
  const colours: SaveInput<'collection'> = { kind: 'collection', id: 'colours', data: zCollection.parse({ id: 'colours', name: words('Colours'), resourceIds: ['kite'] }), status: 'published', inCore: true, baseVersion: null };
  workspace = await openWorkspace([picture('cow'), picture('hen'), picture('ball'), picture('kite'), colours as SaveInput]);
  show(<CollectDialog thingIds={['cow', 'hen']} open onClose={onClose} />, workspace);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('putting pictures into a collection', () => {
  it('leaves what somebody else has just put into it', async () => {
    const { data, version, status, inCore } = workspace.item('collection', 'colours')!;
    await workspace.backend.save({ kind: 'collection', id: 'colours', data: { ...data, resourceIds: ['kite', 'ball'] }, status, inCore, baseVersion: version });
    choose('colours');
    add();
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(await saved()).toEqual([['Colours', ['kite', 'ball', 'cow', 'hen']]]);
  });

  it('says so when somebody else has deleted it, and makes no empty one', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    choose('colours');
    await workspace.backend.remove('collection', 'colours');
    add();
    await screen.findByText('This does not exist any more.');
    expect(onClose).not.toHaveBeenCalled();
    expect(await saved()).toEqual([]);
  });

  const name = (text: string) => fireEvent.change(screen.getByLabelText('Name of the collection'), { target: { value: text } });
  /** A new collection reaches the server, but its answer does not come back. */
  async function loseTheAnswer(first: string) {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { saveMany } = workspace.backend;
    vi.spyOn(workspace.backend, 'saveMany').mockImplementationOnce(async (inputs) => {
      await saveMany(inputs);
      throw new AdminError('offline', 'No answer');
    });
    choose('new');
    name(first);
    add();
    await waitFor(async () => expect(await saved()).toHaveLength(2));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add' })).toHaveProperty('disabled', false));
  }

  it('makes one new collection, even when the first answer of the server gets lost', async () => {
    await loseTheAnswer('Farn');
    name('Farm');
    add();
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(await saved()).toEqual([['Colours', ['kite']], ['Farm', ['cow', 'hen']]]);
  });

  it('leaves that one alone once the window was closed', async () => {
    await loseTheAnswer('Farm');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    name('Pets');
    add();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2));
    expect(await saved()).toEqual([['Colours', ['kite']], ['Farm', ['cow', 'hen']], ['Pets', ['cow', 'hen']]]);
  });
});
