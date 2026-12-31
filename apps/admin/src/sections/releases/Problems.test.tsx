// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { game, openWorkspace, picture, show } from '../../test-kit.tsx';
import { Problems } from './Problems.tsx';

afterEach(cleanup);

it('makes drafts ready as somebody else has just left them', async () => {
  const workspace = await openWorkspace([picture('sun'), picture('moon'), game('night', ['sun', 'moon'])]);
  const [sun, moon] = ['sun', 'moon'].map((id) => workspace.item('resource', id)!);
  const save = (item: typeof sun, change: object) =>
    workspace.backend.save({ kind: 'resource', id: item.id, data: { ...item.data, ...change }, status: item.status, inCore: item.inCore, baseVersion: item.version });
  show(<Problems level="error" troubles={[{ type: 'draft', level: 'error', item: sun, drafts: [sun, moon], users: [workspace.item('activity', 'night')!] }]} />, workspace);

  // This window has not heard of it.
  await save(sun, { name: { en: 'The sun' } });
  fireEvent.click(screen.getByRole('button', { name: /ready/i }));
  await waitFor(async () => expect((await workspace.backend.list('resource')).map(({ status, data }) => [status, data.name.en])).toEqual([['published', 'The sun'], ['published', 'moon']]));
});
