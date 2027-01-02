import { createContext, useContext } from 'react';
import { pickText, type Activity, type Lang, type Mission, type MissionScene, type StoryIssue, type StoryMap } from '@zero1/core';
import { typeset, useLocale } from '@zero1/i18n';
import type { PickRequest } from '../library/ResourcePicker.tsx';
import { S } from './strings.ts';

/** Where the keyboard should be after the next change. */
export type Focus = 'card' | 'words' | null;

/** Everything the parts of the story editor share. */
export interface Telling {
  story: Mission;
  /** `kind` joins changes of the same thing into one step back, such as the letters of a line. */
  change(next: (story: Mission) => Mission, kind?: string): void;
  /** The language whose texts are written and shown. */
  lang: Lang;
  setLang(lang: Lang): void;
  map: StoryMap;
  issues: readonly StoryIssue[];
  /** The scene that is open. Null is the title page. */
  selected: string | null;
  select(id: string | null, focus?: Focus): void;
  /** Which line of the open scene is on stage. */
  line: number;
  setLine(index: number): void;
  /** Tells once who should get the keyboard, for a scene that has just been opened. */
  takeFocus(what: Exclude<Focus, null>): boolean;
  /** A game of the story, if it is here. */
  activityOf(id: string): Activity | undefined;
  /** Opens the library. Null when nothing was chosen. */
  pick(request: PickRequest): Promise<string[] | null>;
  /** Opens the list of games. Null when nothing was chosen. */
  pickGames(single?: boolean): Promise<string[] | null>;
  /** Plays the story from a scene on. */
  tryFrom(id: string): void;
}

export const StoryContext = createContext<Telling | null>(null);

export function useStory(): Telling {
  const telling = useContext(StoryContext);
  if (!telling) throw new Error('This part of the studio belongs inside a StoryEditor.');
  return telling;
}

/** The beginning of a longer text, without cutting a word in two. */
export function beginning(text: string, most = 48): string {
  if (text.length <= most) return text;
  const cut = text.slice(0, most);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), most / 2)).replace(/[\s.,;:!?،؛؟…]+$/u, '')}…`;
}

/** How a scene begins: its own first words, or the title of its game. Empty when nothing is written yet. */
export function useSceneWords(): (scene: MissionScene, most?: number) => string {
  const { lang, activityOf } = useStory();
  const { t } = useLocale();
  return (scene, most) => {
    const written = scene.type === 'activity' ? activityOf(scene.activityId)?.title : scene.type === 'ending' ? scene.text : scene.lines[0].text;
    return beginning(t(typeset(pickText(written, lang).trim(), lang)), most);
  };
}

/** What a scene is called: its first words, or what it is. */
export function useSceneName(): (scene: MissionScene | undefined, most?: number) => string {
  const wordsOf = useSceneWords();
  const { t } = useLocale();
  return (scene, most) => (scene ? wordsOf(scene, most) || t({ dialogue: S.talk, activity: S.gone, ending: S.end }[scene.type]) : t(S.about));
}
