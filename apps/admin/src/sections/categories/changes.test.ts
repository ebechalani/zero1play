import { describe, expect, it } from 'vitest';
import { openWorkspace, picture } from '../../test-kit.tsx';
import { applyChanges, changeOf, undoChanges } from './changes.ts';

const change = (id: string, tag: string) => changeOf({ kind: 'resource', id }, (data) => ({ ...data, tags: [tag] }));

describe('changing several things together', () => {
  it('saves what became different, removes the rest, and takes all of it back', async () => {
    const workspace = await openWorkspace([picture('cat'), picture('dog'), picture('cow')]);
    const done = await applyChanges(workspace, { change: [change('cat', 'pet'), changeOf({ kind: 'resource', id: 'dog' }, (data) => ({ ...data }))], remove: [{ kind: 'resource', id: 'cow' }] });
    expect(done.after.map(({ id }) => id)).toEqual(['cat']);
    expect(workspace.item('resource', 'cat')?.data.tags).toEqual(['pet']);
    expect(workspace.item('resource', 'cow')).toBeUndefined();

    expect(await undoChanges(workspace, done)).toEqual({ isComplete: true });
    expect(workspace.item('resource', 'cat')?.data.tags).toEqual([]);
    expect(workspace.item('resource', 'cow')).toBeDefined();
  });

  it('takes away again what it created', async () => {
    const workspace = await openWorkspace([picture('cat')]);
    const done = await applyChanges(workspace, { create: [{ kind: 'tag', data: { id: 'pets', name: { en: 'pet' } } }], change: [change('cat', 'pet')] });
    expect(workspace.item('tag', 'pets')?.status).toBe('published');
    expect(await undoChanges(workspace, done)).toEqual({ isComplete: true });
    expect(workspace.item('tag', 'pets')).toBeUndefined();
    expect(workspace.item('resource', 'cat')?.data.tags).toEqual([]);
  });

  it('keeps what somebody changed in the meantime', async () => {
    const workspace = await openWorkspace([picture('cat'), picture('dog')]);
    const done = await applyChanges(workspace, { change: [change('cat', 'pet'), change('dog', 'pet')] });
    await applyChanges(workspace, { change: [change('cat', 'mine')] });
    expect(await undoChanges(workspace, done)).toEqual({ isComplete: false });
    expect(workspace.item('resource', 'cat')?.data.tags).toEqual(['mine']);
    expect(workspace.item('resource', 'dog')?.data.tags).toEqual([]);
  });

  it('puts the change on top of a newer version that it did not know', async () => {
    const workspace = await openWorkspace([picture('cat')]);
    const old = workspace.item('resource', 'cat')!;
    await workspace.backend.save({ kind: 'resource', id: 'cat', data: { ...old.data, difficulty: 2 }, status: old.status, inCore: old.inCore, baseVersion: old.version });
    await applyChanges(workspace, { change: [change('cat', 'pet')] });
    expect(workspace.item('resource', 'cat')).toMatchObject({ version: old.version + 2, data: { tags: ['pet'], difficulty: 2 } });
  });
});
