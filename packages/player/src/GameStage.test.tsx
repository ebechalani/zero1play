// @vitest-environment happy-dom
import { act, cleanup, render } from '@testing-library/react';
import type { AudioEngine } from '@zero1/audio';
import { CATALOG } from '@zero1/content';
import { createActivity, type Activity, type Library } from '@zero1/core';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { ENGINES } from '@zero1/engines/logic.ts';
import { LocaleProvider } from '@zero1/i18n';
import { Suspense } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Companion } from './companion.ts';
import type { Effects } from './effects/Effects.tsx';
import { openGame } from './game.ts';
import { GameStage } from './GameStage.tsx';

let api: StageApi;
let env: StageEnv;
const Stage = (props: { api: StageApi; env: StageEnv }) => {
  ({ api, env } = props);
  return null;
};
vi.mock('@zero1/engines/views.ts', () => ({ loadEngineView: async () => ({ Stage }) }));
afterEach(cleanup);

const library = { catalog: CATALOG, resource: () => undefined, fileUrl: async () => '' } as unknown as Library;

async function play(change: Partial<Activity> = {}) {
  const template = CATALOG.templates.find(({ id }) => id === 'good-night-house')!;
  const made = createActivity({ engine: ENGINES.lights, template, catalog: CATALOG, resources: [], lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'act_1' });
  const activity = { ...made, ...change };
  const game = openGame({ activity, library, lang: 'en', numerals: 'western', difficulty: 1, seed: 3 }).game!;
  const audio = { sfx: vi.fn(), note: vi.fn() };
  const settings = { tapMode: false, reducedMotion: true, speed: 1, showWords: true };
  const nothing = () => {};
  await act(async () =>
    render(
      <LocaleProvider lang="en">
        <Suspense>
          <GameStage
            game={game} activity={activity} library={library} audio={audio as unknown as AudioEngine} companion={{} as Companion} effects={{} as Effects}
            settings={settings} theme={null} friend="character-one" onAsk={nothing} onKeep={nothing}
          />
        </Suspense>
      </LocaleProvider>,
    ),
  );
  return { game, audio };
}

it('makes no sound behind an open menu, whatever the game still does there', async () => {
  const { game, audio } = await play();
  const heard = () => {
    api.sfx('drop');
    api.note(60);
    return [audio.sfx.mock.calls.length, audio.note.mock.calls.length];
  };
  expect(heard()).toEqual([1, 1]);
  act(() => game.pause('menu'));
  expect(heard()).toEqual([1, 1]);
  act(() => game.resume('menu'));
  expect(heard()).toEqual([2, 2]);
});

it('tells a game when a teacher has said in other words what to do', async () => {
  await play();
  expect(env.ownWords).toBe(false);
  cleanup();
  await play({ instructions: { fr: 'Éteins tout !' } });
  // The child plays in English, and hears the words of the engine.
  expect(env.ownWords).toBe(false);
  cleanup();
  await play({ instructions: { en: 'Good night, everybody!' } });
  expect(env.ownWords).toBe(true);
});
