// Names that are being typed in the table. They are saved by themselves, a moment after the last key.
import type { Lang, LocalizedText } from '@zero1/core';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Workspace } from '../../app/workspace.ts';
import { isLost } from '../../parts/two-writers.ts';
import { changeThings } from './save.ts';

type Names = Readonly<LocalizedText>;
export interface Name {
  id: string;
  lang: Lang;
  text: string;
}
interface EditsState {
  /** What is not on the server yet, by the id of the thing. An empty text takes the name away. */
  typed: ReadonlyMap<string, Names>;
  isSaving: boolean;
  /** Why the last attempt failed. */
  problem: unknown;
}
export interface Edits extends StoreApi<EditsState> {
  write(names: readonly Name[]): void;
  /** Saves now. Never rejects: `problem` says what went wrong. */
  save(): Promise<void>;
  /** Tells people that saving failed, wherever they are by then. What it returns takes the message away again. */
  warn(problem: unknown): () => void;
  /** Tells people which names of somebody else they have just written over without knowing it. */
  tellLost(names: readonly Name[]): void;
}

const PAUSE_MS = 900;

const partsOf = (names: Names) => (Object.entries(names) as [Lang, string][]).map(([lang, text]) => [lang, text.trim()] as const);

function withNames(name: LocalizedText, typed: Names, seen: Names): LocalizedText {
  const next = { ...name };
  for (const [lang, text] of partsOf(typed)) {
    // Somebody who thought better of it has written nothing.
    if (text === seen[lang]) continue;
    if (text) next[lang] = text;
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
  /** What each name was when somebody began to type it, by the id of the thing. */
  const seen = new Map<string, Names>();
  const seenOf = (id: string) => seen.get(id) ?? {};

  const saveAll = async () => {
    while (getState().typed.size > 0) {
      const { typed } = getState();
      setState({ isSaving: true });
      let lost: Name[];
      try {
        const { before } = await changeThings(workspace, [...typed.keys()], (thing) => ({ ...thing, data: { ...thing.data, name: withNames(thing.data.name, typed.get(thing.id)!, seenOf(thing.id)) } }));
        lost = before.flatMap(({ id, data }) =>
          partsOf(typed.get(id)!).flatMap(([lang, text]) => {
            const theirs = data.name[lang] ?? '';
            return isLost(theirs, seenOf(id)[lang] ?? '', text) ? [{ id, lang, text: theirs }] : [];
          }),
        );
      } catch (problem) {
        setState({ isSaving: false, problem });
        unwarn();
        unwarn = edits.warn(problem);
        return;
      }
      // What was typed in the meantime stays for the next round.
      const left = [...getState().typed].filter(([id, names]) => typed.get(id) !== names);
      // Whoever goes on typing does so on top of what they have just saved.
      for (const [id, names] of typed) seen.set(id, { ...seenOf(id), ...Object.fromEntries(partsOf(names)) });
      setState({ typed: new Map(left), isSaving: false, problem: null });
      unwarn();
      if (lost.length > 0) edits.tellLost(lost);
    }
    seen.clear();
  };
  const save = () => {
    clearTimeout(timer);
    return (running ??= saveAll().finally(() => (running = null)));
  };

  const edits: Edits = {
    ...store,
    warn: () => () => {},
    tellLost: () => {},
    write(names) {
      const typed = new Map(getState().typed);
      for (const { id, lang, text } of names) {
        if (typed.get(id)?.[lang] === undefined) seen.set(id, { ...seenOf(id), [lang]: workspace.item('resource', id)?.data.name[lang] ?? '' });
        typed.set(id, { ...typed.get(id), [lang]: text });
      }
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
