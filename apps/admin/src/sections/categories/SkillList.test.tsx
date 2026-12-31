// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { LibraryProvider } from '@zero1/engine-sdk';
import type { SaveInput } from '@zero1/core';
import { game, openWorkspace, show, words } from '../../test-kit.tsx';
import { SkillList } from './SkillList.tsx';

afterEach(cleanup);

const skill = (id: string) => ({ kind: 'skill', id, data: { id, name: words(id), worldId: null }, status: 'published', inCore: true, baseVersion: null }) as SaveInput;

/** One game practises counting, and two games practise nothing yet. */
async function open() {
  const workspace = await openWorkspace([skill('count'), skill('numbers'), game('one', [], { skills: ['count'] }), game('two', []), game('three', [])]);
  show(
    <LibraryProvider library={workspace.library}>
      <SkillList isAdding={false} onAdded={() => {}} />
    </LibraryProvider>,
    workspace,
  );
  return workspace;
}
type Workspace = Awaited<ReturnType<typeof open>>;

/** Meanwhile somebody else says that the other two practise numbers. */
const practise = ({ backend }: Workspace) => backend.saveMany(['two', 'three'].map((id) => ({ ...game(id, [], { skills: ['numbers'] }), baseVersion: 1 })) as SaveInput[]);
const savedSkills = async ({ backend }: Workspace) => (await backend.list('activity')).map(({ data }) => data.skills);

it('joins two skills in every game that practises them by then', async () => {
  const workspace = await open();
  for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box);
  await practise(workspace);
  fireEvent.click(screen.getByRole('button', { name: 'Join into one' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('radio', { name: /^count/ }));
  await act(async () => fireEvent.submit(dialog.querySelector('form')!));
  await waitFor(() => expect(workspace.item('skill', 'numbers')).toBeUndefined());
  expect(await savedSkills(workspace)).toEqual([['count'], ['count'], ['count']]);
});

it('takes a deleted skill off every game that practises it by then', async () => {
  const workspace = await open();
  fireEvent.click(screen.getByRole('button', { name: /^numbers/ }));
  await practise(workspace);
  fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
  const question = (await screen.findByText('Delete “numbers”?')).closest('dialog')!;
  fireEvent.click(within(question).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(workspace.item('skill', 'numbers')).toBeUndefined());
  expect(await savedSkills(workspace)).toEqual([['count'], [], []]);
});
