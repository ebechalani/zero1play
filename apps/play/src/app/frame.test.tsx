// @vitest-environment happy-dom
// What surrounds the screens: the teacher's code, news, and files from outside.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CORE_PACK_ID, zCatalog, type Activity, type PackDraft } from '@zero1/core';
import { createPin, type Zero1App } from '@zero1/runtime';
import { pack } from '../../../../packages/core/src/content/test-kit.ts';
import { ANIMALS, button, CATALOG, createWorld, farm, game, heading, openApp, PATIENT, toast } from '../test-kit.tsx';

beforeEach(() => {
  for (const kind of ['warn', 'error'] as const) vi.spyOn(console, kind).mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const tap = (digits: string) => {
  for (const digit of digits) fireEvent.click(screen.getByRole('button', { name: digit }));
};
const type = (digits: string) => {
  for (const digit of digits) fireEvent.keyDown(window, { key: digit });
};

describe('the code of the teacher', () => {
  it('keeps children out of the teacher tools, and out of nothing else', async () => {
    const { go } = await openApp('/activities', { settings: { pin: await createPin('4821') } });
    await heading('For grown-ups');
    expect(screen.queryByText('My activities')).toBeNull();
    tap('1111');
    await toast(/That is not the code/);
    // Arabic digits are the same digits.
    type('٤٨٢١');
    await heading('My activities');
    go('/worlds');
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'My activities' })).toBeNull(), PATIENT);
    expect(screen.queryByText('For grown-ups')).toBeNull();
  }, 60_000);

  it('makes people wait who keep guessing', async () => {
    await openApp('/activities', { settings: { pin: await createPin('4821') } });
    await heading('For grown-ups');
    for (let round = 1; round <= 4; round++) {
      tap('0000');
      await waitFor(() => expect(screen.getByRole('img', { name: '0 of 4 digits entered' })).toBeTruthy(), PATIENT);
      await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(round < 4 ? /not the code/ : /Please wait \d+ seconds/), PATIENT);
    }
    type('4821');
    expect(screen.getByRole('heading', { name: 'For grown-ups' })).toBeTruthy();
    expect((screen.getByRole('button', { name: '4' }) as HTMLButtonElement).disabled).toBe(true);
  }, 60_000);

  it('can be removed by somebody who knows the times tables', async () => {
    const { app } = await openApp('/activities', { settings: { pin: await createPin('4821') } });
    fireEvent.click(await button('I forgot the code'));
    const [, a, b] = /(\d+) × (\d+)/.exec((await toast(/How much is/)).textContent!)!;
    const answer = screen.getByLabelText('Answer');
    fireEvent.change(answer, { target: { value: '1' } });
    fireEvent.submit(answer.closest('form')!);
    await toast(/That is not right/);
    expect(app.settings.getState().pin).not.toBeNull();
    const [, c, d] = /(\d+) × (\d+)/.exec(screen.getByText(/How much is/).textContent!)!;
    expect([a, b, c, d].every(Boolean)).toBe(true);
    fireEvent.change(screen.getByLabelText('Answer'), { target: { value: String(Number(c) * Number(d)) } });
    fireEvent.submit(screen.getByLabelText('Answer').closest('form')!);
    await heading('My activities');
    expect(app.settings.getState().pin).toBeNull();
  }, 60_000);
});

