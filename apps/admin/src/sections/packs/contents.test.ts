import { describe, expect, it } from 'vitest';
import { zPackItem, type AdminItem, type ItemKind, type SaveInput } from '@zero1/core';
import { game, openWorkspace, picture, words } from '../../test-kit.tsx';
import { alongside, homeless, inOrder } from './contents.ts';

const TIME = '2026-01-01T00:00:00.000Z';
const only = (input: SaveInput): SaveInput => ({ ...input, status: 'published', inCore: false });
const other = (kind: ItemKind, id: string, data: object, status = 'published') => ({ kind, id, data: { id, ...data }, status, inCore: false, baseVersion: null }) as unknown as SaveInput;
const lesson = (id: string, ...games: string[]) => other('sequence', id, { schema: 1, version: 1, title: words(id), steps: games.map((activityId) => ({ activityId })), createdAt: TIME, updatedAt: TIME });
const box = (id: string, more: object) => zPackItem.parse({ id, name: words(id), description: {}, ...more });
const pack = (id: string, more: object, status = 'published') => other('pack', id, box(id, more), status);
const pictures = [picture('sun'), picture('moon')];
const play = (id: string) => only(game(id, ['sun', 'moon']));
const lost = async (...inputs: SaveInput[]) => homeless((await openWorkspace([...pictures, ...inputs])).getState()).map(({ id }) => id).toSorted();

describe('things that are ready and reach nobody', () => {
  it('are in no pack that is ready', async () => {
    expect(await lost(play('a'), play('b'), lesson('l', 'a'))).toEqual(['a', 'b', 'l']);
    expect(await lost(play('a'), play('b'), lesson('l', 'a'), pack('box', { sequenceIds: ['l'] }))).toEqual(['b']);
    expect(await lost(play('a'), pack('box', { activityIds: ['a'] }, 'draft'))).toEqual(['a']);
  });
  it('are not those for everybody, nor drafts', async () => {
    expect(await lost({ ...play('a'), inCore: true }, game('b', ['sun', 'moon'], {}))).toEqual([]);
  });
});

it('tells what comes along with the things that were chosen', () => {
  const chosen = box('box', { activityIds: ['a'], resourceIds: ['sun'] });
  const content = { activityIds: ['a', 'b'], resourceIds: ['moon', 'sun'], sequenceIds: ['l'], missionIds: [], cover: null, bytes: 0, newBytes: 0, problems: [] };
  expect(alongside(chosen, content)).toEqual({ activityIds: ['b'], resourceIds: ['moon'] });
});

it('keeps the packs in the order of the administrators', () => {
  const one = (id: string, order: number) => ({ id, data: { order } }) as unknown as AdminItem<'pack'>;
  expect(inOrder([one('c', 2), one('b', 0), one('a', 0)]).map(({ id }) => id)).toEqual(['a', 'b', 'c']);
});
