import { describe, expect, it, vi } from 'vitest';
import type { SaveInput } from '@zero1/core';
import { game, openWorkspace, picture, words } from '../test-kit.tsx';
import { whereUsed } from './references.ts';
import { nameOf } from './workspace.ts';

const text = (value: string) => new TextEncoder().encode(value);

describe('the workspace', () => {
  it('shows what was saved, and keeps lists the same as long as nothing in them changes', async () => {
    const workspace = await openWorkspace([picture('ball'), picture('kite'), game('pairs', ['ball', 'kite'])]);
    const [resources, activities] = [workspace.library.resources(), workspace.library.activities()];
    const { version } = workspace.item('resource', 'ball')!;
    await workspace.save({ ...picture('ball', { name: words('red ball') }), status: 'published', baseVersion: version });

    expect(workspace.library.resource('ball')).toMatchObject({ name: words('red ball'), status: 'published', version: 2 });
    expect(workspace.library.resources()).not.toBe(resources);
    expect(workspace.library.activities()).toBe(activities);
    expect(workspace.library.resource('kite')).toBe(resources.find(({ id }) => id === 'kite'));
  });

  it('saves everything or nothing', async () => {
    const workspace = await openWorkspace([picture('ball')]);
    await expect(workspace.saveMany([picture('kite'), picture('ball')] as SaveInput[])).rejects.toMatchObject({ code: 'conflict' });
    expect(workspace.all('resource').map(({ id }) => id)).toEqual(['ball']);
    const send = vi.spyOn(workspace.backend, 'saveMany');
    expect(await workspace.saveMany([])).toEqual([]);
    expect(send).not.toHaveBeenCalled();
  });

  it('removes things and brings them back', async () => {
    const workspace = await openWorkspace([picture('ball'), picture('kite')]);
    // The second one does not exist. What happened before it is true and stays.
    await expect(workspace.remove([{ kind: 'resource', id: 'ball' }, { kind: 'resource', id: 'nothing' }])).rejects.toMatchObject({ code: 'not-found' });
    expect(workspace.library.resources().map(({ id }) => id)).toEqual(['kite']);
    await workspace.restore('resource', 'ball', 1);
    expect(workspace.library.resource('ball')).toMatchObject({ version: 2 });
  });

  it('cleans files before they leave the computer, and says what it took out', async () => {
    const workspace = await openWorkspace();
    const send = vi.spyOn(workspace.backend, 'uploadFile');
    const { file, removed } = await workspace.upload(text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 6"><script>alert(1)</script><circle r="3"/></svg>'), 'Sun.svg');
    expect(file).toMatchObject({ mime: 'image/svg+xml', name: 'Sun.svg' });
    expect(removed.length).toBeGreaterThan(0);
    expect(new TextDecoder().decode(send.mock.calls[0][0])).not.toContain('script');
    await expect(workspace.upload(text('MZ this is a program'), 'photo.png')).rejects.toMatchObject({ code: 'invalid' });
    expect(send).toHaveBeenCalledOnce();
  });

  it('works with a broken entry in the catalogue instead of showing nothing', async () => {
    const workspace = await openWorkspace();
    await workspace.save({ kind: 'category', id: 'toys', data: { id: 'toys' } as never, status: 'draft', inCore: true, baseVersion: null });
    expect(workspace.library.catalog.categories.map(({ id }) => id)).toEqual(['toys']);
  });
});

describe('where something is used', () => {
  it('finds games, packs and pictures that mention it, and not the thing itself', async () => {
    const pack = { id: 'farm', name: words('Farm'), description: {}, coverId: 'cow', resourceIds: ['cow', 'milk'], activityIds: ['pairs'], sequenceIds: [], missionIds: [] };
    const workspace = await openWorkspace([
      picture('cow', { related: ['milk'] }), picture('milk'), picture('barn'), game('pairs', ['cow', 'milk'], { scene: { backgroundId: 'barn' } }),
      { kind: 'pack', id: 'farm', data: pack, status: 'draft', inCore: false, baseVersion: null } as unknown as SaveInput,
    ]);
    const used = (kind: Parameters<typeof whereUsed>[2], id: string) => whereUsed(workspace.getState(), workspace.engines, kind, id).map((item) => `${item.kind} ${item.id}`).toSorted();
    expect(used('resource', 'cow')).toEqual(['activity pairs', 'pack farm']);
    expect(used('resource', 'milk')).toEqual(['activity pairs', 'pack farm', 'resource cow']);
    expect(used('resource', 'barn')).toEqual(['activity pairs']);
    expect(used('activity', 'pairs')).toEqual(['pack farm']);
    expect(used('category', 'toys')).toEqual(['resource barn', 'resource cow', 'resource milk']);
  });
});

it('calls everything by the name people gave it', () => {
  expect(nameOf('activity', game('pairs', []).data)).toEqual(words('pairs'));
  expect(nameOf('translation', { id: 'home.play', text: { en: 'Play!' } } as never)).toEqual({ en: 'Play!' });
  expect(nameOf('difficulty', { id: 'levels', presets: {} } as never)).toEqual({ en: 'levels' });
});
