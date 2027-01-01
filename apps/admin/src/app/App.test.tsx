// @vitest-environment happy-dom
import { act, cleanup, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { zCollection, type ReleasePreview, type SaveInput } from '@zero1/core';
import { createMemoryBackend, picture, words } from '../test-kit.tsx';
import { App } from './App.tsx';

configure({ asyncUtilTimeout: 12_000, defaultHidden: true });

const colours: SaveInput = { kind: 'collection', id: 'colours', data: zCollection.parse({ id: 'colours', name: words('Colours'), resourceIds: [] }), status: 'draft', inCore: true, baseVersion: null };
const NOTHING: ReleasePreview = { nextRelease: 2, changes: [], packs: [], problems: [] };
const ONE_CHANGE: ReleasePreview = { ...NOTHING, changes: [{ kind: 'collection', added: ['colours'], changed: [], removed: [] }] };

/** The whole portal, signed in, with a server in memory. */
async function openPortal(path: string, next: ReleasePreview) {
  location.hash = path;
  const backend = createMemoryBackend();
  await backend.saveMany([colours, picture('ball')]);
  render(<App backend={{ ...backend, previewRelease: async () => next }} />);
}
/** The link itself: when its text is clicked, the simulated browser follows it before the page can say no. */
const publishLink = async () => (await screen.findByText('Publish', { selector: 'a, a *' })).closest('a')!;

describe('the portal', () => {
  // Every page is a download of its own. The first one takes longest.
  beforeAll(() => Promise.all([import('../sections/collections/Collection.tsx'), import('../sections/collections/Collections.tsx'), import('../sections/releases/Releases.tsx')]), 60_000);
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    location.hash = '';
  });

  it('asks before unsaved work is lost, whatever link is followed', async () => {
    await openPortal('/collections/colours', ONE_CHANGE);
    const [name] = (await screen.findAllByDisplayValue('Colours')) as HTMLInputElement[];
    fireEvent.change(name, { target: { value: 'All colours' } });

    const publish = await publishLink();
    fireEvent.click(publish);
    fireEvent.click(await screen.findByText('Stay here'));
    await waitFor(() => expect(screen.queryByText('Leave without saving?')).toBeNull());
    expect(location.hash).toBe('#/collections/colours');
    expect(name.value).toBe('All colours');

    fireEvent.click(publish);
    fireEvent.click(await screen.findByText('Leave'));
    await waitFor(() => expect(location.hash).toBe('#/releases'));
  }, 60_000);

  it('asks about every link, also while an earlier question is still there', async () => {
    await openPortal('/collections/colours', ONE_CHANGE);
    const [name] = await screen.findAllByDisplayValue('Colours');
    fireEvent.change(name, { target: { value: 'All colours' } });
    const publish = await publishLink();
    const games = (await screen.findByText('Activities', { selector: 'a, a *' })).closest('a')!;

    // The next link is followed before the page has drawn the answer.
    fireEvent.click(publish);
    const stay = await screen.findByText('Stay here');
    await act(async () => {
      fireEvent.click(stay);
      await Promise.resolve();
      fireEvent.click(games);
    });
    expect((await screen.findAllByText('Leave without saving?')).length).toBe(1);

    // Another way out than the links, such as the button of the browser, replaces the question.
    fireEvent.click(publish);
    fireEvent.click(await screen.findByText('Leave'));
    await waitFor(() => expect(location.hash).toBe('#/releases'));
  }, 60_000);

  it('takes the keyboard along to the new page', async () => {
    await openPortal('/collections', NOTHING);
    const link = await screen.findByText('Releases', { selector: 'a' });
    link.focus();
    fireEvent.click(link);
    await screen.findByText('Releases', { selector: 'h1' });
    await waitFor(() => expect(document.activeElement?.tagName).toBe('MAIN'));
  }, 60_000);

  it('leaves clicks for a new tab to the browser', async () => {
    await openPortal('/collections/colours', ONE_CHANGE);
    const publish = await publishLink();
    // False when somebody has taken the click away from the browser.
    expect(fireEvent.click(publish, { ctrlKey: true })).toBe(true);
    expect(fireEvent.click(publish)).toBe(false);
  }, 60_000);

  it('says how much is waiting, or that everything is out', async () => {
    await openPortal('/collections', ONE_CHANGE);
    expect(await screen.findByText('1 change waiting')).toBeTruthy();
    cleanup();
    await openPortal('/collections', NOTHING);
    expect(await screen.findByText('Everything is published')).toBeTruthy();
  }, 60_000);

  it('does not leave a page blank whose files do not arrive, and loads it when they do', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.doMock('../sections/themes/Themes.tsx', () => {
      throw new Error('There is no connection');
    });
    await openPortal('/themes', NOTHING);
    await screen.findByText('This page could not be loaded');
    vi.doUnmock('../sections/themes/Themes.tsx');
    fireEvent.click(await screen.findByText('Try again'));
    await screen.findByText('No themes yet');
  }, 60_000);

  it('says who made Zero1 Play, before and after signing in', async () => {
    const CREDIT = 'Created by Eddy Bachaalany for Zero1 Education';
    await openPortal('/collections', NOTHING);
    await screen.findByText(CREDIT);
    cleanup();
    render(<App backend={{ ...createMemoryBackend(), currentUser: async () => null }} />);
    await screen.findByText(CREDIT);
    await screen.findByLabelText('Password');
  });

  it('opens content that an older version of the portal has saved', async () => {
    const backend = createMemoryBackend();
    // Collections did not always have a colour or a season.
    await backend.saveMany([{ ...colours, data: { id: 'colours', name: words('Colours'), resourceIds: [] } as never }]);
    location.hash = '/collections/colours';
    render(<App backend={{ ...backend, previewRelease: async () => NOTHING }} />);
    expect((await screen.findAllByDisplayValue('Colours')).length).toBeGreaterThan(0);
    expect(screen.queryByText(/went wrong|knot/)).toBeNull();
  }, 60_000);
});
