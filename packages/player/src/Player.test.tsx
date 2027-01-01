// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AudioProvider, type AudioEngine } from '@zero1/audio';
import { CATALOG } from '@zero1/content';
import { createActivity, createRng, type Library, type Resource } from '@zero1/core';
import type { StageApi } from '@zero1/engine-sdk';
import { ENGINES } from '@zero1/engines/logic.ts';
import { StrictMode, useEffect } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readingTime } from './companion.ts';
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
function voice(isMute: boolean) {
  const said: string[] = [];
  /** What nobody has cut off. */
  const heard: string[] = [];
  let stop = () => {};
  let speaking = false;
  const hear = (what: string, isVoice: boolean) => {
    stop();
    speaking = isVoice;
    return new Promise<void>((resolve) => {
      const end = () => {
        speaking = false;
        resolve();
      };
      const timer = setTimeout(() => {
        heard.push(what);
        end();
      }, long.get(what) ?? 3000);
      stop = () => {
        clearTimeout(timer);
        end();
        stop = () => {};
      };
    });
  };
  const say = async (text: string) => {
    said.push(text);
    if (isMute) return 'none';
    await hear(text, true);
    return 'device';
  };
  const playUrl = async () => {
    await hear(SOUND, false);
    return true;
  };
  const audio = { say, playUrl, stopVoice: () => stop(), sfx() {}, note() {}, music() {}, unlock() {}, get speaking() { return speaking; } } as unknown as AudioEngine;
  return { said, heard, audio };
}

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const press = (name: RegExp) => act(async () => screen.getByRole('button', { name }).click());
const TASK = 'Show everybody the way home!';
const SOUND = 'the sound of a cow';
const MENU = 'Which level?';

interface Options {
  level?: 1 | 2 | 3;
  /** The tablet was locked while the game was still loading. */
  isHidden?: boolean;
  /** The preview beside the editor, which nobody has touched yet. */
  isPreview?: boolean;
  /** How many wrong answers a teacher allows in every round. */
  tries?: number;
  /** The device has no voice for this language. */
  isMute?: boolean;
}

async function open({ level = 1, isHidden = false, isPreview = false, tries, isMute = false }: Options = {}) {
  const { said, heard, audio } = voice(isMute);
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
          activity={{ ...made, instructions: { en: words }, rules: { ...made.rules, attemptsPerRound: tries ?? null } }} library={library} lang="en" difficulty={level} companion="zero" seed={3}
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
  return { said, heard, audio, unmount, look, write, onExit };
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

it('is silent as soon as a teacher changes what it is saying, and then shows the new words', async () => {
  const { said, audio, write } = await open({ isPreview: true });
  fireEvent.pointerDown(document.querySelector('.zp-bubble')!);
  await write('Good');
  for (const text of ['Good night', 'Sleep well']) {
    await press(/^Listen/);
    await pass(1000);
    expect(audio.speaking).toBe(true);
    await write(text);
    expect(audio.speaking).toBe(false);
    expect(words()).toBe(text);
  }
  await pass(10_000);
  expect(said).toEqual(['Good', 'Good night']);
});

it('lets a teacher hear a recording to its end while writing', async () => {
  const { audio, write } = await open({ isPreview: true });
  void audio.say('What I have recorded', 'en');
  await write('Good');
  await write('Good night');
  expect(audio.speaking).toBe(true);
});

const OFFER = 'Shall I help? Tap the light bulb.';

/** Somebody who hears about one thing after the other for more than a minute, without a pause. */
async function listening() {
  const all = await open();
  for (let i = 0; i < 29; i++) {
    long.set(`Thing ${i}`, 2400);
    void all.audio.say(`Thing ${i}`, 'en');
    await pass(2500);
  }
  expect(all.said).not.toContain(OFFER);
  all.said.length = 0;
  return all;
}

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
  expect(seconds).toBeLessThan(80);
});

it('says the task when somebody wants to hear it, and helps whoever touches the friend after a long time', async () => {
  const friend = () => act(async () => document.querySelector<HTMLElement>('.zp-friend')!.click());
  const first = await listening();
  await press(/^Listen/);
  await pass(3500);
  expect(first.said).toEqual([TASK, OFFER]);
  await pass(60_000);
  await press(/^Listen/);
  await pass(10_000);
  expect(first.said).toEqual([TASK, OFFER, TASK]);
  first.unmount();
  const { said } = await listening();
  await friend();
  await pass(6000);
  await friend();
  await pass(10_000);
  expect(said).toEqual([OFFER, TASK]);
});

it('lets everybody hear a long recording to its end, also who has touched the friend in the middle of it', async () => {
  long.set(TASK, 60_000);
  const { said } = await open();
  for (const seconds of [5, 10]) {
    await pass(seconds * 1000);
    await press(/^Listen/);
  }
  await pass(75_000);
  expect(said).toEqual([TASK, TASK]);
  await pass(10_000);
  expect(said).toEqual([TASK, TASK, OFFER]);
});

it('offers its help to whoever gives one wrong answer after the other, and not again after the next one', async () => {
  for (const pause of [1200, 1700, 2000, 12_000]) {
    const { said, heard, unmount } = await open();
    let seconds = 0;
    const answer = async () => {
      await act(async () => api.attempt({ question: 'one', correct: false }));
      await pass(pause);
      seconds += pause / 1000;
    };
    while (!said.includes(OFFER) && seconds < 150) await answer();
    expect(seconds).toBeGreaterThan(60);
    expect(seconds).toBeLessThan(85);
    for (let i = 0; i < 20; i++) await answer();
    expect(said.filter((words) => words === OFFER)).toHaveLength(1);
    // The friend says "Try again" after every second mistake, and not in the middle of this.
    expect(heard).toContain(OFFER);
    unmount();
  }
});

