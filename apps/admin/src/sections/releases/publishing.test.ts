import { describe, expect, it, vi } from 'vitest';
import { AdminError, type PublishedRelease, type ReleasePreview } from '@zero1/core';
import { openWorkspace, picture } from '../../test-kit.tsx';
import { lookAgain, publishAgain, publishNext, type PublishingOptions, type Step } from './publishing.ts';

const WORDS = { title: { en: 'Hello' }, notes: {} };
const seen: ReleasePreview = { nextRelease: 5, changes: [{ kind: 'resource', added: ['sun'], changed: [], removed: [] }], packs: [], problems: [] };
const release = (number: number, publishedBy = 'Eddy') => ({ release: number, publishedBy, restoredFrom: null }) as PublishedRelease;
const offline = () => new AdminError('offline', 'gone');

/** A server that knows these releases, and an app that sees the release number `live`. */
async function server({ releases = [release(4)], live = 5 as number | null, now = seen } = {}) {
  const workspace = await openWorkspace([picture('sun')]);
  const state = { releases };
  const backend = Object.assign(workspace.backend, {
    previewRelease: vi.fn(async () => now),
    releases: vi.fn(async () => state.releases),
    publish: vi.fn(async () => (state.releases = [release(5), ...state.releases])[0]),
    restoreRelease: vi.fn(async (from: number) => (state.releases = [{ ...release(5), restoredFrom: from }, ...state.releases])[0]),
  });
  await workspace.loadReleases();
  const steps: Step[] = [];
  const asked: string[] = [];
  const options: PublishingOptions = {
    who: 'Eddy',
    onStep: (step) => steps.push(step),
    wait: async () => {},
    fetch: (async (address: string) => {
      asked.push(address);
      if (live === null) throw new TypeError('no connection');
      return new Response(JSON.stringify({ release: live }));
    }) as typeof fetch,
  };
  return { workspace, backend, state, steps, asked, options };
}

describe('publishing', () => {
  it('says that it is out when the apps really get it', async () => {
    const { workspace, backend, steps, asked, options } = await server();
    expect(await publishNext(workspace, seen, WORDS, options)).toMatchObject({ type: 'published', release: { release: 5 }, isLive: true });
    expect(backend.publish).toHaveBeenCalledWith(WORDS);
    expect(steps).toEqual(['checking', 'publishing', 'arriving']);
    expect(asked).toEqual(['http://content.test/channels/stable.json']);
    expect(workspace.getState().releases[0].release).toBe(5);
  });

  it('does not promise what it could not see', async () => {
    const late = await server({ live: 4 });
    expect(await publishNext(late.workspace, seen, WORDS, late.options)).toMatchObject({ type: 'published', isLive: false });
    const blind = await server({ live: null });
    expect(await publishNext(blind.workspace, seen, WORDS, blind.options)).toMatchObject({ type: 'published', isLive: null });
  });

  it('stops when something was saved that this person has not seen, and says by whom', async () => {
    const { workspace, backend, options } = await server({ now: { ...seen, changes: [{ ...seen.changes[0], added: ['sun', 'moon'] }] } });
    const all = await backend.listAll();
    backend.listAll = async () => [...all, { ...all[0], id: 'moon', updatedBy: 'Wissam' }];
    expect(await publishNext(workspace, seen, WORDS, options)).toEqual({ type: 'changed', by: ['Wissam'] });
    expect(backend.publish).not.toHaveBeenCalled();
    expect(workspace.item('resource', 'moon')).toBeDefined();
  });

  it('knows when somebody else was faster', async () => {
    const before = await server({ releases: [release(5, 'Wissam'), release(4)], now: { ...seen, nextRelease: 6, changes: [] } });
    expect(await publishNext(before.workspace, seen, WORDS, before.options)).toMatchObject({ type: 'overtaken', release: { publishedBy: 'Wissam' } });
    const during = await server();
    during.backend.publish.mockImplementation(async () => {
      during.state.releases = [release(5, 'Wissam'), release(4)];
      throw new AdminError('busy', 'taken');
    });
    expect(await publishNext(during.workspace, seen, WORDS, during.options)).toMatchObject({ type: 'overtaken', release: { release: 5 } });
  });

  it('finds the release when only the answer was lost', async () => {
    const { workspace, backend, state, options } = await server();
    backend.publish.mockImplementation(async () => {
      state.releases = [release(5), release(4)];
      throw offline();
    });
    expect(await publishNext(workspace, seen, WORDS, options)).toMatchObject({ type: 'published', release: { release: 5 }, isLive: true });
  });

  it('tells a failure from an unknown end', async () => {
    const lost = await server();
    lost.backend.publish.mockRejectedValue(offline());
    expect(await publishNext(lost.workspace, seen, WORDS, lost.options)).toMatchObject({ type: 'failed', error: { code: 'offline' } });
    const dark = await server();
    dark.backend.publish.mockRejectedValue(offline());
    dark.backend.releases.mockRejectedValue(offline());
    expect(await publishNext(dark.workspace, seen, WORDS, dark.options)).toMatchObject({ type: 'unknown' });
    const refused = await server();
    refused.backend.publish.mockRejectedValue(new AdminError('invalid', 'not ready'));
    refused.backend.releases.mockClear();
    expect(await publishNext(refused.workspace, seen, WORDS, refused.options)).toMatchObject({ type: 'failed', error: { code: 'invalid' } });
    expect(refused.backend.releases).not.toHaveBeenCalled();
  });

  it('can be asked later how it ended', async () => {
    const { workspace, backend, state, options } = await server();
    backend.releases.mockRejectedValueOnce(offline());
    await expect(lookAgain(workspace, 5, options)).rejects.toMatchObject({ code: 'offline' });
    expect(await lookAgain(workspace, 5, options)).toEqual({ type: 'failed', error: null });
    state.releases = [release(5, 'Wissam'), release(4)];
    expect(await lookAgain(workspace, 5, options)).toMatchObject({ type: 'overtaken', release: { release: 5 } });
    // Somebody else has published since then. This person's own release is still the answer.
    state.releases = [release(6, 'Wissam'), release(5), release(4)];
    expect(await lookAgain(workspace, 5, options)).toMatchObject({ type: 'published', release: { release: 5 }, isLive: true });
  });

  it('sends an earlier release out again', async () => {
    const { workspace, backend, options } = await server();
    expect(await publishAgain(workspace, 2, options)).toMatchObject({ type: 'published', release: { release: 5, restoredFrom: 2 } });
    expect(backend.restoreRelease).toHaveBeenCalledWith(2);
  });
});
