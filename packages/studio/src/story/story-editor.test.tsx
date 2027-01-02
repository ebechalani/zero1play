// @vitest-environment happy-dom
import { act, cleanup, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Recorder } from '@zero1/audio';
import { checkStory, duplicateStory, newStory, scenesInOrder, type DialogueScene, type GameScene, type Mission, type PlayResult } from '@zero1/core';
import type { DemoLibrary } from '@zero1/engine-sdk/harness.ts';
import type { PlayerProps } from '@zero1/player';
import { contentLibrary, NOW } from '../demo/content.ts';
import { StudioDemo } from '../demo/world.tsx';
import { StoryEditor, type StoryEditorProps, type StoryEditorState } from './StoryEditor.tsx';

// The map and the open scene beside each other, as on a laptop.
vi.mock('../editor/useRoom.ts', () => ({ useRoom: () => 'wide' }));
// Games and pictures have tests of their own. Here it only matters how a game went.
vi.mock('@zero1/player', async (original) => ({
  ...(await original<typeof import('@zero1/player')>()),
  ActivityCover: () => null,
  StoryCover: () => null,
  SceneCover: () => null,
  Player: ({ activity, onFinish }: PlayerProps) => {
    const finish = (firstTry: number) => onFinish({ completed: true, questions: 5, firstTry, mistakes: 5 - firstTry, hints: 0 } as PlayResult);
    return (
      <div>
        <p>Playing {activity.title.en}</p>
        <button type="button" onClick={() => finish(5)}>
          It was easy
        </button>
        <button type="button" onClick={() => finish(1)}>
          It was hard
        </button>
      </div>
    );
  },
}));
// A microphone that always hears something.
vi.mock('@zero1/audio', async (original) => ({
  ...(await original<typeof import('@zero1/audio')>()),
  createRecorder(): Recorder {
    let recording = false;
    return {
      start: async () => void (recording = true),
      async stop() {
        recording = false;
        return { bytes: new Uint8Array([1, 2, 3]), mime: 'audio/webm', durationMs: 1500 };
      },
      cancel: () => void (recording = false),
      get recording() {
        return recording;
      },
      level: 0.5,
      elapsedMs: 1500,
    };
  },
}));
// Looking for hidden things as well is much faster, because nobody has to find out what is hidden.
configure({ defaultHidden: true, getElementError: (message) => new Error(`${message?.split('\n')[0]}\n${document.body.textContent.slice(0, 900)}`) });

let library: DemoLibrary;
beforeAll(() => void (library = contentLibrary()));
afterEach(cleanup);
const rocket = () => duplicateStory(library.missions()[0], NOW);
const empty = () => newStory({ createdAt: NOW });

function write(story: Mission, more: Partial<StoryEditorProps> = {}) {
  let state: StoryEditorState | undefined;
  const onSave = vi.fn(async (_story: Mission) => {});
  render(
    <StudioDemo library={library}>
      <StoryEditor
        story={story}
        onSave={onSave}
        onBack={() => {}}
        groups={[{ id: 'worlds', label: 'From the worlds', activities: library.activities() }]}
        actions={(now) => {
          state = now;
          return null;
        }}
        {...more}
      />
    </StudioDemo>,
  );
  return { onSave, state: () => state!, story: () => state!.story };
}

