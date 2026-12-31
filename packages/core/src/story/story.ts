// What a story is made of, and every change that an editor makes to it.
import { filesIn } from '../file/file-refs.ts';
import { LANGS, type Lang, type LocalizedText } from '../lang.ts';
import type { Library } from '../library.ts';
import { copyTitle } from '../magic/titles.ts';
import type { FileRef, Mission, MissionScene } from '../schema/index.ts';
import { newId, nowIso } from '../util/id.ts';

export type DialogueScene = Extract<MissionScene, { type: 'dialogue' }>;
export type GameScene = Extract<MissionScene, { type: 'activity' }>;
export type EndingScene = Extract<MissionScene, { type: 'ending' }>;
export type DialogueLine = DialogueScene['lines'][number];

/** `hard` is the way for children who found a game hard. */
export type StoryWay = 'next' | 'hard';
/** Where a way begins. Without a scene it is the beginning of the story. */
export interface StoryPlace {
  from: string | null;
  way: StoryWay;
}

/** The ways that leave a scene. One that leads nowhere yet has no target. */
export function waysOf(scene: MissionScene): { way: StoryWay; to: string | null }[] {
  if (scene.type === 'ending') return [];
  const next = { way: 'next' as const, to: scene.next };
  return scene.type === 'activity' && scene.nextIfHard ? [next, { way: 'hard', to: scene.nextIfHard }] : [next];
}

/** After this many times on the way for "hard", a story goes on all the same. Nobody gets stuck in a loop. */
export const HARD_WAYS = 2;

/** What follows a game. `before` says how often the same game was already found hard in this story. */
export function sceneAfterGame(scene: GameScene, wasHard: boolean, before: number): string | null {
  return wasHard && scene.nextIfHard && before < HARD_WAYS ? scene.nextIfHard : scene.next;
}

const sceneOf = (story: Mission, id: string | null) => story.scenes.find((scene) => scene.id === id);

export function targetOf(story: Mission, { from, way }: StoryPlace): string | null {
  if (from === null) return story.startId;
  const scene = sceneOf(story, from);
  if (!scene || scene.type === 'ending') return null;
  // Whoever has no way of their own goes the usual one.
  return way === 'hard' && scene.type === 'activity' ? (scene.nextIfHard ?? scene.next) : scene.next;
}

/** Changes one scene and leaves everything else as it is. When the scene is gone or stays the same, so does the story. */
export const changeScene = (story: Mission, id: string, change: (scene: MissionScene) => MissionScene): Mission => {
  const scenes = story.scenes.map((scene) => (scene.id === id ? change(scene) : scene));
  return scenes.every((scene, i) => scene === story.scenes[i]) ? story : { ...story, scenes };
};

const withWay = (scene: MissionScene, way: StoryWay, to: string | null): MissionScene => {
  if (scene.type === 'ending') return scene;
  if (way === 'next' || scene.type !== 'activity') return { ...scene, next: to };
  return { ...scene, nextIfHard: to };
};

/** Makes a way lead to another scene, or nowhere. */
export function leadTo(story: Mission, { from, way }: StoryPlace, to: string | null): Mission {
  if (from === null) return to === null ? story : { ...story, startId: to };
  return changeScene(story, from, (scene) => withWay(scene, way, to));
}

/** Puts scenes one after the other into a way. What it led to before follows the last of them, unless that one ends the story. */
export function insertScenes(story: Mission, at: StoryPlace, scenes: readonly MissionScene[]): Mission {
  if (scenes.length === 0) return story;
  const after = targetOf(story, at);
  const chained = scenes.map((scene, index) => withWay(scene, 'next', scenes[index + 1]?.id ?? after));
  const whole = { ...story, scenes: [...story.scenes, ...chained] };
  return inOrder(leadTo(whole, at, chained[0].id));
}

/** Takes a scene out. Whatever led to it leads to what came after it. The last scene stays. */
export function removeScene(story: Mission, id: string): Mission {
  const scene = sceneOf(story, id);
  if (!scene || story.scenes.length === 1) return story;
  const rest = story.scenes.filter((other) => other !== scene);
  const after = scene.type === 'ending' || scene.next === id ? null : scene.next;
  const joined = rest.map((other) => {
    if (other.type === 'ending') return other;
    const next = other.next === id ? after : other.next;
    if (other.type !== 'activity') return { ...other, next };
    const hard = other.nextIfHard === id ? after : other.nextIfHard;
    // A way that does the same as the usual one is no longer a way of its own.
    return { ...other, next, nextIfHard: hard === next ? null : hard };
  });
  return inOrder({ ...story, scenes: joined, startId: story.startId === id ? (after ?? rest[0].id) : story.startId });
}

