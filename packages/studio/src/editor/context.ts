import { createContext, useContext } from 'react';
import type { Activity, ConfigIssue, Difficulty, Lang, Library, SlotSpec } from '@zero1/core';
import type { PickRequest } from '../library/ResourcePicker.tsx';
import type { Gap } from './Gaps.tsx';
import type { Draft } from './draft.ts';

/** Everything the parts of the editor share. */
export interface Editing extends Draft {
  /** The library, and the pictures that only this activity still has. */
  library: Library;
  /** `kind` joins changes of the same thing into one step back, such as the letters of a title. */
  change(next: (activity: Activity) => Activity, kind?: string): void;
  /** Changes the content of the game. */
  setConfig(config: unknown, kind?: string): void;
  setPictures(slot: SlotSpec<any>, ids: readonly string[], kind?: string): void;
  /** The language whose texts are written and shown in the preview. */
  lang: Lang;
  setLang(lang: Lang): void;
  /** The level whose settings are shown and played in the preview. */
  level: Difficulty;
  setLevel(level: Difficulty): void;
  /** The slot that takes the pictures that are touched in the library. */
  slotId: string;
  setSlotId(slotId: string): void;
  issues: readonly ConfigIssue[];
  /** Opens the library. Null when nothing was chosen. */
  pick(request: PickRequest): Promise<string[] | null>;
  /** Asks for names and facts that pictures lack. */
  complete(gaps: Gap[]): void;
}

export const EditorContext = createContext<Editing | null>(null);

export function useEditor(): Editing {
  const editing = useContext(EditorContext);
  if (!editing) throw new Error('This part of the studio belongs inside an ActivityEditor.');
  return editing;
}
