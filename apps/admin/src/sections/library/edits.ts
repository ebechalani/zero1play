// Names that are being typed in the table. They are saved by themselves, a moment after the last key.
import type { Lang, LocalizedText } from '@zero1/core';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Workspace } from '../../app/workspace.ts';
import { changeThings } from './save.ts';

type Names = Readonly<LocalizedText>;
interface EditsState {
  /** What is not on the server yet, by the id of the thing. An empty text takes the name away. */
  typed: ReadonlyMap<string, Names>;
  isSaving: boolean;
  /** Why the last attempt failed. */
  problem: unknown;
}
export interface Edits extends StoreApi<EditsState> {
  write(names: readonly { id: string; lang: Lang; text: string }[]): void;
  /** Saves now. Never rejects: `problem` says what went wrong. */
  save(): Promise<void>;
  /** Tells people that saving failed, wherever they are by then. What it returns takes the message away again. */
  warn(problem: unknown): () => void;
}

const PAUSE_MS = 900;

function withNames(name: LocalizedText, typed: Names): LocalizedText {
  const next = { ...name };
  for (const [lang, text] of Object.entries(typed) as [Lang, string][]) {
    if (text.trim()) next[lang] = text.trim();
    else delete next[lang];
  }
  return next;
}

export function createEdits(workspace: Workspace): Edits {
  const store = createStore<EditsState>(() => ({ typed: new Map(), isSaving: false, problem: null }));
  const { getState, setState } = store;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  let unwarn = () => {};

  const saveAll = async () => {
    while (getState().typed.size > 0) {
      const { typed } = getState();
      setState({ isSaving: true });
      try {
        await changeThings(workspace, [...typed.keys()], (thing) => ({ ...thing, data: { ...thing.data, name: withNames(thing.data.name, typed.get(thing.id)!) } }));
      } catch (problem) {
        setState({ isSaving: false, problem });
        unwarn();
        unwarn = edits.warn(problem);
        return;
      }
      // What was typed in the meantime stays for the next round.
      const left = [...getState().typed].filter(([id, names]) => typed.get(id) !== names);
      setState({ typed: new Map(left), isSaving: false, problem: null });
      unwarn();
    }
  };
  const save = () => {
    clearTimeout(timer);
    return (running ??= saveAll().finally(() => (running = null)));
  };

  const edits: Edits = {
    ...store,
    warn: () => () => {},
    write(names) {
      const typed = new Map(getState().typed);
      for (const { id, lang, text } of names) typed.set(id, { ...typed.get(id), [lang]: text });
      setState({ typed });
      clearTimeout(timer);
      timer = setTimeout(() => void save(), PAUSE_MS);
    },
    save,
  };
  return edits;
}

const perWorkspace = new WeakMap<Workspace, Edits>();
/** The same names wherever one asks: what could not be saved is still there on the next page. */
export function editsOf(workspace: Workspace): Edits {
  let edits = perWorkspace.get(workspace);
  if (!edits) {
    const made = (edits = createEdits(workspace));
    perWorkspace.set(workspace, made);
    window.addEventListener('beforeunload', (event) => {
      if (made.getState().typed.size === 0) return;
      void made.save();
      event.preventDefault();
    });
  }
  return edits;
}
