import { describe, expect, it } from 'vitest';
import { game, openWorkspace, picture } from '../test-kit.tsx';
import { changeItems, undoItems, type Edit } from './change-items.ts';

const open = () => openWorkspace([picture('sun'), picture('moon'), ...['a', 'b', 'c'].map((id) => game(id, ['sun', 'moon']))]);
type Workspace = Awaited<ReturnType<typeof open>>;
const toReady: Edit<'activity'> = (item) => ({ ...item, status: 'published' });
/** Somebody else at another computer. This window does not hear of it. */
const byOther = (workspace: Workspace, id: string, title: string) => {
  const { data, status, inCore, version } = workspace.item('activity', id)!;
  return workspace.backend.save({ kind: 'activity', id, data: { ...data, title: { en: title } }, status, inCore, baseVersion: version });
};
const saved = async (workspace: Workspace) => (await workspace.backend.list('activity')).map(({ id, status, data }) => `${id} ${status} ${data.title.en}`);

describe('changing several items together', () => {
  it('saves only what became different and exists', async () => {
    const workspace = await open();
    await changeItems(workspace, 'activity', ['a'], toReady);
    const { before, after } = await changeItems(workspace, 'activity', ['a', 'b', 'nobody'], toReady);
    expect([before, after].map((items) => items.map(({ id, status }) => [id, status]))).toEqual([[['b', 'draft']], [['b', 'published']]]);
    expect(['a', 'b', 'c'].map((id) => workspace.item('activity', id)?.status)).toEqual(['published', 'published', 'draft']);
  });

  it('puts the change on top of what somebody else saved in the meantime', async () => {
    const workspace = await open();
    const { version } = await byOther(workspace, 'b', 'New name');
    const { after } = await changeItems(workspace, 'activity', ['a', 'b'], (item) => ({ ...item, inCore: false }));
    expect(after).toHaveLength(2);
    expect(workspace.item('activity', 'b')).toMatchObject({ inCore: false, version: version + 1, data: { title: { en: 'New name' } } });
  });

  it('goes back to what somebody else had made of it shortly before', async () => {
    const workspace = await open();
    await byOther(workspace, 'a', 'The night sky');
    const changed = await changeItems(workspace, 'activity', ['a', 'b'], toReady);
    expect(await saved(workspace)).toEqual(['a published The night sky', 'b published b', 'c draft c']);
    expect((await undoItems(workspace, 'activity', changed)).after).toHaveLength(2);
    expect(await saved(workspace)).toEqual(['a draft The night sky', 'b draft b', 'c draft c']);
  });

  it('leaves alone what was changed again when it goes back', async () => {
    const workspace = await open();
    const changed = await changeItems(workspace, 'activity', ['a', 'b'], toReady);
    await byOther(workspace, 'a', 'The night sky');
    expect((await undoItems(workspace, 'activity', changed)).after.map(({ id }) => id)).toEqual(['b']);
    expect(await saved(workspace)).toEqual(['a published The night sky', 'b draft b', 'c draft c']);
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
