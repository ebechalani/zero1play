import { expect, it } from 'vitest';
import { newDialogue, newEnding, newGame, newStory, type Mission, type MissionScene } from '@zero1/core';
import { sceneFrom, storyLang } from './run.ts';

const tell = (...scenes: MissionScene[]): Mission => newStory({ createdAt: '2026-01-01T00:00:00.000Z', startId: scenes[0].id, scenes });
const game = (id: string, next: string | null): MissionScene => ({ ...newGame(`play-${id}`), id, next });

it('skips games that are not here', () => {
  const end = { ...newEnding(), id: 'end' };
  const story = tell(game('one', 'two'), game('two', 'end'), end);
  const has = (...ids: string[]) => (id: string) => ids.includes(id);
  expect(sceneFrom(story, 'one', has('play-one'))?.id).toBe('one');
  expect(sceneFrom(story, 'one', has('play-two'))?.id).toBe('two');
  expect(sceneFrom(story, 'one', has())?.id).toBe('end');
});

it('comes to an end where nothing follows, and where missing games lead to each other', () => {
  const story = tell(game('one', 'two'), game('two', 'one'), game('open', null), game('lost', 'nowhere'));
  for (const id of ['one', 'open', 'lost', 'unknown', null]) expect(sceneFrom(story, id, () => false)).toBeNull();
});

it('is told in a language that it has', () => {
  const talk = newDialogue();
  const story = tell({ ...talk, lines: [{ ...talk.lines[0], text: { fr: 'Bonjour !' } }] });
  expect(storyLang(story, 'fr')).toBe('fr');
  expect(storyLang(story, 'ar')).toBe('fr');
  expect(storyLang(tell(newEnding()), 'ar')).toBe('ar');
});
