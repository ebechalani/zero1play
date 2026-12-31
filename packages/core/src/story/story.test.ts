import { describe, expect, it } from 'vitest';
import { resource } from '../content/test-kit.ts';
import { zMission, type Mission, type MissionScene } from '../schema/index.ts';
import { storyMap } from './map.ts';
import {
  changeScene, checkStory, duplicateStory, freezeStory, insertScenes, leadTo, moveScene, newStory, placeBeside, removeScene, sceneAfterGame, scenesInOrder, storyActivityIds,
  storyResourceIds, targetOf, type GameScene, type StoryPlace,
} from './story.ts';

const NOW = '2026-12-26T10:00:00.000Z';
const talk = (id: string, next: string | null, text = `${id}!`): MissionScene => ({
  id, type: 'dialogue', backgroundId: 'farm', propId: null, lines: [{ speaker: 'zero', text: { en: text }, expression: 'happy', voice: {} }], next,
});
const game = (id: string, next: string | null, nextIfHard: string | null = null): GameScene => ({ id, type: 'activity', activityId: `play-${id}`, next, nextIfHard });
const end = (id: string): MissionScene => ({ id, type: 'ending', backgroundId: null, propId: null, text: { en: 'The end' }, voice: {}, rewardId: null });
const story = (...scenes: MissionScene[]): Mission => newStory({ id: 'story', title: { en: 'Lost duck' }, createdAt: NOW, scenes, startId: scenes[0].id });

const hello = () => story(talk('hello', 'count'), game('count', 'bye'), end('bye'));
/** Whoever finds the game hard gets help first, and then the same game again. */
const helped = () => story(talk('hello', 'count'), game('count', 'bye', 'help'), talk('help', 'count'), end('bye'));

const order = (one: Mission) => scenesInOrder(one).map(({ id }) => id).join(' ');
const codes = (one: Mission, hasGame = true) => checkStory(one, () => hasGame).map(({ code, sceneId, way, lang }) => [code, sceneId, way ?? lang].filter(Boolean).join(' '));
const after = (from: string | null, way: StoryPlace['way'] = 'next'): StoryPlace => ({ from, way });

describe('a copy', () => {
  it('is another story of the teacher, and changing it leaves the original alone', () => {
    const original = freezeStory({ ...helped(), origin: 'zero1', status: 'hidden', version: 7 }, { resource: (id) => resource(id) });
    const copy = duplicateStory(original, '2027-01-01T00:00:00.000Z');
    expect(copy).toEqual({ ...original, id: copy.id, version: 1, title: { en: 'Lost duck (copy)' }, origin: 'teacher', status: 'draft', createdAt: '2027-01-01T00:00:00.000Z', updatedAt: '2027-01-01T00:00:00.000Z' });
    expect(copy.id).not.toBe(original.id);
    expect(copy.scenes[0]).not.toBe(original.scenes[0]);
  });
});

describe('a new story', () => {
  it('has a beginning and an end, and can be saved', () => {
    const fresh = newStory({ createdAt: NOW });
    expect(zMission.parse(fresh)).toEqual(fresh);
    expect(fresh.scenes.map(({ type }) => type)).toEqual(['dialogue', 'ending']);
    expect(codes(fresh)).toEqual(['untitled', `silent ${fresh.scenes[0].id}`, `silent ${fresh.scenes[1].id}`]);
  });
});

describe('changing a story', () => {
  it('puts scenes into a way, and the story goes on after them', () => {
    const longer = insertScenes(hello(), after('hello'), [talk('barn', null), game('sort', null)]);
    expect(order(longer)).toBe('hello barn sort count bye');
    expect(order(insertScenes(hello(), after(null), [talk('first', null)]))).toBe('first hello count bye');
  });

  it('is no change at all when the scene is gone or stays as it is', () => {
    const before = hello();
    const other = talk('hello', 'count', 'Good morning!');
    expect(changeScene(before, 'gone', () => other)).toBe(before);
    expect(changeScene(before, 'hello', (scene) => scene)).toBe(before);
    expect(changeScene(before, 'hello', () => other).scenes).toEqual([other, ...before.scenes.slice(1)]);
  });

  it('gives a game a way of its own for whoever found it hard, which comes back by itself', () => {
    const branched = insertScenes(hello(), after('count', 'hard'), [talk('help', null)]);
    expect(targetOf(branched, after('count', 'hard'))).toBe('help');
    expect(targetOf(branched, after('help'))).toBe('bye');
    expect(targetOf(branched, after('count'))).toBe('bye');
  });

  it('closes the gap when a scene goes, and drops a way that has become the usual one', () => {
    expect(order(removeScene(hello(), 'hello'))).toBe('count bye');
    const branched = insertScenes(hello(), after('count', 'hard'), [talk('help', null)]);
    expect(removeScene(branched, 'help').scenes.find(({ id }) => id === 'count')).toEqual(game('count', 'bye'));
    const only = story(end('bye'));
    expect(removeScene(only, 'bye')).toBe(only);
  });

  it('leaves the way open when the end goes', () => {
    expect(codes(removeScene(hello(), 'bye'))).toEqual(['open count next']);
  });

  it('moves a scene, but never into itself', () => {
    const long = story(talk('a', 'b'), talk('b', 'c'), talk('c', 'bye'), end('bye'));
    expect(order(moveScene(long, 'a', after('c')))).toBe('b c a bye');
    expect(order(moveScene(long, 'c', after(null)))).toBe('c a b bye');
    for (const place of [after('b'), after('a')]) expect(moveScene(long, 'b', place)).toBe(long);
  });

  it('knows the place one step earlier or later', () => {
    const long = story(talk('a', 'b'), talk('b', 'c'), talk('c', 'bye'), end('bye'));
    const step = (id: string, by: -1 | 1) => {
      const place = placeBeside(long, id, by);
      return place && order(moveScene(long, id, place));
    };
    expect([step('b', -1), step('b', 1), step('c', -1)]).toEqual(['b a c bye', 'a c b bye', 'a c b bye']);
    expect([step('a', -1), step('c', 1), step('bye', -1)]).toEqual([null, null, null]);
  });
});

