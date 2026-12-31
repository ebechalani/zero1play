import { describe, expect, it, vi } from 'vitest';
import { AdminError, zResource, type AdminBackend, type AdminItem, type SaveInput } from '@zero1/core';
import { createWorkspace } from '../../app/workspace.ts';
import { createEdits } from './edits.ts';
import type { Thing } from './find.ts';
import { changeThings, undoChange } from './save.ts';

const time = '2027-01-01T00:00:00.000Z';
/** A server in memory that knows versions, like the real one. */
async function start(...ids: string[]) {
  const rows = new Map<string, AdminItem>();
  const put = ({ kind, id, data, status, inCore }: SaveInput, by = 'me') => {
    const item = { kind, id, data, status, inCore, version: (rows.get(id)?.version ?? 0) + 1, updatedAt: time, updatedBy: by } as AdminItem;
    rows.set(id, item);
    return item;
  };
  for (const id of ids) put({ kind: 'resource', id, status: 'draft', inCore: true, baseVersion: null, data: zResource.parse({ id, version: 1, kind: 'object', name: { en: id }, category: 'food', createdAt: time, updatedAt: time }) });
  const saveMany = vi.fn(async (inputs: SaveInput[]) => {
    if (inputs.some((input) => input.baseVersion !== rows.get(input.id)?.version)) throw new AdminError('conflict', 'newer');
    return inputs.map((input) => put(input));
  });
  const workspace = createWorkspace({ listAll: async () => [...rows.values()], releases: async () => [], saveMany } as Partial<AdminBackend> as AdminBackend, {});
  await workspace.load();
  const byOther = (id: string, change: Partial<Thing['data']>) => {
    const { kind, data, ...rest } = rows.get(id) as Thing;
    put({ ...rest, kind, data: { ...data, ...change }, baseVersion: null }, 'other');
  };
  return { workspace, saveMany, byOther, thing: (id: string) => workspace.item('resource', id)! };
}
const toAnimals = (thing: Thing) => ({ ...thing, data: { ...thing.data, category: 'animals' } });

describe('changing many things', () => {
  it('saves only what becomes different', async () => {
    const { workspace, saveMany, thing } = await start('cow', 'horse');
    await changeThings(workspace, ['cow'], toAnimals);
    const { before, after } = await changeThings(workspace, ['cow', 'horse', 'gone'], toAnimals);
    expect([before, after].map((things) => things.map(({ id, data }) => [id, data.category]))).toEqual([[['horse', 'food']], [['horse', 'animals']]]);
    expect(saveMany).toHaveBeenLastCalledWith([expect.objectContaining({ id: 'horse', baseVersion: 1 })]);
    expect(thing('cow').data.category).toBe('animals');
  });
  it('keeps what somebody else has changed in the meantime', async () => {
    const { workspace, byOther, thing } = await start('cow');
    byOther('cow', { name: { en: 'cow', fr: 'vache' } });
    await changeThings(workspace, ['cow'], toAnimals);
    expect(thing('cow').data).toMatchObject({ category: 'animals', name: { fr: 'vache' } });
  });
  it('can be undone, except where something newer would be lost', async () => {
    const { workspace, thing } = await start('cow', 'horse');
    const changed = await changeThings(workspace, ['cow', 'horse'], toAnimals);
    await changeThings(workspace, ['horse'], (one) => ({ ...one, status: 'published' }));
    await undoChange(workspace, changed);
    expect(thing('cow').data.category).toBe('food');
    expect(thing('horse')).toMatchObject({ status: 'published', data: { category: 'animals' } });
  });
  it('goes back to what somebody else had made of it shortly before', async () => {
    const { workspace, byOther, thing } = await start('cow');
    byOther('cow', { name: { en: 'cow', fr: 'vache' } });
    const changed = await changeThings(workspace, ['cow'], toAnimals);
    await undoChange(workspace, changed);
    expect(thing('cow').data).toMatchObject({ category: 'food', name: { en: 'cow', fr: 'vache' } });
  });
});

