// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react';
import { AudioProvider, type AudioEngine } from '@zero1/audio';
import { CATALOG } from '@zero1/content';
import { createActivity, type Library } from '@zero1/core';
import type { StageApi } from '@zero1/engine-sdk';
import { ENGINES } from '@zero1/engines/logic.ts';
import { StrictMode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { engineView } from './GameStage.tsx';
import { Player } from './Player.tsx';

let api: StageApi;
const Stage = (props: { api: StageApi }) => {
  api = props.api;
  return null;
};
vi.mock('@zero1/engines/views.ts', () => ({ loadEngineView: async () => ({ Stage }) }));

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Every text takes three seconds. Another one cuts it off, as with a real voice. */
function voice() {
  const said: string[] = [];
  let stop = () => {};
  const say = (text: string) => {
    stop();
    said.push(text);
    return new Promise<'device'>((resolve) => {
      const timer = setTimeout(() => resolve('device'), 3000);
      stop = () => {
        clearTimeout(timer);
        resolve('device');
      };
    });
  };
  const audio = { say, stopVoice: () => stop(), sfx() {}, note() {}, music() {}, unlock() {} } as unknown as AudioEngine;
  return { said, audio };
}

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const press = (name: RegExp) => act(async () => screen.getByRole('button', { name }).click());
const TASK = 'Show everybody the way home!';
const MENU = 'Which level?';

async function open() {
  const { said, audio } = voice();
  const template = CATALOG.templates.find(({ id }) => id === 'good-night-house')!;
  const made = createActivity({ engine: ENGINES.lights, template, catalog: CATALOG, resources: [], lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'act_1' });
  const library = { catalog: CATALOG, resource: () => undefined, fileUrl: async () => '', subscribe: () => () => {}, revision: 0 } as unknown as Library;
  await act(() => engineView('lights').then(() => {}));
  const nothing = () => {};
  const game = (
    <StrictMode>
      <AudioProvider engine={audio}>
        <Player
          activity={{ ...made, instructions: { en: TASK } }} library={library} lang="en" difficulty={1} companion="zero" seed={3}
          settings={{ tapMode: false, reducedMotion: true, speed: 1, showWords: true }}
          muted={false} onMuted={nothing} onFinish={nothing} onExit={nothing} levels={{ stars: {}, onChoose: nothing }}
        />
      </AudioProvider>
    </StrictMode>
  );
  const { unmount } = await act(async () => render(game));
  await pass(100);
  said.length = 0;
  /** Another window lies above the app. The sound engine notices it first, and is silent from then on. */
  const look = async (isSeen: boolean) => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(!isSeen);
    if (!isSeen) await act(async () => audio.stopVoice());
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
  };
  return { said, unmount, look };
}

it('gives the task again when a menu has cut it off, and only then', async () => {
  const { said } = await open();
  await press(/Level/);
  await pass(5000);
  expect(said).toEqual([MENU]);
  await press(/^Easy/);
  await pass(5000);
  expect(said).toEqual([MENU, TASK]);
  await press(/Level/);
  await pass(5000);
  await press(/^Easy/);
  await pass(5000);
  expect(said).toEqual([MENU, TASK, MENU]);
});

it('gives the task again to whoever was not there when it was told', async () => {
  const { said, look } = await open();
  await look(false);
  await pass(20_000);
  expect(said).toEqual([]);
  await look(true);
  await pass(200);
  expect(said).toEqual([TASK]);
  // Away for a moment only, and then for a while when everything was said.
  await look(false);
  await look(true);
  await pass(20_000);
  expect(said).toEqual([TASK, TASK]);
  await look(false);
  await look(true);
  await pass(20_000);
  expect(said).toEqual([TASK, TASK]);
});

it('lets nobody hear any more of a game that was left', async () => {
  const { said, unmount } = await open();
  await pass(5000);
  const words = api.say('One').then(() => api.say('Two'));
  await pass(1000);
  await press(/^Help me/);
  unmount();
  await pass(5000);
  expect(said).toEqual(['One']);
  void words;
});