describe('playing a story', () => {
  it('goes the hard way at most twice, so that nobody is caught in a circle', () => {
    const count = helped().scenes.find((scene) => scene.id === 'count') as GameScene;
    expect([0, 1, 2, 3].map((before) => sceneAfterGame(count, true, before))).toEqual(['help', 'help', 'bye', 'bye']);
    expect(sceneAfterGame(count, false, 0)).toBe('bye');
  });
});

describe('checking a story', () => {
  it('has nothing to say about a finished one, also with a way back', () => {
    expect(codes(hello())).toEqual([]);
    expect(codes(helped())).toEqual([]);
  });

  it('finds ways that lead nowhere, circles without an end and scenes that nobody meets', () => {
    expect(codes(leadTo(hello(), after('count'), null))).toEqual(['open count next', 'unreached bye']);
    expect(codes(leadTo(hello(), after('count'), 'hello'))).toEqual(['circle hello', 'unreached bye']);
    expect(codes(leadTo(hello(), after('count'), 'gone'))).toEqual(['open count next', 'unreached bye']);
  });

  it('finds what is not said, or not in every language, and games that are not here', () => {
    expect(codes(story(talk('hello', 'bye', ' '), end('bye')))).toEqual(['silent hello']);
    const french = hello();
    expect(codes({ ...french, title: { en: 'Lost duck', fr: 'Le canard perdu' } })).toEqual(['untranslated hello fr', 'untranslated bye fr']);
    expect(codes(hello(), false)).toEqual(['no-game count']);
  });
});

describe('what a story needs', () => {
  it('names its games and pictures once each', () => {
    const twice = story(talk('hello', 'one'), game('one', 'two'), { ...game('two', 'bye'), activityId: 'play-one' }, end('bye'));
    expect(storyActivityIds(twice)).toEqual(['play-one']);
    expect(storyResourceIds(twice)).toEqual(['farm', 'zero']);
  });

  it('keeps its own copy of the pictures, also of those that have left the library', () => {
    const old = { ...hello(), snapshots: [resource('farm', { version: 1 }), resource('zero', { version: 1 }), resource('unused')] };
    const library = { resource: (id: string) => (id === 'farm' ? resource('farm', { version: 2 }) : undefined) };
    expect(freezeStory(old, library).snapshots.map(({ id, version }) => `${id} ${version}`)).toEqual(['farm 2', 'zero 1']);
  });
});

describe('the map of a story', () => {
  const places = (one: Mission) => Object.fromEntries(storyMap(one).scenes.map(({ scene, row, lane, reached }) => [scene.id, `${row}/${lane}${reached ? '' : ' alone'}`]));

  it('runs straight down', () => {
    expect(places(hello())).toEqual({ hello: '0/0', count: '1/0', bye: '2/0' });
    expect(storyMap(hello())).toMatchObject({ rows: 3, lanes: 1 });
  });

  it('puts the way for whoever found a game hard beside it, and what follows both below both', () => {
    const branched = insertScenes(hello(), after('count', 'hard'), [talk('help', null), talk('more', null)]);
    expect(places(branched)).toEqual({ hello: '0/0', count: '1/0', help: '2/1', more: '3/1', bye: '4/0' });
    expect(storyMap(branched).lanes).toBe(2);
  });

  it('marks ways that lead back up', () => {
    const { ways } = storyMap(helped());
    expect(ways.filter(({ back }) => back).map(({ from, to }) => `${from} ${to}`)).toEqual(['help count']);
  });

  it('shows open ways, and scenes that nobody meets below the rest', () => {
    const open = leadTo(hello(), after('count'), null);
    expect(places(open)).toEqual({ hello: '0/0', count: '1/0', bye: '2/0 alone' });
    expect(storyMap(open).ways.find(({ from }) => from === 'count')).toMatchObject({ to: null, back: false });
  });

  it('never puts two scenes in one place, whatever leads where', () => {
    let seed = 7;
    const pick = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let round = 0; round < 300; round++) {
      const ids = Array.from({ length: 2 + pick(9) }, (_, index) => `s${index}`);
      const any = () => (pick(5) === 0 ? null : ids[pick(ids.length)]);
      const mixed = story(...ids.map((id) => [talk(id, any()), game(id, any(), any()), end(id)][pick(3)]));
      const map = storyMap(mixed);
      expect(map.scenes.map(({ scene }) => scene.id).sort()).toEqual([...ids].sort());
      expect(new Set(map.scenes.map(({ row, lane }) => `${row}/${lane}`)).size).toBe(ids.length);
      expect(map.scenes.every(({ row, lane }) => row < map.rows && lane < map.lanes)).toBe(true);
      // The other changes keep their promises for any story, too.
      const gone = removeScene(mixed, ids[pick(ids.length)]);
      const known = new Set(gone.scenes.map(({ id }) => id));
      expect(known.has(gone.startId)).toBe(true);
      expect(storyMap(gone).ways.every(({ to }) => to === null || known.has(to))).toBe(true);
    }
  });
});