/** Finds a button by what it says. Asking for the role of everything on the screen would take seconds. */
function button(name: string | RegExp, inside: HTMLElement = document.body): HTMLElement {
  const all = [...inside.querySelectorAll<HTMLElement>('button')].filter((one) => {
    const says = (one.getAttribute('aria-label') ?? one.textContent).trim();
    return typeof name === 'string' ? says === name : name.test(says);
  });
  if (all.length !== 1) throw new Error(`${all.length} buttons say ${name}. There are: ${[...inside.querySelectorAll('button')].map((one) => one.getAttribute('aria-label') ?? one.textContent).join(' | ')}`);
  return all[0];
}
const press = (name: string | RegExp, inside?: HTMLElement) => fireEvent.click(button(name, inside));
const map = () => screen.getByLabelText('The path of the story');
const desk = () => screen.getByLabelText('The scene');
/** The cards on the map, from top to bottom. */
const cards = () => [...map().querySelectorAll<HTMLElement>('[data-card]')];
const openCard = () => map().querySelector<HTMLElement>('[aria-current]')!;
const wordsOf = (card: HTMLElement) => card.querySelector('.st-face-words')!.textContent;
const entries = () => [...document.querySelectorAll<HTMLButtonElement>('[role=menuitem]')];
/** Opens the plus with this name and takes one of its entries. */
function choose(plus: string | RegExp, entry: string) {
  press(plus, map());
  fireEvent.click(entries().find((one) => one.textContent === entry)!);
}
/** The one way that children take when every game goes well. */
const way = (story: Mission) => {
  const types: string[] = [];
  for (let scene = story.scenes.find(({ id }) => id === story.startId); scene; scene = scene.type === 'ending' ? undefined : story.scenes.find(({ id }) => id === (scene as DialogueScene).next)) types.push(scene.type);
  return types;
};
const key = (name: string, more: object = {}) => fireEvent.keyDown(document.activeElement!, { key: name, ...more });
const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });

describe('writing a story', () => {
  it('goes from nothing to a story that children can play', async () => {
    const { state, story, onSave } = write(empty());
    expect(state().ready).toBe(false);
    expect(button(/^2 things missing/)).toBeTruthy();
    type(within(desk()).getByRole('textbox', { name: /Title/ }), 'The lost hen');

    // Somebody talks, and somebody else answers.
    fireEvent.click(cards()[1]);
    const first = within(desk()).getByRole('textbox', { name: 'What Zero says' });
    type(first, 'Where is my hen?');
    first.focus();
    key('Enter');
    const second = within(desk()).getByRole('textbox', { name: 'What One says' });
    expect(document.activeElement).toBe(second);
    type(second, 'Let us look for her!');

    // A game after it.
    choose('Add something after “Where is my hen?”', 'A game');
    const picker = await screen.findByRole('dialog', { name: 'Which games?' });
    const [one, two] = within(picker).getAllByRole('listitem').map((item) => within(item).getByRole('button'));
    fireEvent.click(two);
    fireEvent.click(one);
    press('Add', picker);
    await waitFor(() => expect(story().scenes).toHaveLength(4));
    expect(way(story())).toEqual(['dialogue', 'activity', 'activity', 'ending']);
    // In the order in which they were chosen.
    const [, chosen] = scenesInOrder(story()) as GameScene[];
    expect(library.activity(chosen.activityId)!.title.en).toBe(two.textContent.trim().replace(/1$/, ''));
    expect(openCard().dataset.kind).toBe('activity');

    // Somebody helps those who found it hard.
    press('Somebody helps', desk());
    const helper = within(desk()).getByRole('textbox', { name: 'What Zero says' });
    expect(document.activeElement).toBe(helper);
    type(helper, 'Look under the tree.');
    expect((scenesInOrder(story())[1] as GameScene).nextIfHard).toBe(openCard().dataset.card);

    // The last words.
    fireEvent.click(cards().find(({ dataset }) => dataset.kind === 'ending')!);
    type(within(desk()).getByRole('textbox', { name: 'The last words' }), 'There she is!');
    await waitFor(() => expect(state().ready).toBe(true));
    expect(checkStory(story(), (id) => library.activity(id) !== undefined)).toEqual([]);
    expect(screen.getByText('Ready for children')).toBeTruthy();
    await waitFor(() => expect(onSave.mock.calls.at(-1)?.[0]).toEqual(story()), { timeout: 3000 });
  }, 60_000);

  it('puts a new scene where the story has just been', () => {
    const { story } = write(rocket());
    const before = story().scenes.length;
    choose(/^Add something after “Oh no! My rocket/, 'Somebody talks');
    expect(story().scenes).toHaveLength(before + 1);
    const [first, added] = scenesInOrder(story()) as DialogueScene[];
    expect(added.backgroundId).toBe(first.backgroundId);
    expect(openCard().dataset.card).toBe(added.id);
    expect(document.activeElement).toBe(within(desk()).getByRole('textbox'));
  });

  it('takes steps back, also when the open scene disappears with it', () => {
    const { story } = write(rocket());
    const before = story();
    choose(/^Add something after “Oh no! My rocket/, 'Somebody talks');
    type(within(desk()).getByRole('textbox'), 'H');
    type(within(desk()).getByRole('textbox'), 'He');
    press('Undo');
    expect(within(desk()).getByRole<HTMLTextAreaElement>('textbox').value).toBe('');
    press('Undo');
    expect(story()).toEqual(before);
    expect(openCard().dataset.card).toBe('');
    press('Redo');
    expect(story().scenes).toHaveLength(before.scenes.length + 1);
  });

  it('writes every language of its own, and keeps empty ones out', () => {
    const { story } = write(rocket());
    fireEvent.click(cards()[1]);
    fireEvent.click(screen.getByRole('radio', { name: 'FR' }));
    const field = within(desk()).getAllByRole<HTMLTextAreaElement>('textbox')[0];
    expect(field.lang).toBe('fr');
    expect(field.value).toMatch(/fusée/);
    type(field, '');
    const text = (scenesInOrder(story())[0] as DialogueScene).lines[0].text;
    expect(Object.keys(text).sort()).toEqual(['ar', 'en']);
    // What stands there in another language helps to translate it.
    expect(field.placeholder).toBe(text.en);
  });
});