describe('typing names', () => {
  it('saves all of them together, and takes empty ones away', async () => {
    const { workspace, saveMany, thing } = await start('cow', 'horse');
    const edits = createEdits(workspace);
    edits.write([{ id: 'cow', lang: 'fr', text: ' vache ' }, { id: 'cow', lang: 'en', text: '' }]);
    edits.write([{ id: 'horse', lang: 'fr', text: 'cheval' }]);
    await edits.save();
    expect(saveMany).toHaveBeenCalledTimes(1);
    expect(thing('cow').data.name).toEqual({ fr: 'vache' });
    expect(thing('horse').data.name).toEqual({ en: 'horse', fr: 'cheval' });
    expect(edits.getState()).toMatchObject({ isSaving: false, problem: null, typed: new Map() });
  });
  it('goes on with what is typed while it saves', async () => {
    const { workspace, thing } = await start('cow');
    const edits = createEdits(workspace);
    edits.write([{ id: 'cow', lang: 'fr', text: 'vac' }]);
    const saving = edits.save();
    edits.write([{ id: 'cow', lang: 'fr', text: 'vache' }]);
    await saving;
    expect(thing('cow').data.name.fr).toBe('vache');
  });
  it('tells what somebody else has written there in the meantime, and brings it back', async () => {
    const { workspace, byOther, thing } = await start('cow', 'horse');
    const edits = createEdits(workspace);
    edits.tellLost = vi.fn();
    edits.write([{ id: 'cow', lang: 'fr', text: 'vache' }, { id: 'horse', lang: 'fr', text: 'cheval' }]);
    byOther('cow', { name: { en: 'my cow', fr: 'la vache' } });
    byOther('horse', { name: { en: 'horse', ar: 'حِصَان' } });
    await edits.save();
    // What they have written in another language stays, and there is nothing to tell about it.
    expect([thing('cow').data.name, thing('horse').data.name]).toEqual([{ en: 'my cow', fr: 'vache' }, { en: 'horse', fr: 'cheval', ar: 'حِصَان' }]);
    const lost = [{ id: 'cow', lang: 'fr' as const, text: 'la vache' }];
    expect(vi.mocked(edits.tellLost).mock.calls).toEqual([[lost]]);
    edits.write(lost);
    await edits.save();
    expect(thing('cow').data.name.fr).toBe('la vache');
    expect(edits.tellLost).toHaveBeenCalledOnce();
  });
  it('never takes the own words for those of somebody else', async () => {
    const { workspace, thing } = await start('cow');
    const edits = createEdits(workspace);
    edits.tellLost = vi.fn();
    edits.write([{ id: 'cow', lang: 'fr', text: 'vac ' }]);
    const saving = edits.save();
    edits.write([{ id: 'cow', lang: 'fr', text: 'vache' }]);
    await saving;
    edits.write([{ id: 'cow', lang: 'fr', text: 'une vache' }]);
    await edits.save();
    expect(thing('cow').data.name.fr).toBe('une vache');
    expect(edits.tellLost).not.toHaveBeenCalled();
  });
  it('leaves alone what somebody typed and took back', async () => {
    const { workspace, saveMany, byOther, thing } = await start('cow', 'horse');
    const edits = createEdits(workspace);
    edits.tellLost = vi.fn();
    edits.write([{ id: 'cow', lang: 'en', text: 'co' }]);
    edits.write([{ id: 'cow', lang: 'en', text: 'cow' }]);
    byOther('cow', { name: { en: 'my cow' } });
    await workspace.load();
    await edits.save();
    expect(thing('cow').data.name).toEqual({ en: 'my cow' });
    expect(saveMany).not.toHaveBeenCalled();
    expect(edits.tellLost).not.toHaveBeenCalled();
  });
  it('keeps the names when the server cannot be reached', async () => {
    const { workspace, saveMany, thing } = await start('cow');
    const edits = createEdits(workspace);
    saveMany.mockRejectedValueOnce(new AdminError('offline', 'no'));
    edits.write([{ id: 'cow', lang: 'fr', text: 'vache' }]);
    await edits.save();
    expect(edits.getState().typed.get('cow')).toEqual({ fr: 'vache' });
    expect(edits.getState().problem).toMatchObject({ code: 'offline' });
    await edits.save();
    expect(thing('cow').data.name.fr).toBe('vache');
    expect(edits.getState().problem).toBeNull();
  });
  it('says so once for as long as they are not saved', async () => {
    const { workspace, saveMany } = await start('cow');
    const edits = createEdits(workspace);
    let messages = 0;
    edits.warn = () => {
      messages++;
      return () => void messages--;
    };
    edits.write([{ id: 'cow', lang: 'fr', text: 'vache' }]);
    for (const attempt of [1, 2]) {
      saveMany.mockRejectedValueOnce(new AdminError('offline', `no, ${attempt}`));
      await edits.save();
      expect(messages).toBe(1);
    }
    await edits.save();
    expect(messages).toBe(0);
  });
});
