// The scenes that the plus on the map brings.
import { newDialogue, newEnding, newLine, scenesInOrder, type DialogueScene, type EndingScene, type Mission, type MissionScene, type StoryPlace } from '@zero1/core';

export const MOST_SCENES = 60;

/** Where the story has just been. A new scene happens there as well, until somebody chooses another place. */
function sceneBefore(story: Mission, { from }: StoryPlace): MissionScene | undefined {
  const scenes = scenesInOrder(story);
  return scenes.slice(0, scenes.findIndex(({ id }) => id === from) + 1).findLast((scene) => scene.type !== 'activity');
}

export const talkAt = (story: Mission, place: StoryPlace): DialogueScene => newDialogue(sceneBefore(story, place));
/** Somebody has a kind word for children who found a game hard. */
export const helpAt = (story: Mission, place: StoryPlace): DialogueScene => ({ ...talkAt(story, place), lines: [{ ...newLine(), expression: 'encouraging' }] });
export const endingAt = (story: Mission, place: StoryPlace): EndingScene => newEnding(sceneBefore(story, place));