describe('the lines of a conversation', () => {
  const lines = (story: Mission) => (scenesInOrder(story)[0] as DialogueScene).lines;

  it('come and go with the keyboard', () => {
    const { story } = write(empty());
    fireEvent.click(cards()[1]);
    const fields = () => within(desk()).getAllByRole('textbox');
    fields()[0].focus();
    // Nothing follows after nothing.
    key('Enter');
    expect(lines(story())).toHaveLength(1);
    type(fields()[0], 'Hello!');
    key('Enter');
    key('Enter', { shiftKey: true });
    expect(lines(story()).map(({ speaker }) => speaker)).toEqual(['zero', 'one']);
    expect(document.activeElement).toBe(fields()[1]);
    // Enter goes to an empty line instead of making another one.
    fields()[0].focus();
    key('Enter');
    expect(document.activeElement).toBe(fields()[1]);
    key('Backspace');
    expect(lines(story())).toHaveLength(1);
    expect(document.activeElement).toBe(fields()[0]);
  });

  it('are said by somebody, with a face', () => {
    const { story } = write(rocket());
    fireEvent.click(cards()[1]);
    fireEvent.click(button(/^Zero speaks: Surprised/));
    press('Thinking');
    expect(lines(story())[0]).toMatchObject({ speaker: 'zero', expression: 'thinking' });
    press('One');
    expect(lines(story())[0]).toMatchObject({ speaker: 'one', expression: 'thinking' });
    expect(button(/^One speaks: Thinking/)).toBeTruthy();
  });

  it('come onto the stage as soon as one of their buttons is touched, also in Safari, where it does not take the focus', () => {
    write(rocket());
    fireEvent.click(cards()[1]);
    const onStage = () => [...desk().querySelectorAll('.st-line')].findIndex((one) => one.hasAttribute('data-active'));
    expect(onStage()).toBe(0);
    fireEvent.pointerDown(desk().querySelectorAll('.st-speaker')[1]);
    expect(onStage()).toBe(1);
  });
});