describe('news', () => {
  const inWorld = (id: string, worldId: string | null = 'meadow') => game(id, ANIMALS, { worldId, title: { en: `The game ${id}` } });
  const catalog = zCatalog.parse({ ...CATALOG, worlds: [{ id: 'meadow', name: { en: 'Meadow' }, tagline: {}, palette: { primary: '#22c55e', secondary: '#facc15', accent: '#2563eb' }, backgroundId: 'bg-meadow', order: 1 }] });
  const collection = (games: Activity[], changes: Partial<PackDraft> = {}) => farm(ANIMALS, { activities: [game('farm'), ...games], catalog, ...changes });
  const card = (name: string) => screen.findByRole('complementary', { name }, PATIENT);
  /** The library was seen once, and what is in it is remembered. */
  const firstLook = async (app: Zero1App) => {
    await app.checkContent();
    await waitFor(async () => expect(await app.storage.kv.get('news-known')).toBeDefined(), PATIENT);
  };
  /** Everything that could still say something has had the time to do so. A game that is being left still speaks. */
  const staysSilent = async (app: Zero1App) => {
    await waitFor(() => expect(app.content.getState().job).toBeNull(), PATIENT);
    await waitFor(() => expect(document.querySelector('.zp')).toBeNull(), PATIENT);
    await new Promise((done) => setTimeout(done, 150));
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.queryByText(/adventures/)).toBeNull();
  };

  it('asks in an installed app, downloads, and says when it is there', async () => {
    const world = await createWorld();
    const { app } = await openApp('/browse', { computer: world.computer({ installed: true }) });
    await world.server.publish([await farm([...ANIMALS, 'goat'])]);
    await app.content.check();
    await card('New adventures are available!');
    expect(app.library.resource('goat')).toBeUndefined();
    fireEvent.click(await button(/^Download now/));
    await toast('New adventures have arrived!');
    // Only a picture has come. Whoever makes games is glad about it.
    await toast('1 new picture for your own games');
    expect(app.library.resource('goat')).toBeDefined();
    expect(screen.queryByText('New adventures are available!')).toBeNull();
  }, 60_000);

  it('waits with its news until a game is over', async () => {
    const world = await createWorld();
    const { app, go } = await openApp('/browse', { computer: world.computer({ installed: true }), prepare: (app) => app.workshop.save(game('my-game', ANIMALS)) });
    await world.server.publish([await farm([...ANIMALS, 'goat'])]);
    await app.content.check();
    // The download goes on only when the game is there. Otherwise it is over first on a slow computer.
    let goOn = () => {};
    const isPlaying = new Promise<void>((done) => (goOn = done));
    world.server.trouble = () => isPlaying.then(() => undefined);
    fireEvent.click(await button(/^Download now/));
    go('/play/my-game');
    await waitFor(() => expect(document.querySelector('.zp')).not.toBeNull(), PATIENT);
    goOn();
    await waitFor(() => expect(app.library.resource('goat')).toBeDefined(), PATIENT);
    await waitFor(() => expect(app.content.getState().job).toBeNull(), PATIENT);
    expect(screen.queryByText('New adventures have arrived!')).toBeNull();
    // A short message covers no island.
    go('/worlds');
    await toast('New adventures have arrived!');
  }, 60_000);

  it('leaves people alone who say "later"', async () => {
    const world = await createWorld();
    const { app } = await openApp('/browse', { computer: world.computer({ installed: true }) });
    await world.server.publish([await farm([...ANIMALS, 'goat'])]);
    await app.content.check();
    await card('New adventures are available!');
    fireEvent.click((await screen.findAllByRole('button', { name: 'Later' }))[0]);
    expect(screen.queryByText('New adventures are available!')).toBeNull();
    expect(app.content.getState().installed.find(({ id }) => id === CORE_PACK_ID)?.release).not.toBe(app.content.getState().offer!.release);
    expect(app.library.resource('goat')).toBeUndefined();
  }, 60_000);

  it('leads to a new game, and does not cover the map with it', async () => {
    const world = await createWorld([await collection([])]);
    const { app, go } = await openApp('/worlds', { computer: world.computer() });
    await firstLook(app);
    await world.server.publish([await collection([inWorld('boats')])]);
    await app.checkContent();
    await waitFor(() => expect(app.library.activity('boats')).toBeDefined(), PATIENT);
    await staysSilent(app);
    go('/browse');
    const news = await card('New adventures have arrived!');
    expect(news.textContent).toContain('The game boats');
    expect(news.textContent).toContain('Meadow');
    fireEvent.click(within(news).getByRole('button', { name: 'Let us play!' }));
    // Whoever leaves before the game is there would see it for a moment, and it speaks as well.
    await waitFor(() => expect(document.querySelector('.zp')).not.toBeNull(), PATIENT);
    expect(location.hash).toBe('#/play/boats');
    go('/browse');
    await staysSilent(app);
  }, 60_000);

  it('tells about games that came with a new version of an app without a library', async () => {
    const world = await createWorld([await collection([inWorld('kites')])]);
    const computer = world.computer({ installed: true, allInside: true, contentUrl: '', trustedKeys: {} });
    const { app } = await openApp('/browse', { computer });
    await waitFor(async () => expect(await app.storage.kv.get('news-known')).toMatchObject({ offered: [] }), PATIENT);
    await staysSilent(app);

    // In a pack that was there, and in one that nobody has asked for.
    const sea = await pack('sea', ['fish'], { activities: [game('whales', ANIMALS, { title: { en: 'The game whales' } })] });
    computer.starter = await world.server.publish([await collection([inWorld('kites'), inWorld('boats')]), sea]);
    await openApp('/browse', { computer });
    const news = await card('New adventures have arrived!');
    expect(within(news).getByRole('button', { name: 'The game boats' })).toBeTruthy();
    // One pack after the other is put in, so its game may come a moment later.
    fireEvent.click(await button('The game whales', news));
    await waitFor(() => expect(location.hash).toBe('#/play/whales'), PATIENT);
    await staysSilent((await openApp('/browse', { computer })).app);
  }, 60_000);

  it('leads to the island of several new games, and each picture to its own game', async () => {
    const world = await createWorld([await collection([])]);
    const computer = world.computer();
    const { app } = await openApp('/browse', { computer });
    await firstLook(app);
    await world.server.publish([await collection([inWorld('boats'), inWorld('kites')])]);
    await app.checkContent();
    await card('New adventures have arrived!');

    // Nobody has looked at it yet, so it is still news tomorrow.
    await openApp('/browse', { computer });
    let news = await card('New adventures have arrived!');
    fireEvent.click(within(news).getByRole('button', { name: 'See what is new' }));
    await waitFor(() => expect(location.hash).toBe('#/worlds/meadow'), PATIENT);

    const again = await openApp('/browse', { computer });
    await staysSilent(again.app);
    await world.server.publish([await collection([inWorld('boats'), inWorld('kites'), inWorld('trains', null), inWorld('planes')])]);
    await again.app.checkContent();
    news = await card('New adventures have arrived!');
    fireEvent.click(within(news).getByRole('button', { name: 'The game planes' }));
    await waitFor(() => expect(location.hash).toBe('#/play/planes'), PATIENT);
  }, 60_000);

  it('says nothing when a word was corrected or something was taken back', async () => {
    const world = await createWorld([await collection([inWorld('boats'), inWorld('kites')])]);
    const { app } = await openApp('/browse', { computer: world.computer() });
    await firstLook(app);
    await world.server.publish([await collection([{ ...inWorld('boats'), title: { en: 'All the boats' } }])]);
    await app.checkContent();
    await waitFor(() => expect(app.library.activity('boats')?.title.en).toBe('All the boats'), PATIENT);
    expect(app.library.activity('kites')).toBeUndefined();
    await staysSilent(app);
  }, 60_000);

  it('answers whoever has asked for an update that only corrects something', async () => {
    const world = await createWorld([await collection([inWorld('boats')])]);
    const { app } = await openApp('/browse', { computer: world.computer({ installed: true }) });
    await firstLook(app);
    await world.server.publish([await collection([{ ...inWorld('boats'), title: { en: 'All the boats' } }])]);
    await app.checkContent();
    await card('An update of the games is ready');
    fireEvent.click(await button(/^Download now/));
    await toast('Everything is up to date');
    expect(screen.queryByText(/adventures/)).toBeNull();
  }, 60_000);

  it('does not call the first look at the library news, but tells about every pack that comes later, once', async () => {
    const world = await createWorld([await collection([])]);
    await world.server.publish([await collection([inWorld('boats')]), await pack('space', ['rocket'])]);
    const { app, go } = await openApp('/browse', { computer: world.computer() });
    await firstLook(app);
    expect(app.library.activity('boats')).toBeDefined();
    await staysSilent(app);

    await world.server.publish([await collection([inWorld('boats')]), await pack('space', ['rocket']), await pack('ocean', ['whale'])]);
    await app.checkContent();
    const news = await card('New adventures are available!');
    expect(news.textContent).toContain('ocean');
    expect(news.textContent).not.toContain('space');
    fireEvent.click(within(news).getByRole('button', { name: 'See what is new' }));
    await waitFor(() => expect(location.hash).toBe('#/packs/ocean'), PATIENT);

    // Whoever adds it hears that it is there. What is in it is no news after that.
    await app.content.install(['ocean']);
    await toast('New adventures have arrived!');
    go('/browse');
    await waitFor(() => expect(document.querySelector('.browse')).not.toBeNull(), PATIENT);
    await waitFor(() => expect(screen.queryByText('New adventures have arrived!')).toBeNull(), PATIENT);
    await staysSilent(app);
  }, 60_000);
});

