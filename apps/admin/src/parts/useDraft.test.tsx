// @vitest-environment happy-dom
import { act, cleanup, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminError } from '@zero1/core';
import type { Workspace } from '../app/workspace.ts';
import { openWorkspace, picture, show, words } from '../test-kit.tsx';
import { ConflictDialog } from './ConflictDialog.tsx';
import { useDraft, type Draft, type DraftOptions } from './useDraft.ts';
import { useFresh } from './useFresh.ts';

let draft: Draft<'resource'>;
function Editor({ id, create, options }: { id: string; create?: () => Draft<'resource'>['data']; options?: DraftOptions }) {
  draft = useDraft('resource', id, create, options)!;
  return draft && <Follow draft={draft} />;
}
/** As every page does it. */
function Follow({ draft }: { draft: Draft<'resource'> }) {
  useFresh(draft);
  return null;
}
let workspace: Workspace;
beforeEach(async () => {
  workspace = await openWorkspace([picture('ball')]);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
/** Somebody else, at another computer. */
const colleagueRenames = (name: string, baseVersion: number) => workspace.backend.save({ ...picture('ball', { name: words(name) }), baseVersion });

describe('editing one thing', () => {
  it('keeps changes on the screen until they are saved', async () => {
    show(<Editor id="ball" />, workspace);
    expect(draft.isDirty).toBe(false);
    act(() => draft.change({ name: words('red ball') }));
    expect(draft.isDirty).toBe(true);
    expect(workspace.library.resource('ball')!.name).toEqual(words('ball'));
    act(() => draft.reset());
    expect(draft).toMatchObject({ isDirty: false, data: { name: words('ball') } });

    act(() => draft.change((data) => ({ ...data, name: words('blue ball') })));
    act(() => draft.setStatus('published'));
    expect(await act(() => draft.save())).toBe(true);
    expect(draft).toMatchObject({ isDirty: false, saved: { version: 2, status: 'published' } });
  });

  it('says which fields are missing or wrong', () => {
    show(<Editor id="ball" />, workspace);
    act(() => draft.change({ category: '', name: undefined as never, difficulty: 7 as never }));
    expect(Object.fromEntries(draft.problems)).toEqual({ category: 'missing', name: 'missing', difficulty: 'invalid' });
  });

  it('does not lose what is typed while it is being saved', async () => {
    show(<Editor id="ball" />, workspace);
    act(() => draft.change({ name: words('one') }));
    await act(async () => {
      const saving = draft.save();
      draft.change({ name: words('two') });
      await saving;
    });
    expect(draft).toMatchObject({ isDirty: true, data: { name: words('two') }, saved: { data: { name: words('one') } } });
    expect(await act(() => draft.save())).toBe(true);
    expect(workspace.item('resource', 'ball')).toMatchObject({ version: 3, data: { name: words('two') } });
  });

  it('starts something new as a draft that nobody has saved', async () => {
    show(<Editor id="kite" create={() => picture('kite').data} options={{ inCore: false }} />, workspace);
    expect(draft).toMatchObject({ isDirty: true, status: 'draft', inCore: false, saved: undefined });
    await act(() => draft.save());
    expect(workspace.item('resource', 'kite')).toMatchObject({ version: 1, inCore: false });
  });

  it('gives nothing to edit when it does not exist', () => {
    show(<Editor id="nothing" />, workspace);
    expect(draft).toBeNull();
  });
});

describe('two people at the same thing', () => {
  it('shows what the other one has saved as long as nothing was changed here', async () => {
    show(<Editor id="ball" />, workspace);
    await colleagueRenames('theirs', 1);
    await act(() => workspace.load());
    expect(draft).toMatchObject({ isDirty: false, data: { name: words('theirs') } });
    // The next change builds on it, so nobody is asked anything.
    act(() => draft.change({ difficulty: 2 }));
    expect(await act(() => draft.save())).toBe(true);
    expect(workspace.item('resource', 'ball')).toMatchObject({ version: 3, data: { name: words('theirs'), difficulty: 2 } });

    // What was changed here stays, whatever is loaded.
    act(() => draft.change({ name: words('mine') }));
    await colleagueRenames('theirs again', 3);
    await act(() => workspace.load());
    expect(draft).toMatchObject({ isDirty: true, data: { name: words('mine') } });
  });
  const inConflict = async () => {
    show(<Editor id="ball" />, workspace);
    await colleagueRenames('theirs', 1);
    act(() => draft.change({ name: words('mine') }));
    expect(await act(() => draft.save())).toBe(false);
    expect(draft.conflict).toBe(true);
    expect(draft.data.name).toEqual(words('mine'));
  };
  it('saves over the other version when asked to', async () => {
    await inConflict();
    expect(await act(() => draft.resolve('mine'))).toBe(true);
    expect(workspace.item('resource', 'ball')).toMatchObject({ version: 3, data: { name: words('mine') } });
    expect((await workspace.backend.history('resource', 'ball')).map(({ version }) => version)).toEqual([3, 2, 1]);
  });
  it('or continues with it', async () => {
    await inConflict();
    await act(() => draft.resolve('theirs'));
    expect(draft).toMatchObject({ conflict: false, isDirty: false, data: { name: words('theirs') } });
  });

  it('asks nobody to choose before the other version is here', async () => {
    show(<Editor id="ball" />, workspace);
    await colleagueRenames('theirs', 1);
    act(() => draft.change({ name: words('mine') }));
    vi.spyOn(workspace.backend, 'listAll').mockRejectedValueOnce(new AdminError('offline', 'No connection'));
    expect(await act(() => draft.save())).toBe(false);
    expect(draft).toMatchObject({ conflict: false, isDirty: true, data: { name: words('mine') } });
    // The next attempt finds out, and then there is a question to answer.
    expect(await act(() => draft.save())).toBe(false);
    expect(draft).toMatchObject({ conflict: true, saved: { data: { name: words('theirs') } } });
  });

  function Page({ id }: { id: string }) {
    draft = useDraft('resource', id)!;
    return draft && <ConflictDialog draft={draft} />;
  }
  const deletedMeanwhile = async () => {
    show(<Page id="ball" />, workspace);
    await workspace.backend.remove('resource', 'ball');
    act(() => draft.change({ name: words('mine') }));
    expect(await act(() => draft.save())).toBe(false);
    expect(screen.getByRole('dialog').textContent).toContain('Somebody else has deleted it');
  };
  it('says when the other one has deleted it, and can bring it back with the changes', async () => {
    await deletedMeanwhile();
    await act(async () => screen.getByRole('button', { name: 'Keep mine' }).click());
    expect(workspace.item('resource', 'ball')).toMatchObject({ version: 2, data: { name: words('mine') } });
    expect(draft).toMatchObject({ conflict: false, isDirty: false });
  });
  it('or leaves it deleted', async () => {
    await deletedMeanwhile();
    await act(async () => screen.getByRole('button', { name: 'Leave it deleted' }).click());
    expect(workspace.item('resource', 'ball')).toBeUndefined();
    expect(draft).toBeNull();
  });
});
