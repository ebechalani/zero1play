import { describe, expect, it } from 'vitest';
import type { AuditEntry, PublishedRelease } from '@zero1/core';
import { openWorkspace, picture } from '../../test-kit.tsx';
import { isKnown } from './news.ts';

const entry = (action: AuditEntry['action'], itemId?: string, detail?: string): AuditEntry => ({ id: '', at: '', who: 'Wissam', action, kind: itemId && 'resource', itemId, detail });

describe('news from the other administrator', () => {
  it('are found in the log, without loading the library', async () => {
    const workspace = await openWorkspace([picture('sun'), picture('moon')]);
    await workspace.save({ ...picture('sun'), baseVersion: 1 });
    const state = { ...workspace.getState(), releases: [{ release: 3 } as PublishedRelease] };
    const known = (...entries: AuditEntry[]) => isKnown(entries, state);

    expect(known()).toBe(true);
    expect(known(entry('update', 'sun', 'version 2'), entry('sign-in'), entry('publish', undefined, 'release 3'), entry('create', 'moon', 'version 1'))).toBe(true);
    expect(known(entry('update', 'sun', 'version 2'), entry('update', 'moon', 'version 2'))).toBe(false);
    expect(known(entry('create', 'cow', 'version 1'))).toBe(false);
    expect(known(entry('restore-release', undefined, 'release 4 from 1'))).toBe(false);
  });

  it('only the newest entry about an item counts', async () => {
    const state = (await openWorkspace([picture('sun')])).getState();
    expect(isKnown([entry('remove', 'sun')], state)).toBe(false);
    expect(isKnown([entry('restore', 'sun', 'version 1'), entry('remove', 'sun')], state)).toBe(true);
    expect(isKnown([entry('remove', 'cow'), entry('update', 'cow', 'version 4')], state)).toBe(true);
  });
});