describe('a recording that is still going on', () => {
  const lines = (story: Mission) => (scenesInOrder(story)[0] as DialogueScene).lines;
  const voices = (story: Mission) => lines(story).map(({ text, voice }) => [text.en, voice.en?.durationMs]);
  /** Zero says something, One answers, and somebody records what Zero says. */
  async function record(more: Partial<StoryEditorProps> = {}) {
    const editor = write(empty(), more);
    fireEvent.click(cards()[1]);
    const fields = () => within(desk()).getAllByRole('textbox');
    type(fields()[0], 'Hello!');
    fields()[0].focus();
    key('Enter');
    type(fields()[1], 'Hi!');
    fireEvent.click(within(desk()).getAllByRole('button', { name: 'Your voice' })[0]);
    press('Record');
    await waitFor(() => button('Stop'));
    return editor;
  }

  it('stays with its line, wherever the line goes', async () => {
    const { story } = await record();
    const handle = desk().querySelector<HTMLElement>('.sortable-handle')!;
    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    expect(voices(story())).toEqual([
      ['Hi!', undefined],
      ['Hello!', undefined],
    ]);
    press('Stop');
    await waitFor(() => button('Record again'));
    expect(voices(story())).toEqual([
      ['Hi!', undefined],
      ['Hello!', 1500],
    ]);
  });

  it('is kept when somebody goes on with another scene', async () => {
    const { story } = await record();
    fireEvent.click(cards()[0]);
    await waitFor(() => expect(voices(story())[0]).toEqual(['Hello!', 1500]));
  });

  it('is a part of what is saved, before leaving and after it', async () => {
    const before = await record();
    expect(await act(() => before.state().flush())).toBe(true);
    expect(voices(before.onSave.mock.lastCall![0])[0]).toEqual(['Hello!', 1500]);
    cleanup();

    const after = await record();
    cleanup();
    await waitFor(() => expect(voices(after.onSave.mock.lastCall![0])[0]).toEqual(['Hello!', 1500]));
  });

  it('is dropped when its line is taken back meanwhile, and the line can come again', async () => {
    const { story } = await record();
    fireEvent.click(within(desk()).getAllByRole('button', { name: 'Your voice' }).at(-1)!);
    press('Record');
    await waitFor(() => button('Record again'));
    const before = voices(story());
    expect(before).toEqual([
      ['Hello!', 1500],
      ['Hi!', undefined],
    ]);
    // The voice of the first line, the words of the second one, and the second line itself.
    for (let step = 0; step < 3; step++) press('Undo');
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(voices(story())).toEqual([['Hello!', undefined]]);
    for (let step = 0; step < 3; step++) press('Redo');
    expect(voices(story())).toEqual(before);
  });

  it('ends when somebody records something else', async () => {
    const { story } = await record();
    fireEvent.click(within(desk()).getAllByRole('button', { name: 'Your voice' }).at(-1)!);
    press('Record');
    await waitFor(() => button('Record again'));
    press('Stop');
    await waitFor(() => expect(voices(story())).toEqual([
      ['Hello!', 1500],
      ['Hi!', 1500],
    ]));
  });
});

describe('the map', () => {
  it('is walked with the arrow keys', () => {
    write(rocket());
    fireEvent.click(cards()[0]);
    act(() => cards()[0].focus());
    key('ArrowDown');
    expect(document.activeElement).toBe(cards()[1]);
    expect(openCard()).toBe(cards()[1]);
    const batteries = cards().find((card) => wordsOf(card).includes('Load the batteries'))!;
    fireEvent.click(batteries);
    act(() => batteries.focus());
    key('ArrowRight');
    expect(wordsOf(document.activeElement as HTMLElement)).toContain('That was tricky');
    key('ArrowLeft');
    expect(document.activeElement).toBe(batteries);
    // One of them at a time can be reached with Tab.
    expect(cards().filter(({ tabIndex }) => tabIndex === 0)).toEqual([batteries]);
  });

  it('moves and deletes a scene from there', () => {
    const { story } = write(rocket());
    const order = () => scenesInOrder(story()).map(({ id }) => id);
    const [a, b, c, ...rest] = order();
    fireEvent.click(cards()[2]);
    act(() => cards()[2].focus());
    key('ArrowDown', { altKey: true });
    expect(order()).toEqual([a, c, b, ...rest]);
    expect((document.activeElement as HTMLElement).dataset.card).toBe(b);
    key('ArrowUp', { altKey: true });
    key('ArrowUp', { altKey: true });
    expect(order()).toEqual([b, a, c, ...rest]);
    key('Delete');
    expect(order()).toEqual([a, c, ...rest]);
    // What came after it is open now.
    expect((document.activeElement as HTMLElement).dataset.card).toBe(a);
    expect(screen.getByText(/deleted$/)).toBeTruthy();
  });

  it('leads a way to another scene', () => {
    const { story } = write(rocket());
    const [first, , third] = scenesInOrder(story());
    choose(/^Add something after “Oh no! My rocket/, 'Go to another scene…');
    expect(screen.getByText('Where does the story go on? Touch a scene.')).toBeTruthy();
    // Not to itself, and not to the title page.
    expect(cards().filter((card) => (card as HTMLButtonElement).disabled).map(({ dataset }) => dataset.card)).toEqual(['', first.id]);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText('Where does the story go on? Touch a scene.')).toBeNull();

    choose(/^Add something after “Oh no! My rocket/, 'Go to another scene…');
    fireEvent.click(cards().find(({ dataset }) => dataset.card === third.id)!);
    expect((story().scenes.find(({ id }) => id === first.id) as DialogueScene).next).toBe(third.id);
    // The scene between them is not lost. It waits at the side.
    expect(screen.getByText('No path leads here yet')).toBeTruthy();
  });

  it('sends children back to the game that was hard, and cuts that way again', () => {
    const { story } = write(rocket());
    fireEvent.click(cards()[2]);
    press('Somebody helps', desk());
    type(within(desk()).getByRole('textbox'), 'Try it slowly.');
    const helper = openCard().dataset.card!;
    const game = scenesInOrder(story())[1].id;
    choose('Add something after “Try it slowly.”', 'Back to the game');
    const helped = () => story().scenes.find(({ id }) => id === helper) as DialogueScene;
    expect(helped().next).toBe(game);
    expect(button(/^Back to “?Find the lost parts/, map())).toBeTruthy();
    choose('Add something after “Try it slowly.”', 'Remove this path');
    expect(helped().next).toBeNull();
    expect(within(map()).getByText('What happens next?')).toBeTruthy();
  });

  it('has room for sixty scenes and says so', () => {
    const story = rocket();
    const last = scenesInOrder(story)[0] as DialogueScene;
    const many = Array.from({ length: 60 - story.scenes.length }, (_, i): DialogueScene => ({ ...last, id: `more-${i}`, next: i ? `more-${i - 1}` : last.next }));
    write({ ...story, scenes: [...story.scenes.map((scene) => (scene.id === last.id ? { ...last, next: many.at(-1)!.id } : scene)), ...many] });
    press('Add something at the beginning', map());
    expect(entries().filter(({ disabled }) => disabled).map((one) => one.textContent)).toEqual(['Somebody talks', 'A game']);
    expect(screen.getByText(/60 scenes/)).toBeTruthy();
  });
});

