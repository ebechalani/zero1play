import { storyLangs, type Lang, type Mission, type MissionScene } from '@zero1/core';

/** The language to tell a story in: the wanted one when the story has it, otherwise its own first language. */
export function storyLang(story: Mission, wanted: Lang): Lang {
  const langs = storyLangs(story);
  return langs.includes(wanted) ? wanted : (langs[0] ?? wanted);
}

/**
 * The first scene from here on that can be shown. Games that are not on this device are
 * skipped. Null when nothing follows: then the story is over.
 */
export function sceneFrom(story: Mission, id: string | null, hasGame: (activityId: string) => boolean): MissionScene | null {
  const skipped = new Set<string>();
  for (let at = id; at !== null && !skipped.has(at); ) {
    const scene = story.scenes.find((one) => one.id === at);
    if (!scene) return null;
    if (scene.type !== 'activity' || hasGame(scene.activityId)) return scene;
    skipped.add(at);
    at = scene.next;
  }
  return null;
}