/** Moves a scene to another place, together with what it says or plays, but without the ways that branch off. */
export function moveScene(story: Mission, id: string, to: StoryPlace): Mission {
  const scene = sceneOf(story, id);
  // Its own ways, and the way that leads to it already.
  if (!scene || scene.type === 'ending' || to.from === id || targetOf(story, to) === id) return story;
  const without = removeScene(story, id);
  if (without === story) return story;
  return insertScenes(without, to, [scene]);
}

/** Whether a scene can go a step towards the beginning or the end: the place it would get, or null. */
export function placeBeside(story: Mission, id: string, step: -1 | 1): StoryPlace | null {
  const scene = sceneOf(story, id);
  if (!scene || scene.type === 'ending') return null;
  if (step === 1) {
    const next = sceneOf(story, scene.next);
    return next && next.type !== 'ending' && next.id !== id ? { from: next.id, way: 'next' } : null;
  }
  if (story.startId === id) return null;
  const before = story.scenes.find((other) => other.id !== id && waysOf(other).some(({ to }) => to === id));
  if (!before) return null;
  if (waysOf(before).find(({ to }) => to === id)!.way === 'hard') return null;
  if (story.startId === before.id) return { from: null, way: 'next' };
  const earlier = story.scenes.find((other) => other.id !== id && waysOf(other).some(({ to }) => to === before.id));
  return earlier ? { from: earlier.id, way: waysOf(earlier).find(({ to }) => to === before.id)!.way } : null;
}

/** Scenes in the order in which children meet them, the usual way first. Those that nobody reaches come last. */
export function scenesInOrder(story: Mission): MissionScene[] {
  const found = new Map<string, MissionScene>();
  const visit = (id: string | null) => {
    for (let scene = sceneOf(story, id); scene && !found.has(scene.id); ) {
      found.set(scene.id, scene);
      scene = scene.type === 'ending' ? undefined : sceneOf(story, scene.next);
    }
  };
  visit(story.startId);
  // A map goes on giving what is added while one walks through it.
  for (const scene of found.values()) for (const { to } of waysOf(scene)) visit(to);
  return [...found.values(), ...story.scenes.filter((scene) => !found.has(scene.id))];
}
const inOrder = (story: Mission): Mission => ({ ...story, scenes: scenesInOrder(story) });

const EMPTY: LocalizedText = {};

/** What comes after these lines: whoever spoke before the last one answers. Zero begins, and One is there to answer. */
export function newLine(lines: readonly DialogueLine[] = []): DialogueLine {
  const last = lines.at(-1);
  const other = lines.findLast(({ speaker }) => speaker !== last?.speaker)?.speaker;
  return { speaker: other ?? (last?.speaker === 'zero' ? 'one' : 'zero'), text: EMPTY, expression: last ? 'happy' : 'explaining', voice: {} };
}

/** New scenes happen where the last one did. */
export function newDialogue(near?: MissionScene): DialogueScene {
  const here = near && 'backgroundId' in near ? near : undefined;
  return { id: newId('scene'), type: 'dialogue', backgroundId: here?.backgroundId ?? null, propId: null, lines: [newLine()], next: null };
}
export function newEnding(near?: MissionScene): EndingScene {
  const here = near && 'backgroundId' in near ? near : undefined;
  return { id: newId('scene'), type: 'ending', backgroundId: here?.backgroundId ?? null, propId: null, text: EMPTY, voice: {}, rewardId: null };
}
export const newGame = (activityId: string): GameScene => ({ id: newId('scene'), type: 'activity', activityId, next: null, nextIfHard: null });

/** A beginning and an end. Everything in between is up to the teacher. */
export function newStory(details: Partial<Mission> & Pick<Mission, 'createdAt'>): Mission {
  const first = newDialogue();
  const last = newEnding();
  return {
    schema: 1,
    id: newId('story'),
    version: 1,
    title: EMPTY,
    description: EMPTY,
    worldId: null,
    ageRange: [4, 9],
    cover: null,
    startId: first.id,
    scenes: [{ ...first, next: last.id }, last],
    snapshots: [],
    origin: 'teacher',
    status: 'draft',
    updatedAt: details.createdAt,
    ...details,
  };
}

/** A teacher's own copy, free to change. It keeps its pictures and leads to the same games. */
export const duplicateStory = (story: Mission, now = nowIso()): Mission => ({
  ...structuredClone(story),
  id: newId('story'),
  version: 1,
  title: copyTitle(story.title),
  origin: 'teacher',
  status: 'draft',
  createdAt: now,
  updatedAt: now,
});

/** The games of a story, each one once, in order. */
export const storyActivityIds = (story: Mission): string[] => [...new Set(scenesInOrder(story).flatMap((scene) => (scene.type === 'activity' ? [scene.activityId] : [])))];

