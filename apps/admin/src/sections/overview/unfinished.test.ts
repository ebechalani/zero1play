import { expect, it } from 'vitest';
import { zReward, type SaveInput } from '@zero1/core';
import { game, openWorkspace, picture, words } from '../../test-kit.tsx';
import type { Trouble } from '../releases/repairs.ts';
import { findUnfinished } from './unfinished.ts';

const ready = (input: SaveInput): SaveInput => ({ ...input, status: 'published' });
const VOICE = { hash: 'b'.repeat(64), mime: 'audio/wav', bytes: 100 };

it('lists what is missing, and leaves hidden things in peace', async () => {
  const workspace = await openWorkspace([
    ready(picture('sun', { audio: { en: VOICE, fr: VOICE, ar: VOICE } })),
    ready(picture('moon', { name: { en: 'moon' } })),
    picture('sketch', { name: { fr: 'croquis', en: 'sketch' } }),
    { ...picture('old', { name: {} }), status: 'hidden' },
    ready(picture('meadow', { kind: 'background' })),
    ready(game('pairs', ['sun', 'moon'])),
  ]);
  const pairs = workspace.item('activity', 'pairs')!;
  const troubles: Trouble[] = [
    { type: 'other', level: 'warning', item: pairs, messages: [], users: [] },
    { type: 'draft', level: 'error', item: workspace.item('resource', 'sketch')!, drafts: [], users: [pairs] },
  ];
  const found = findUnfinished(workspace.getState(), troubles).map(({ id, items, of }) => [id, items.map((item) => item.id).toSorted(), of]);
  expect(found).toEqual([
    ['activities', ['pairs'], undefined],
    ['drafts', ['sketch'], undefined],
    ['name-fr', ['moon'], undefined],
    ['name-ar', ['moon', 'sketch'], undefined],
    ['voices', ['moon', 'sketch'], 3],
  ]);
  expect(findUnfinished({ items: new Map() }, [])).toEqual([]);
});

it('names the rewards whose goal is out of reach, for example after their world was deleted', async () => {
  const reward = (id: string, rule: object, more: object = {}): SaveInput => ({
    kind: 'reward', id, status: 'published', inCore: true, baseVersion: null,
    data: zReward.parse({ id, name: words(id), description: {}, type: 'badge', rule, ...more }),
  });
  const workspace = await openWorkspace([
    reward('shell', { kind: 'activities', count: 1, worldId: 'sea' }),
    reward('anchor', { kind: 'activities', count: 1, worldId: 'sea' }, { enabled: false }),
    reward('welcome', { kind: 'welcome' }),
    // Whoever finishes the game gets it, whatever its goal says.
    reward('compass', { kind: 'mastery', count: 1, worldId: 'sea' }),
    ready(game('boats', [], { rewardId: 'compass', worldId: null })),
  ]);
  const found = findUnfinished(workspace.getState(), []);
  expect(found.find(({ id }) => id === 'rewards')?.items.map(({ id }) => id)).toEqual(['shell']);
});
