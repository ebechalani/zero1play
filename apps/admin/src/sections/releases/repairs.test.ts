import { describe, expect, it } from 'vitest';
import { composePacks, type AdminItem, type ItemKind, type SaveInput } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { game, openWorkspace, picture, words } from '../../test-kit.tsx';
import type { DeletedItem } from './deleted.ts';
import { describeTroubles, type Trouble } from './repairs.ts';

/** Everything has a drawing of its own: in a game, one drawing with two names counts once. */
const drawingOf = (id: string) => ({ hash: Buffer.from(id).toString('hex').padEnd(64, '0'), mime: 'image/svg+xml', bytes: 100, name: 'drawing.svg' });
const drawn = (id: string, more: object = {}) => picture(id, { image: drawingOf(id), ...more });
const ready = (input: SaveInput): SaveInput => ({ ...input, status: 'published' });
const other = (kind: ItemKind, id: string, data: object): SaveInput => ({ kind, id, data: { id, ...data }, status: 'published', inCore: true, baseVersion: null }) as unknown as SaveInput;
const TIME = '2026-01-01T00:00:00.000Z';
const lesson = (id: string, ...games: string[]) => other('sequence', id, { schema: 1, version: 1, title: words(id), steps: games.map((activityId) => ({ activityId })), createdAt: TIME, updatedAt: TIME });

/** What the real rules of publishing say about these things, sorted by cause. */
async function troublesOf(inputs: SaveInput[], removed: DeletedItem[] = []): Promise<Trouble[]> {
  const workspace = await openWorkspace(inputs);
  const items = [...workspace.getState().items.values()].flatMap((ofKind) => [...ofKind.values()]);
  return describeTroubles(composePacks({ items, engines: ENGINES }).problems, workspace.getState(), ENGINES, removed);
}
const ids = (items: readonly AdminItem[]) => items.map(({ id }) => id).toSorted();

describe('the troubles of a release', () => {
  it('are told by their cause: one draft that three games need is one trouble', async () => {
    const troubles = await troublesOf([drawn('sun'), ready(drawn('moon')), ...['a', 'b', 'c'].map((id) => ready(game(id, ['sun', 'moon'])))]);
    expect(troubles).toHaveLength(1);
    expect(troubles[0]).toMatchObject({ type: 'draft', level: 'error', item: { id: 'sun' }, drafts: [{ id: 'sun' }] });
    expect(ids(troubles[0].users)).toEqual(['a', 'b', 'c']);
  });

  it('know what was deleted, and what it was called', async () => {
    const was = { kind: 'resource' as const, id: 'sun', name: 'warm sun', removedAt: '2026-05-01T10:00:00.000Z' };
    const troubles = await troublesOf([ready(drawn('moon')), ready(game('pairs', ['sun', 'moon']))], [was]);
    expect(troubles).toMatchObject([{ type: 'deleted', level: 'error', was, users: [{ id: 'pairs' }] }]);
  });

  it('leave it to the check when nobody knows the missing thing', async () => {
    const troubles = await troublesOf([ready(drawn('moon')), drawn('sun'), ready(game('pairs', ['nothing', 'moon', 'sun']))]);
    expect(troubles.map(({ type }) => type).toSorted()).toEqual(['draft', 'other']);
    const unknown = troubles.find((trouble) => trouble.type === 'other')!;
    expect(unknown).toMatchObject({ level: 'error', item: { id: 'pairs' } });
    expect(unknown.messages).toHaveLength(1);
    expect(unknown.messages[0].en).toContain('nothing');
  });

  it('take along the drafts that a draft needs itself', async () => {
    const troubles = await troublesOf([ready(drawn('moon')), ready(drawn('star')), drawn('sun'), game('pairs', ['sun', 'moon']), ready(game('fine', ['moon', 'star'])), ready(lesson('morning', 'fine', 'pairs'))]);
    expect(troubles).toMatchObject([{ type: 'draft', level: 'warning', item: { id: 'pairs' }, drafts: [{ id: 'pairs' }, { id: 'sun' }], users: [{ id: 'morning' }] }]);
  });

  it('let a lesson wait for the picture that its game waits for', async () => {
    const troubles = await troublesOf([ready(drawn('moon')), drawn('sun'), ready(game('pairs', ['sun', 'moon'])), ready(lesson('morning', 'pairs'))]);
    expect(troubles).toHaveLength(1);
    expect(troubles[0]).toMatchObject({ type: 'draft', level: 'error', item: { id: 'sun' } });
    expect(ids(troubles[0].users)).toEqual(['morning', 'pairs']);
  });

  it('let a broken lesson speak for itself, whatever it needs', async () => {
    const broken = lesson('morning', 'pairs');
    const troubles = await troublesOf([ready(drawn('moon')), ready(drawn('sun')), game('pairs', ['sun', 'moon']), { ...broken, data: { ...broken.data, schema: 9 } } as never]);
    expect(troubles).toMatchObject([{ type: 'other', level: 'error', item: { id: 'morning' }, messages: [{ en: expect.stringContaining('is not valid') }] }]);
  });

  it('name each language once, however many pictures lack a name in it', async () => {
    const troubles = await troublesOf([ready(drawn('sun', { name: { en: 'sun' } })), ready(drawn('moon', { name: { en: 'moon', ar: 'قَمَر' } })), ready(drawn('star'))]);
    expect(troubles.map((trouble) => trouble.type === 'nameless' && [trouble.lang, trouble.level, ids(trouble.users)])).toEqual([
      ['fr', 'warning', ['moon', 'sun']],
      ['ar', 'warning', ['sun']],
    ]);
  });

  it('find who uses a file that is missing', async () => {
    const workspace = await openWorkspace([ready(drawn('sun')), ready(picture('moon'))]);
    const message = { en: 'The file "drawing.svg" is missing. Upload it again.' };
    expect(describeTroubles([{ level: 'error', message }], workspace.getState(), ENGINES, [])).toMatchObject([{ type: 'other', item: { id: 'sun' }, messages: [message], users: [] }]);
  });
});
