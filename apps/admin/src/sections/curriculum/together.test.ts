// Two people arrange one curriculum, and one person arranges it quicker than the line can follow.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminError, type CurriculumNode, type SaveInput } from '@zero1/core';
import CURRICULUM from '@zero1/content/catalog/curriculum.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { createWorkspace, type Workspace } from '../../app/workspace.ts';
import { openWorkspace } from '../../test-kit.tsx';
import { applyChanges, undoChanges, type Changes } from '../categories/changes.ts';
import { adding, moving, sorting, treeOf, withNewest, type Item } from './tree.ts';

/** The window of Ada, and the one of Bob, who has not heard of anything since he opened it. */
let ada: Workspace, bob: Workspace;
beforeEach(async () => {
  ada = await openWorkspace(CURRICULUM.map((data) => ({ kind: 'curriculum', id: data.id, data, status: 'published', inCore: true, baseVersion: null }) as SaveInput));
  bob = createWorkspace(ada.backend, ENGINES);
  await bob.load();
});

const change = (workspace: Workspace, make: (items: Item[]) => Changes) => applyChanges(workspace, withNewest(workspace, make));
const lesson = (id: string, parentId: string): CurriculumNode => ({ id, parentId, level: 'lesson', title: { en: id }, order: 0, sample: false });
/** What stands below an entry on the server. */
const below = async (id: string) => treeOf(await ada.backend.list('curriculum')).byId.get(id)!.children.map((entry) => entry.id);
const [GRADES, TERMS] = [['sample-g1', 'sample-g2', 'sample-kg1', 'sample-kg2', 'sample-kg3'], ['sample-kg2-t3', 'sample-kg2-t1', 'sample-kg2-t2']];

describe('two people in one curriculum', () => {
  it('both keep what they have moved, sorted and added', async () => {
    const [first, ...rest] = await below('sample-g2-t3');
    await change(ada, (items) => sorting(items, 'sample', GRADES));
    await change(ada, (items) => moving(items, first, 'sample-kg1-t1', null));
    // Bob still sees everything the way it was.
    await change(bob, (items) => adding(items, [lesson('new', 'sample-kg1-t1-u1')]));
    await change(bob, (items) => sorting(items, 'sample-kg2', TERMS));
    await change(bob, (items) => moving(items, 'sample-kg2-t1', 'sample-kg1', 'sample-kg1-t3'));

    expect(await below('sample')).toEqual(GRADES);
    expect(await below('sample-g2-t3')).toEqual(rest);
    expect((await below('sample-kg1-t1'))[0]).toBe(first);
    expect((await below('sample-kg1-t1-u1')).at(-1)).toBe('new');
    expect(await below('sample-kg2')).toEqual(['sample-kg2-t3', 'sample-kg2-t2']);
    expect(await below('sample-kg1')).toEqual(['sample-kg1-t1', 'sample-kg1-t2', 'sample-kg1-t3', 'sample-kg2-t1']);
  });

  it('keep it also when both save at the same moment', async () => {
    await Promise.all([
      change(ada, (items) => sorting(items, 'sample', GRADES)),
      change(bob, (items) => sorting(items, 'sample-kg2', TERMS)),
      change(ada, (items) => moving(items, 'sample-g1-t1', 'sample-g2', 'sample-g2-t1')),
      change(bob, (items) => adding(items, [lesson('new', 'sample-g1-t1-u1')])),
    ]);
    expect(await below('sample')).toEqual(GRADES);
    expect(await below('sample-kg2')).toEqual(TERMS);
    expect((await below('sample-g2')).slice(0, 2)).toEqual(['sample-g2-t1', 'sample-g1-t1']);
    expect((await below('sample-g1-t1-u1')).at(-1)).toBe('new');
  });

  it('are told when the place is gone, and nothing gets lost there', async () => {
    const [unit, other] = await below('sample-kg2-t1');
    const lessons = await below(other);
    await ada.remove([{ kind: 'curriculum', id: unit }]);
    await expect(change(bob, (items) => moving(items, lessons[0], unit, null))).rejects.toMatchObject({ code: 'not-found' });
    await expect(change(bob, (items) => adding(items, [lesson('new', unit)]))).rejects.toMatchObject({ code: 'not-found' });
    expect(await below(other)).toEqual(lessons);
    expect(bob.item('curriculum', 'new')).toBeUndefined();
    // By now this window knows it, too.
    expect(bob.item('curriculum', unit)).toBeUndefined();
  });

  it('can take back their own without touching the rest', async () => {
    const before = await below('sample-kg2');
    const done = await change(bob, (items) => sorting(items, 'sample-kg2', TERMS));
    await change(ada, (items) => sorting(items, 'sample', GRADES));
    expect(await undoChanges(bob, done)).toEqual({ isComplete: true });
    expect(await below('sample-kg2')).toEqual(before);
    expect(await below('sample')).toEqual(GRADES);
  });
});

describe('one person on a slow line', () => {
  it('makes the next move before the last one is saved', async () => {
    const { list, saveMany } = ada.backend;
    const late = <T,>(answer: Promise<T>) => new Promise<T>((resolve, reject) => setTimeout(() => answer.then(resolve, reject), 40));
    vi.spyOn(ada.backend, 'list').mockImplementation((kind) => late(list(kind)));
    vi.spyOn(ada.backend, 'saveMany').mockImplementation((inputs) => late(saveMany(inputs)));
    const first = change(ada, (items) => sorting(items, 'sample', GRADES));
    await new Promise((resolve) => setTimeout(resolve, 20));
    await Promise.all([first, change(ada, (items) => sorting(items, 'sample-kg2', TERMS)), change(ada, (items) => moving(items, 'sample-kg3-t1', 'sample-kg3', 'sample-kg3-t2'))]);
    expect(await below('sample')).toEqual(GRADES);
    expect(await below('sample-kg2')).toEqual(TERMS);
    expect((await below('sample-kg3')).slice(0, 2)).toEqual(['sample-kg3-t2', 'sample-kg3-t1']);
  });

  it('has one entry when only the answer got lost', async () => {
    const { saveMany } = ada.backend;
    vi.spyOn(ada.backend, 'saveMany').mockImplementationOnce(async (inputs) => {
      await saveMany(inputs);
      throw new AdminError('offline', 'No answer');
    });
    const add = () => change(ada, (items) => adding(items, [lesson('new', 'sample-kg1-t1-u1'), lesson('newer', 'sample-kg1-t1-u1')]));
    await expect(add()).rejects.toMatchObject({ code: 'offline' });
    await add();
    expect((await below('sample-kg1-t1-u1')).slice(-2)).toEqual(['new', 'newer']);
    expect(ada.item('curriculum', 'new')?.version).toBe(1);
  });
});

it('is one change to add one entry to the curriculum that comes with it', async () => {
  const { created, after } = await change(ada, (items) => adding(items, [lesson('new', 'sample-kg1-t1-u1')]));
  expect([created.length, after.length]).toEqual([1, 0]);
});
