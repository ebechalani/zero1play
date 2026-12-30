// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { act } from '@testing-library/react';
import { openWorkspace, show } from '../../test-kit.tsx';
import { useLevels, type LevelsDraft } from './useLevels.ts';

/** The hook as the page sees it. */
async function open() {
  const workspace = await openWorkspace();
  const page = {} as { levels: LevelsDraft };
  function Page() {
    page.levels = useLevels();
    return null;
  }
  show(<Page />, workspace);
  const saved = () => workspace.item('difficulty', 'presets');
  return { workspace, page, saved };
}

it('makes the item with the first change, and keeps only what differs', async () => {
  const { page, saved } = await open();
  expect(page.levels.isDirty).toBe(false);
  act(() => page.levels.change('memory', { 1: { pairs: 4 } }));
  expect(page.levels.isDirty).toBe(true);
  await act(() => page.levels.save());
  expect(saved()).toMatchObject({ status: 'published', data: { presets: { memory: { 1: { pairs: 4 } } } } });
  expect(page.levels.isDirty).toBe(false);

  act(() => page.levels.change('memory', {}));
  await act(() => page.levels.save());
  expect(saved()?.data.presets).toEqual({});
});

it('does not write over the games that somebody else has changed', async () => {
  const { workspace, page, saved } = await open();
  act(() => page.levels.change('memory', { 1: { pairs: 4 } }));
  await act(() => page.levels.save());
  act(() => page.levels.change('memory', { 1: { pairs: 5 } }));
  // Another window saves meanwhile, and this one does not know it yet.
  await workspace.backend.saveMany([{ kind: 'difficulty', id: 'presets', data: { id: 'presets', presets: { memory: { 1: { pairs: 2 } }, sorting: { 2: { count: 3 } } } }, status: 'published', inCore: true, baseVersion: 1 }]);
  await act(() => page.levels.save());
  expect(saved()?.data.presets).toEqual({ memory: { 1: { pairs: 5 } }, sorting: { 2: { count: 3 } } });
});
