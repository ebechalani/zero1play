// @vitest-environment happy-dom
// What surrounds the screens: the teacher's code, news, and files from outside.
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CORE_PACK_ID } from '@zero1/core';
import { createPin } from '@zero1/runtime';
import { pack } from '../../../../packages/core/src/content/test-kit.ts';
import { ANIMALS, button, createWorld, farm, game, heading, openApp, PATIENT, toast } from '../test-kit.tsx';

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
  it('asks in an installed app, downloads, and says when it is there', async () => {
    const world = await createWorld();
    const { app } = await openApp('/worlds', { computer: world.computer({ installed: true }) });
    await world.server.publish([await farm([...ANIMALS, 'goat'])]);
    await app.content.check();
    await toast('New adventures are available!');
    expect(app.library.resource('goat')).toBeUndefined();
    fireEvent.click(await button(/^Download now/));
    await toast('New adventures have arrived!');
    expect(app.library.resource('goat')).toBeDefined();
  }, 60_000);

  it('waits with its news until a game is over', async () => {
    const world = await createWorld();
    const { app, go } = await openApp('/worlds', { computer: world.computer({ installed: true }), prepare: (app) => app.workshop.save(game('my-game', ANIMALS)) });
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
    go('/worlds');
    await toast('New adventures have arrived!');
  }, 60_000);

  it('says everything in one message when an update came by itself and there is more to see', async () => {
    const world = await createWorld();
    const { app } = await openApp('/worlds', { computer: world.computer() });
    await world.server.publish([await farm([...ANIMALS, 'goat']), await pack('space', ['rocket'])]);
    await app.checkContent();
    await button('See what is new');
    await waitFor(() => expect(app.library.resource('goat')).toBeDefined(), PATIENT);
    await toast('New adventures have arrived!');
    expect(screen.queryByText('New adventures are available!')).toBeNull();
  }, 60_000);

  it('leaves people alone who say "later"', async () => {
    const world = await createWorld();
    const { app } = await openApp('/worlds', { computer: world.computer({ installed: true }) });
    await world.server.publish([await farm([...ANIMALS, 'goat'])]);
    await app.content.check();
    await toast('New adventures are available!');
    fireEvent.click((await screen.findAllByRole('button', { name: 'Later' }))[0]);
    expect(screen.queryByText('New adventures are available!')).toBeNull();
    expect(app.content.getState().installed.find(({ id }) => id === CORE_PACK_ID)?.release).not.toBe(app.content.getState().offer!.release);
    expect(app.library.resource('goat')).toBeUndefined();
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

  it('explains why it does not open something else', async () => {
    const { arrive, app } = await openApp('/worlds');
    await arrive([{ name: 'holiday.zero1', bytes: new TextEncoder().encode('just some text') }]);
    await toast('"holiday.zero1" could not be opened');
    expect(app.workshop.getState().activities).toEqual([]);
    expect(location.hash).toBe('#/worlds');
  }, 60_000);
});
