import { expect, it } from 'vitest';
import type { SaveInput } from '@zero1/core';
import { game, openWorkspace, picture } from '../../test-kit.tsx';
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