describe('the games of a story', () => {
  it('can be exchanged', async () => {
    const { story } = write(rocket());
    fireEvent.click(cards()[2]);
    press('Take another game', desk());
    const picker = await screen.findByRole('dialog', { name: 'Which game?' });
    const [one, two] = within(picker).getAllByRole('listitem').map((item) => within(item).getByRole('button'));
    fireEvent.click(one);
    fireEvent.click(two);
    expect(within(picker).getAllByRole('button', { pressed: true })).toHaveLength(1);
    press('Take this game', picker);
    await waitFor(() => expect(library.activity((scenesInOrder(story())[1] as GameScene).activityId)!.title.en).toBe(two.textContent.trim()));
  });

  it('are named when they are missing, and the story stays ready', async () => {
    const story = rocket();
    const { state } = write({ ...story, scenes: story.scenes.map((scene) => (scene.type === 'activity' && scene === scenesInOrder(story)[1] ? { ...scene, activityId: 'gone' } : scene)) });
    expect(state().ready).toBe(true);
    press(/^1 /);
    expect(await screen.findByText(/A game is not here/)).toBeTruthy();
    press('Show it');
    expect(openCard()).toBe(cards()[2]);
    expect(within(desk()).getByText('Children go on without it.')).toBeTruthy();
  });
});

describe('trying a story', () => {
  it('goes the way of the children, from the beginning or from any scene', () => {
    const { story, onSave } = write(rocket());
    press('Try it');
    const theatre = screen.getByRole('dialog', { name: /^Help Zero repair/ });
    expect(theatre.textContent).toContain('My rocket has stopped');
    press('Leave the story', theatre);
    expect(screen.queryByRole('dialog', { name: /^Help Zero repair/ })).toBeNull();

    const game = story().scenes.find((scene): scene is GameScene => scene.type === 'activity' && scene.nextIfHard !== null)!;
    fireEvent.click(cards().find(({ dataset }) => dataset.card === game.id)!);
    press('Try it from here', desk());
    const again = screen.getByRole('dialog', { name: /^Help Zero repair/ });
    press('It was hard', again);
    expect(again.textContent).toContain('That was tricky');
    expect(onSave).not.toHaveBeenCalled();
  });
});
