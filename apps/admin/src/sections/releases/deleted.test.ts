import { describe, expect, it } from 'vitest';
import type { AdminBackend, AuditEntry } from '@zero1/core';
import { openWorkspace, picture, words } from '../../test-kit.tsx';
import { bringBack, keyOfDeleted, lastVersionsOf, listDeleted, type DeletedItem } from './deleted.ts';

const sun: DeletedItem = { kind: 'resource', id: 'sun', name: 'sun', removedAt: '2026-05-01T10:05:00.000Z' };
const entry = (who: string, action: AuditEntry['action'], itemId: string): AuditEntry => ({ id: `${who}${action}${itemId}`, at: '', who, action, kind: 'resource', itemId });

describe('deleted things', () => {
  it('know who deleted them last, if the log reaches back that far', async () => {
    const backend = {
      removed: async () => [sun, { ...sun, id: 'moon' }],
      audit: async () => [entry('Wissam', 'remove', 'sun'), entry('Eddy', 'restore', 'sun'), entry('Eddy', 'remove', 'sun'), entry('Eddy', 'update', 'moon')],
    } as unknown as AdminBackend;
    expect((await listDeleted(backend)).map(({ id, who }) => [id, who])).toEqual([['sun', 'Wissam'], ['moon', undefined]]);
  });

  it('come back as they were', async () => {
    const workspace = await openWorkspace([picture('sun')]);
    await workspace.save({ ...picture('sun', { name: words('warm sun') }), baseVersion: 1 });
    await workspace.remove([sun]);
    expect((await bringBack(workspace, sun)).data).toMatchObject({ id: 'sun', name: { en: 'warm sun' } });
    expect(workspace.item('resource', 'sun')?.version).toBe(3);
  });

  it('show how they looked, and the server is asked only once', async () => {
    const { backend } = await openWorkspace([picture('sun')]);
    let questions = 0;
    const versions = lastVersionsOf({ ...backend, history: (...of) => (questions++, backend.history(...of)) });
    versions.ask(sun);
    versions.ask({ ...sun });
    await expect.poll(() => versions.getState().get(keyOfDeleted(sun))?.data).toMatchObject({ id: 'sun', name: { ar: 'sun' } });
    expect(questions).toBe(1);
  });
});
