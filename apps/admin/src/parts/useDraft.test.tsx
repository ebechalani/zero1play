// @vitest-environment happy-dom
import { act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Workspace } from '../app/workspace.ts';
import { openWorkspace, picture, show, words } from '../test-kit.tsx';
import { useDraft, type Draft, type DraftOptions } from './useDraft.ts';

let draft: Draft<'resource'>;
function Editor({ id, create, options }: { id: string; create?: () => Draft<'resource'>['data']; options?: DraftOptions }) {
  draft = useDraft('resource', id, create, options)!;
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
});
