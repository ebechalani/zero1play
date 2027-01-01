// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AudioProvider, type AudioEngine } from '@zero1/audio';
import { CATALOG } from '@zero1/content';
import { createActivity, type Library } from '@zero1/core';
import type { StageApi } from '@zero1/engine-sdk';
import { ENGINES } from '@zero1/engines/logic.ts';
import { StrictMode, useEffect } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { engineView } from './GameStage.tsx';
import { Player } from './Player.tsx';

let api: StageApi;
/** What the game itself asks as soon as a round begins. */
let question = '';
/** How long one of the sentences takes, if it is no short one. */
const long = new Map<string, number>();
const Stage = (props: { api: StageApi }) => {
  api = props.api;
  useEffect(() => {
    if (question) void api.say(question);
  }, []);
  return null;
};
vi.mock('@zero1/engines/views.ts', () => ({ loadEngineView: async () => ({ Stage }) }));

beforeEach(() => {
  question = '';
  long.clear();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** A short text takes three seconds. Another one cuts it off, as with a real voice. */
function voice() {
  const said: string[] = [];
  let stop = () => {};
  let speaking = false;
  const say = (text: string) => {
    stop();
    said.push(text);
    speaking = true;
    return new Promise<'device'>((resolve) => {
      const end = () => {
        speaking = false;
        resolve('device');
      };
      const timer = setTimeout(end, long.get(text) ?? 3000);
      stop = () => {
        clearTimeout(timer);
        end();
        stop = () => {};
      };
    });
  };
  const audio = { say, stopVoice: () => stop(), sfx() {}, note() {}, music() {}, unlock() {}, get speaking() { return speaking; } } as unknown as AudioEngine;
  return { said, audio };
}

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const press = (name: RegExp) => act(async () => screen.getByRole('button', { name }).click());
const TASK = 'Show everybody the way home!';
const MENU = 'Which level?';

interface Options {
  level?: 1 | 2 | 3;
  /** The tablet was locked while the game was still loading. */
  isHidden?: boolean;
  /** The preview beside the editor, which nobody has touched yet. */
  isPreview?: boolean;
}

async function open({ level = 1, isHidden = false, isPreview = false }: Options = {}) {
  const { said, audio } = voice();
  const onExit = vi.fn();
  if (isHidden) vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  const template = CATALOG.templates.find(({ id }) => id === 'good-night-house')!;
  const made = createActivity({ engine: ENGINES.lights, template, catalog: CATALOG, resources: [], lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'act_1' });
  const library = { catalog: CATALOG, resource: () => undefined, fileUrl: async () => '', subscribe: () => () => {}, revision: 0 } as unknown as Library;
  await act(() => engineView('lights').then(() => {}));
  const nothing = () => {};
  const game = (words: string) => (
    <StrictMode>
      <AudioProvider engine={audio}>
        <Player
          activity={{ ...made, instructions: { en: words } }} library={library} lang="en" difficulty={level} companion="zero" seed={3}
          settings={{ tapMode: false, reducedMotion: true, speed: 1, showWords: true }}
          muted={false} onMuted={nothing} onFinish={nothing} onExit={onExit} levels={{ stars: {}, onChoose: nothing }} quiet={isPreview}
        />
      </AudioProvider>
    </StrictMode>
  );
  const { unmount, rerender } = await act(async () => render(game(TASK)));
  const write = (words: string) => act(async () => rerender(game(words)));
  await pass(100);
  said.length = 0;
  /** Another window lies above the app. The sound engine notices it first, and is silent from then on. */
  const look = async (isSeen: boolean) => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(!isSeen);
    if (!isSeen) await act(async () => audio.stopVoice());
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
  };
  return { said, unmount, look, write, onExit };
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

it('gives the task to whoever was away when the game began', async () => {
  const { said, look } = await open({ isHidden: true });
  await pass(20_000);
  said.length = 0;
  await look(true);
  await pass(20_000);
  expect(said).toEqual([TASK]);
});

it('adds what only this round asks for to the sentence of a teacher, and repeats both', async () => {
  const { said } = await open({ level: 3 });
  const ROUND = /Let’s (turn off all the lights|light up every window)!$/;
  await pass(7000);
  expect(said).toEqual([expect.stringMatching(ROUND)]);
  said.length = 0;
  await press(/^Listen/);
  await pass(7000);
  expect(said).toEqual([TASK, expect.stringMatching(ROUND)]);
  // A menu in the middle of the second sentence: whoever cannot read needs both.
  said.length = 0;
  await press(/^Listen/);
  await pass(4000);
  await press(/Level/);
  await pass(5000);
  await press(/^Hard/);
  await pass(7000);
  expect(said).toEqual([TASK, expect.stringMatching(ROUND), MENU, TASK, expect.stringMatching(ROUND)]);
});

const words = () => document.querySelector('.zp-bubble')!.textContent;

it('shows who writes it the sentence for the whole game, also where the first round asks for something else', async () => {
  const { unmount } = await open({ level: 3, isPreview: true });
  expect(words()).toBe(TASK);
  unmount();
  await open({ level: 3 });
  await pass(12_000);
  expect(words()).not.toBe(TASK);
});

it('shows every letter that a teacher goes on writing after the preview was played, and says it only when asked', async () => {
  const { said, write } = await open({ level: 3, isPreview: true });
  fireEvent.pointerDown(document.querySelector('.zp-bubble')!);
  await press(/^Listen/);
  await pass(1000);
  expect(said).toEqual([TASK]);
  for (const text of ['Good', 'Good n', 'Good night']) {
    await write(text);
    await pass(300);
    expect(words()).toBe(text);
  }
  await pass(10_000);
  expect(said).toEqual([TASK]);
  await press(/^Listen/);
  await pass(1000);
  expect(said).toEqual([TASK, 'Good night']);
});

const OFFER = 'Shall I help? Tap the light bulb.';

it('offers its help when somebody is stuck, and not in the middle of what a teacher has recorded', async () => {
  const { said, unmount } = await open();
  await pass(30_000);
  expect(said).toEqual([OFFER]);
  unmount();
  long.set(TASK, 40_000);
  const { said: later } = await open();
  await pass(55_000);
  expect(later).toEqual([]);
  await pass(10_000);
  expect(later).toEqual([OFFER]);
});

it('offers its help also to whoever wants to hear the task again and again', async () => {
  const { said } = await open();
  let seconds = 0;
  for (; !said.includes(OFFER) && seconds < 120; seconds += 4) {
    await press(/^Listen/);
    await pass(4000);
  }
  expect(seconds).toBeGreaterThan(60);
  expect(seconds).toBeLessThan(76);
});

it('does not offer its help while the game reads out a long question', async () => {
  question = 'What time is it? Six, seven, eight or nine?';
  long.set(question, 40_000);
  const { said } = await open();
  await pass(60_000);
  expect(said).toEqual([question]);
  await pass(10_000);
  expect(said).toEqual([question, OFFER]);
});

it('lets the question of the game wait until both sentences are over', async () => {
  question = 'Where is the moon?';
  const { said } = await open({ level: 3 });
  await pass(12_000);
  expect(said).toEqual([expect.stringMatching(/^(Everybody|It’s party time)/), question]);
});

it('does not ask for what was done while the teacher was still talking', async () => {
  const { said } = await open({ level: 3 });
  await pass(1000);
  act(() => api.markSolved());
  void api.say('Two');
  await pass(8000);
  expect(said).toEqual(['Two']);
});

it('says in the later rounds only what is new there', async () => {
  const { said } = await open({ level: 3 });
  await pass(7000);
  const asks = [said.at(-1)!];
  for (let round = 1; round < 6; round++) {
    said.length = 0;
    await act(async () => {
      api.markSolved();
      api.complete();
    });
    await pass(3500);
    // The praise, and then the task if it is another one.
    const [, ...rest] = said;
    expect(rest.length).toBeLessThan(2);
    expect(rest).not.toContain(asks.at(-1));
    asks.push(rest[0] ?? asks.at(-1)!);
    await pass(5000);
  }
  expect(asks).not.toContain(TASK);
  expect(new Set(asks).size).toBe(2);
});

it('does not give the task again to whoever stops playing', async () => {
  const { said, onExit } = await open();
  await act(async () => document.querySelector<HTMLElement>('.zp-stage')!.click());
  await press(/^Stop playing/);
  await pass(5000);
  said.length = 0;
  // The page changes a moment later.
  await press(/^Stop$/);
  await pass(5000);
  expect(onExit).toHaveBeenCalledOnce();
  expect(said).toEqual([]);
});

it('does not give the task again to whoever has solved it meanwhile', async () => {
  const { said } = await open();
  act(() => api.markSolved());
  await press(/Level/);
  await pass(5000);
  await press(/^Easy/);
  await pass(5000);
  expect(said).toEqual([MENU]);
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