describe('files from outside', () => {
  it('takes a game to another computer, where a double click starts it', async () => {
    const world = await createWorld();
    const school = await openApp('/activities', { computer: world.computer(), prepare: (app) => app.workshop.save(game('my-game', ANIMALS, { title: { en: 'Our animals' } })) });
    const { bytes, fileName } = await school.app.workshop.exportActivities([school.app.workshop.activity('my-game')!]);
    expect(fileName).toBe('Our_animals.zero1');

    const home = await openApp('/worlds', { computer: world.computer() });
    await home.arrive([{ name: fileName, bytes }]);
    await toast('"Our animals" was added');
    await waitFor(() => expect(location.hash).toMatch(/^#\/play\//), PATIENT);
    expect(home.app.workshop.getState().activities[0]).toMatchObject({ title: { en: 'Our animals' }, origin: 'imported' });
  }, 60_000);

  it('opens a copy of everything as what it is, also when it holds a single lesson', async () => {
    const world = await createWorld();
    const school = await openApp('/activities', {
      computer: world.computer(),
      prepare: async (app) => {
        await app.workshop.save(game('my-game', ANIMALS, { title: { en: 'Our animals' } }));
        await app.workshop.saveLesson({ title: { en: 'Monday' }, steps: [{ activityId: 'my-game' }] });
      },
    });
    const { bytes, fileName } = await school.app.workshop.exportAll({ en: 'My activities' });
    const home = await openApp('/worlds', { computer: world.computer() });
    await home.arrive([{ name: fileName, bytes }]);
    await toast('Everything from the file was added');
    await toast('Games: 1 · Lessons: 1 · Stories: 0');
    await waitFor(() => expect(location.hash).toBe('#/activities?show=games'), PATIENT);
  }, 60_000);

  it('explains why it does not open something else', async () => {
    const { arrive, app } = await openApp('/worlds');
    await arrive([{ name: 'holiday.zero1', bytes: new TextEncoder().encode('just some text') }]);
    await toast('"holiday.zero1" could not be opened');
    expect(app.workshop.getState().activities).toEqual([]);
    expect(location.hash).toBe('#/worlds');
  }, 60_000);
});

describe('a screen whose files do not arrive', () => {
  afterEach(() => vi.doUnmock('../screens/packs/Packs.tsx'));

  it('is not blank: it says so, and opens as soon as they are there', async () => {
    vi.doMock('../screens/packs/Packs.tsx', () => {
      throw new Error('There is no internet');
    });
    const { go } = await openApp('/packs');
    await heading('This part is not here yet');
    // Everything else is still there.
    fireEvent.click(await button('Go home'));
    await waitFor(() => expect(location.hash).toBe('#/'), PATIENT);

    vi.doUnmock('../screens/packs/Packs.tsx');
    go('/packs');
    await heading('Zero1 Packs');
  }, 60_000);

  it('asks for the code of the teacher first, like the screen itself', async () => {
    vi.doMock('../screens/activities/MyActivities.tsx', () => {
      throw new Error('There is no internet');
    });
    await openApp('/activities', { settings: { pin: await createPin('4821') } });
    await heading('For grown-ups');
    type('4821');
    await heading('This part is not here yet');
    vi.doUnmock('../screens/activities/MyActivities.tsx');
    fireEvent.click(await button('Try again'));
    await heading('My activities');
  }, 60_000);
});
