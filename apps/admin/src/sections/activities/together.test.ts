import { describe, expect, it } from 'vitest';
import { game, openWorkspace, picture } from '../../test-kit.tsx';
import { changeItems } from './together.ts';

const open = () => openWorkspace([picture('sun'), picture('moon'), ...['a', 'b', 'c'].map((id) => game(id, ['sun', 'moon']))]);

describe('changing several games together', () => {
  it('saves only what became different and exists', async () => {
    const workspace = await open();
    await changeItems(workspace, 'activity', ['a'], (item) => ({ ...item, status: 'published' }));
    const saved = await changeItems(workspace, 'activity', ['a', 'b', 'nobody'], (item) => ({ ...item, status: 'published' }));
    expect(saved.map(({ id }) => id)).toEqual(['b']);
    expect(['a', 'b', 'c'].map((id) => workspace.item('activity', id)?.status)).toEqual(['published', 'published', 'draft']);
  });

  it('puts the change on top of what somebody else saved in the meantime', async () => {
    const workspace = await open();
    const old = workspace.item('activity', 'b')!;
    await workspace.backend.save({ kind: 'activity', id: 'b', data: { ...old.data, title: { en: 'New name' } }, status: old.status, inCore: old.inCore, baseVersion: old.version });
    const saved = await changeItems(workspace, 'activity', ['a', 'b'], (item) => ({ ...item, inCore: false }));
    expect(saved).toHaveLength(2);
    expect(workspace.item('activity', 'b')).toMatchObject({ inCore: false, version: old.version + 2, data: { title: { en: 'New name' } } });
  });

  it('lets other troubles through instead of hiding them', async () => {
    const workspace = await open();
    workspace.backend.saveMany = async () => {
      throw new TypeError('no connection');
    };
    await expect(changeItems(workspace, 'activity', ['a'], (item) => ({ ...item, status: 'hidden' }))).rejects.toThrow('no connection');
    expect(workspace.item('activity', 'a')?.status).toBe('draft');
  });
});