/** Sceneries, things and characters that a story shows. The games bring their own pictures. */
export function storyResourceIds(story: Mission): string[] {
  const ids = story.scenes.flatMap((scene) => [
    ...('backgroundId' in scene ? [scene.backgroundId, scene.propId] : []),
    ...(scene.type === 'dialogue' ? scene.lines.map(({ speaker }) => speaker) : []),
  ]);
  return [...new Set(ids)].filter((id) => id !== null);
}

/** Keeps a copy of every picture inside the story, so that later changes to the library cannot break it. Like `freezeActivity`. */
export function freezeStory(story: Mission, library: Pick<Library, 'resource'>): Mission {
  const frozen = new Map(story.snapshots.map((resource) => [resource.id, resource]));
  return { ...story, snapshots: structuredClone(storyResourceIds(story).flatMap((id) => library.resource(id) ?? frozen.get(id) ?? [])) };
}

/** Every file that a frozen story points at. */
export const storyFiles = (story: Mission): FileRef[] => filesIn(story);

const textsOf = (scene: MissionScene): LocalizedText[] => (scene.type === 'dialogue' ? scene.lines.map(({ text }) => text) : scene.type === 'ending' ? [scene.text] : []);
const isWritten = (text: LocalizedText, lang: Lang) => Boolean(text[lang]?.trim());

/** The languages that a story is told in: all in which something was written. */
export const storyLangs = (story: Mission): Lang[] => LANGS.filter((lang) => [story.title, ...story.scenes.flatMap(textsOf)].some((text) => isWritten(text, lang)));

export interface StoryIssue {
  /**
   * Errors keep children from reaching the end:
   * - `silent`: nothing is said.
   * - `open`: a way leads nowhere.
   * - `circle`: no way leads out of here to an end.
   *
   * Warnings are for the grown-up:
   * - `untitled`: the story has no name.
   * - `no-game`: a game is not here. Children go on without it.
   * - `unreached`: no way leads here.
   * - `untranslated`: said in other languages, but not in `lang`.
   */
  code: 'silent' | 'open' | 'circle' | 'untitled' | 'no-game' | 'unreached' | 'untranslated';
  level: 'error' | 'warning';
  /** Null when it is about the whole story. */
  sceneId: string | null;
  way?: StoryWay;
  lang?: Lang;
}

/** Everything that somebody should know before children get a story. */
export function checkStory(story: Mission, hasGame: (activityId: string) => boolean): StoryIssue[] {
  const issues: StoryIssue[] = [];
  const known = new Set(story.scenes.map(({ id }) => id));
  const scenes = scenesInOrder(story);
  const reached = reachedFrom(story, story.startId);
  const langs = storyLangs(story);
  if (!Object.values(story.title).some((text) => text?.trim())) issues.push({ code: 'untitled', level: 'warning', sceneId: null });

  const ways = new Map(scenes.map((scene) => [scene.id, waysOf(scene)]));
  const isOpen = ({ id }: MissionScene) => ways.get(id)!.some(({ to }) => !to || !known.has(to));
  for (const scene of scenes) {
    const sceneId = scene.id;
    const texts = textsOf(scene);
    if (!reached.has(sceneId)) {
      issues.push({ code: 'unreached', level: 'warning', sceneId });
      continue;
    }
    if (texts.some((text) => !langs.some((lang) => isWritten(text, lang)))) issues.push({ code: 'silent', level: 'error', sceneId });
    else for (const lang of langs) if (texts.some((text) => !isWritten(text, lang))) issues.push({ code: 'untranslated', level: 'warning', sceneId, lang });
    if (scene.type === 'activity' && !hasGame(scene.activityId)) issues.push({ code: 'no-game', level: 'warning', sceneId });
    for (const { way, to } of ways.get(sceneId)!) if (!to || !known.has(to)) issues.push({ code: 'open', level: 'error', sceneId, way });
    const ahead = [...reachedFrom(story, sceneId)].map((id) => sceneOf(story, id)!);
    if (!ahead.some((other) => other.type === 'ending' || isOpen(other))) issues.push({ code: 'circle', level: 'error', sceneId });
  }
  // One sentence about a circle is enough.
  const firstCircle = issues.find(({ code }) => code === 'circle');
  return issues.filter((issue) => issue.code !== 'circle' || issue === firstCircle);
}

/** A scene and everything that can come after it. */
function reachedFrom(story: Mission, id: string): Set<string> {
  const reached = new Set<string>();
  const visit = (scene: MissionScene | undefined) => {
    if (!scene || reached.has(scene.id)) return;
    reached.add(scene.id);
    for (const { to } of waysOf(scene)) visit(sceneOf(story, to));
  };
  visit(sceneOf(story, id));
  return reached;
}
