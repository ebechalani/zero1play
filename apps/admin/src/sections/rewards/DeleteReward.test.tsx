// @vitest-environment happy-dom
import { act, cleanup, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { zReward, type SaveInput } from '@zero1/core';
import { openWorkspace, show, words } from '../../test-kit.tsx';
import { DeleteReward } from './DeleteReward.tsx';

afterEach(cleanup);

it('deletes once, however often somebody presses', async () => {
  const data = zReward.parse({ id: 'crown', name: words('Crown'), description: words('Shiny'), type: 'accessory', rule: { kind: 'stars', count: 3 } });
  const workspace = await openWorkspace([{ kind: 'reward', id: 'crown', data, status: 'published', inCore: true, baseVersion: null } as SaveInput]);
  let answer = () => {};
  const remove = vi.spyOn(workspace.backend, 'remove').mockImplementation(() => new Promise((resolve) => (answer = resolve)));
  const onDone = vi.fn();
  show(<DeleteReward open item={workspace.item('reward', 'crown')!} onClose={() => {}} onDone={onDone} />, workspace);
  const button = screen.getByRole('button', { name: 'Delete it anyway' });
  act(() => button.click());
  act(() => button.click());
  expect(button.getAttribute('aria-busy')).toBe('true');
  await act(async () => answer());
  expect(remove).toHaveBeenCalledOnce();
  expect(onDone).toHaveBeenCalledOnce();
});