it('does not offer its help any more to whoever finds the answer while the task is said once more', async () => {
  const { said } = await listening();
  await press(/^Listen/);
  await pass(1000);
  await act(async () => api.markSolved());
  await pass(8000);
  expect(said).toEqual([TASK]);
});

it('puts its light out when somebody finds something in a long round', async () => {
  await listening();
  const light = () => document.querySelector('.zp-help[data-offer]');
  expect(light()).not.toBeNull();
  await act(async () => api.attempt({ question: 'one', correct: true }));
  expect(light()).toBeNull();
});

it('lets everybody read a sentence to its end where no voice can be heard', async () => {
  const { said } = await open({ isMute: true });
  const words = () => document.querySelector('.z1-bubble-text')!.textContent;
  for (let i = 0; i < 67; i++) {
    fireEvent.pointerDown(document.querySelector('.zp-stage')!);
    await pass(1000);
  }
  for (let i = 0; i < 2; i++) await act(async () => api.attempt({ question: 'one', correct: false }));
  const comfort = said.at(-1)!;
  expect([TASK, OFFER]).not.toContain(comfort);
  await pass(readingTime(comfort) - 200);
  expect(words()).toBe(comfort);
  await pass(4000);
  expect(words()).toBe(OFFER);
});

/** What children do in a game, and how often. */
const HABITS = [
  { wrong: 5, right: 1, listen: 2, touch: 2, sound: 1 },
  { wrong: 8, touch: 1 },
  { wrong: 1, right: 1, listen: 6, touch: 3, sound: 1 },
  { wrong: 3, right: 2, listen: 1, touch: 6 },
  { wrong: 10, sound: 1 },
];

it('offers its help only once and to its end, in whatever way somebody plays', { timeout: 30_000 }, async () => {
  let offers = 0;
  for (const [seed, habits] of HABITS.entries()) {
    const rng = createRng(seed);
    const { said, audio, unmount } = await open();
    const deeds = Object.entries(habits).flatMap(([deed, times]) => Array.from({ length: times }, () => deed));
    const isOffering = () => audio.speaking && document.querySelector('.z1-bubble-text')!.textContent === OFFER;
    for (let i = 0; i < 90; i++) {
      const wasOffering = isOffering();
      const deed = rng.pick(deeds);
      fireEvent.pointerDown(document.querySelector('.zp-stage')!);
      if (deed === 'listen') await press(/^Listen/);
      else if (deed === 'touch') void api.say(`Thing ${i}`);
      else if (deed === 'sound') void api.playSound({ sounds: [{}] } as unknown as Resource);
      else await act(async () => api.attempt({ question: `${i}`, correct: deed === 'right' }));
      await pass(0);
      if (wasOffering && deed !== 'right' && deed !== 'listen') expect(isOffering()).toBe(true);
      // After a right answer it may come again.
      if (deed === 'right') said.length = 0;
      await pass(rng.int(500, 2500));
      const now = said.filter((words) => words === OFFER).length;
      expect(now).toBeLessThan(2);
      if (now > 0 && deed !== 'right') offers++;
    }
    unmount();
  }
  expect(offers).toBeGreaterThan(0);
});

it('lets a sound of the game be heard to its end', async () => {
  long.set(SOUND, 6000);
  const { said, heard } = await open();
  for (let i = 0; i < 9; i++) {
    fireEvent.pointerDown(document.querySelector('.zp-stage')!);
    void api.playSound({ sounds: [{}] } as unknown as Resource);
    await pass(8000);
  }
  expect(heard.filter((what) => what === SOUND)).toHaveLength(8);
  expect(said).not.toContain(OFFER);
  await pass(3000);
  expect(said.at(-1)).toBe(OFFER);
});

it('says only what the solution is after the last try that a teacher allows', async () => {
  const { said } = await open({ tries: 1 });
  await act(async () => api.attempt({ question: 'one', correct: false }));
  await pass(1000);
  expect(said).toHaveLength(1);
});

it('leaves everybody alone who gives right answers', async () => {
  const { said } = await open();
  for (let i = 0; i < 12; i++) {
    await act(async () => api.attempt({ question: `${i}`, correct: true }));
    await pass(15_000);
  }
  expect(said).toEqual([]);
});

it('waits for the end of a sentence when somebody touches one thing after the other to hear about it', async () => {
  const { said, audio } = await open();
  for (let i = 0; i < 9; i++) {
    fireEvent.pointerDown(document.querySelector('.zp-stage')!);
    long.set(`Planet ${i}`, 7000);
    void api.say(`Planet ${i}`);
    await pass(8000);
    if (said.includes(OFFER)) break;
  }
  expect(said).not.toContain(OFFER);
  expect(audio.speaking).toBe(false);
  await pass(3000);
  expect(said.at(-1)).toBe(OFFER);
});

it('does not ask a hand that is wiping whether it needs help', async () => {
  const { said } = await open();
  for (let i = 0; i < 40; i++) {
    fireEvent.pointerMove(document.querySelector('.zp-stage')!, { pointerType: 'touch' });
    await pass(1000);
  }
  expect(said).toEqual([]);
  await pass(25_000);
  expect(said).toEqual([OFFER]);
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
