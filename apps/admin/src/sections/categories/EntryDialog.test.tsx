// @vitest-environment happy-dom
import { useState } from 'react';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminError } from '@zero1/core';
import { LibraryProvider } from '@zero1/engine-sdk';
import { openWorkspace, show } from '../../test-kit.tsx';
import { SkillList } from './SkillList.tsx';
import { TagList } from './TagList.tsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe.each([['tag', TagList], ['skill', SkillList]] as const)('the names of a new %s', (kind, List) => {
  it('stay in the dialog until they are saved, and are saved only once', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const workspace = await openWorkspace();
    const { saveMany } = workspace.backend;
    const server = vi
      .spyOn(workspace.backend, 'saveMany')
      .mockRejectedValueOnce(new AdminError('offline', 'No connection'))
      // This time it arrives, but the answer does not come back.
      .mockImplementationOnce(async (inputs) => {
        await saveMany(inputs);
        throw new AdminError('offline', 'No answer');
      });
    function Page() {
      const [isAdding, setIsAdding] = useState(true);
      return (
        <LibraryProvider library={workspace.library}>
          <main className="portal-page">
            <List isAdding={isAdding} onAdded={() => setIsAdding(false)} />
          </main>
        </LibraryProvider>
      );
    }
    show(<Page />, workspace);
    const dialog = screen.getByRole('dialog');
    const [field] = within(dialog).getAllByRole<HTMLInputElement>('textbox');
    const save = () => fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    fireEvent.change(field, { target: { value: 'counting' } });
    for (const times of [1, 2]) {
      save();
      await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Save' })).toHaveProperty('disabled', false));
      expect(server).toHaveBeenCalledTimes(times);
      expect(field.value).toBe('counting');
    }
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await screen.findByText('“counting” is saved');
    expect((await workspace.backend.list(kind)).map(({ data }) => data.name)).toEqual([{ en: 'counting' }]);
    // It was made here, so it goes when it is taken back.
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(async () => expect(await workspace.backend.list(kind)).toEqual([]));
  });
});
