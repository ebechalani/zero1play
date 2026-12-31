import { describe, expect, it, vi } from 'vitest';
import type { ItemKind, SaveInput } from '@zero1/core';
import type { Workspace } from '../../app/workspace.ts';
import { openWorkspace, picture, words } from '../../test-kit.tsx';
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

  it('keeps it also when this window has not heard of it yet', async () => {
    const workspace = await openWorkspace([picture('cat'), picture('dog')]);
    const done = await applyChanges(workspace, { create: [{ kind: 'tag', data: { id: 'pets', name: { en: 'pet' } } }], change: [change('cat', 'pet'), change('dog', 'pet')] });
    const theirs = async (kind: ItemKind, id: string, more: object) => {
      const { data, status, inCore, version } = workspace.item(kind, id)!;
      await workspace.backend.save({ kind, id, data: { ...data, ...more }, status, inCore, baseVersion: version } as SaveInput);
    };
    await theirs('resource', 'cat', { name: words('their cat') });
    await theirs('tag', 'pets', { name: { en: 'their pet' } });
    expect(await undoChanges(workspace, done)).toEqual({ isComplete: false });
    expect(workspace.item('resource', 'cat')?.data).toMatchObject({ name: words('their cat'), tags: ['pet'] });
    expect(workspace.item('resource', 'dog')?.data.tags).toEqual([]);
    expect(workspace.item('tag', 'pets')?.data.name).toEqual({ en: 'their pet' });
  });

  it('brings back what was deleted with the last words of somebody else, also when this window has not heard of them', async () => {
    const workspace = await openWorkspace([picture('cat')]);
    await workspace.backend.save({ ...picture('cat', { name: words('their cat') }), baseVersion: 1 });
    const done = await applyChanges(workspace, { remove: [{ kind: 'resource', id: 'cat' }] });
    expect(await undoChanges(workspace, done)).toEqual({ isComplete: true });
    expect(workspace.item('resource', 'cat')?.data.name).toEqual(words('their cat'));
  });

  it('does not write over something that somebody else has brought back', async () => {
    const workspace = await openWorkspace([picture('cat')]);
    const done = await applyChanges(workspace, { remove: [{ kind: 'resource', id: 'cat' }] });
    await workspace.backend.save(picture('cat', { name: words('their cat') }));
    expect(await undoChanges(workspace, done)).toEqual({ isComplete: false });
    expect(workspace.item('resource', 'cat')?.data.name).toEqual(words('their cat'));
  });

  it('goes back to the beginning when something was saved twice', async () => {
    const workspace = await openWorkspace([picture('cat')]);
    const first = await applyChanges(workspace, { change: [change('cat', 'pet')] });
    const second = await applyChanges(workspace, { change: [change('cat', 'friend')] });
    const both = { ...second, before: [...first.before, ...second.before], after: [...first.after, ...second.after] };
    expect(await undoChanges(workspace, both)).toEqual({ isComplete: true });
    expect(workspace.item('resource', 'cat')?.data.tags).toEqual([]);
  });

  it('takes away last what was made first, so that nothing is left without its place', async () => {
    const workspace = await openWorkspace();
    const tag = (id: string) => ({ kind: 'tag' as const, data: { id, name: { en: id } } });
    const done = await applyChanges(workspace, { create: [tag('animals'), tag('pets'), tag('cats')] });
    const remove = vi.spyOn(workspace.backend, 'remove');
    await undoChanges(workspace, done);
    expect(remove.mock.calls.map(([, id]) => id)).toEqual(['cats', 'pets', 'animals']);
  });

  it('never says that something is saved when somebody else has deleted it', async () => {
    const workspace = await openWorkspace([picture('cat'), picture('dog'), picture('cow')]);
    await workspace.backend.remove('resource', 'cat');
    await expect(applyChanges(workspace, { change: [change('cat', 'pet')] })).rejects.toMatchObject({ code: 'not-found' });
    // Of several things, the others are saved all the same.
    await workspace.backend.remove('resource', 'dog');
    const done = await applyChanges(workspace, { change: [change('dog', 'pet'), change('cow', 'pet')] });
    expect(done.after.map(({ id }) => id)).toEqual(['cow']);
    expect(await undoChanges(workspace, done)).toEqual({ isComplete: true });
  });

  it('puts the change on top of a newer version that it did not know', async () => {
    const workspace = await openWorkspace([picture('cat')]);
    const old = workspace.item('resource', 'cat')!;
    await workspace.backend.save({ kind: 'resource', id: 'cat', data: { ...old.data, difficulty: 2 }, status: old.status, inCore: old.inCore, baseVersion: old.version });
    await applyChanges(workspace, { change: [change('cat', 'pet')] });
    expect(workspace.item('resource', 'cat')).toMatchObject({ version: old.version + 2, data: { tags: ['pet'], difficulty: 2 } });
  });
});

describe('changes that depend on everything of their kind', () => {
  /** Whatever is there by then goes to one shelf, and a new picture says how many there were. */
  const plan = (workspace: Workspace) => ({
    kinds: ['resource'] as const,
    make: vi.fn(() => {
      const all = workspace.all('resource');
      return { create: [{ kind: 'resource' as const, data: picture(`one-more-than-${all.length}`).data }], change: all.map((item) => changeOf(item, (data) => ({ ...data, category: 'food' }))) };
    }),
  });

  it('are worked out from the newest items, and once more when somebody else is faster even then', async () => {
    const workspace = await openWorkspace([picture('cat')]);
    const { list, saveMany } = workspace.backend;
    await saveMany([picture('dog')]);
    // Hardly has this window looked when somebody else adds another one and changes the first.
    vi.spyOn(workspace.backend, 'list').mockImplementationOnce(async (kind) => {
      const seen = await list(kind);
      await saveMany([picture('cow'), { ...picture('cat', { name: words('their cat') }), baseVersion: 1 }]);
      return seen;
    });
    const wanted = plan(workspace);
    const { created, after } = await applyChanges(workspace, wanted);
    expect(wanted.make).toHaveBeenCalledTimes(2);
    expect([created.map(({ id }) => id), after.map(({ id }) => id).toSorted()]).toEqual([['one-more-than-3'], ['cat', 'cow', 'dog']]);
    expect(workspace.item('resource', 'cat')?.data).toMatchObject({ name: words('their cat'), category: 'food' });
  });

  it('stay as they are once a part of them is saved', async () => {
    const workspace = await openWorkspace(Array.from({ length: 1200 }, (_, i) => picture(`thing-${1000 + i}`)));
    const { saveMany } = workspace.backend;
    const send = vi.spyOn(workspace.backend, 'saveMany').mockImplementationOnce(async (inputs) => {
      const saved = await saveMany(inputs);
      await saveMany([{ ...picture('thing-2199', { name: words('their thing') }), baseVersion: 1 }, picture('new')]);
      return saved;
    });
    const wanted = plan(workspace);
    const done = await applyChanges(workspace, wanted);
    expect(wanted.make).toHaveBeenCalledTimes(1);
    // The second part is asked for twice, because of the change in it.
    expect(send.mock.calls.map(([inputs]) => inputs.length)).toEqual([1000, 201, 201]);
    expect([done.created.length, done.after.length]).toEqual([1, 1200]);
    expect(workspace.item('resource', 'thing-2199')?.data).toMatchObject({ name: words('their thing'), category: 'food' });
    expect(await undoChanges(workspace, done)).toEqual({ isComplete: true });
    expect(workspace.all('resource')).toHaveLength(1201);
  });
});
