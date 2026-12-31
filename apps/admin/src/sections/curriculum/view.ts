// What the tree looks like at the moment. What is open and what was searched for stays in memory,
// so that opening a game and coming back is like looking up from a book.
import { createContext, useContext, useEffect } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { wayTo, type Entry, type Found, type Game, type Item, type Tree } from './tree.ts';

/** Somebody writes about an entry, or adds something below it. Without an id it is a new curriculum. */
interface Form {
  kind: 'edit' | 'add';
  id: string | null;
}
/** What is asked in a dialog. */
interface Question {
  kind: 'games' | 'move' | 'paste';
  id: string;
  /** What was pasted already. */
  text?: string;
}
/** A control in a row. The add button of the page belongs to no row. */
export interface Control {
  id: string | null;
  name: 'title' | 'edit' | 'add' | 'more';
}
interface View {
  words: string;
  /** Entries that somebody has opened or closed. A search has its own, and starts afresh with every word. */
  turned: ReadonlySet<string>;
  turnedInSearch: ReadonlySet<string>;
  form: Form | null;
  question: Question | null;
  /** Saves what is written in the open form. Only there as long as something is not saved. */
  settle: (() => Promise<boolean>) | null;
  /** Where the focus goes as soon as the row is there. */
  wanted: Control | null;
  /** A branch is being deleted, one entry after the other. The tree stays as it was until all of it is gone. */
  isHeld: boolean;
}

const CALM = { form: null, question: null, settle: null, wanted: null, isHeld: false };
export const view = createStore<View>(() => ({ words: '', turned: new Set(), turnedInSearch: new Set(), ...CALM }));
export const useView = <T,>(select: (state: View) => T): T => useStore(view, select);
/** Whoever leaves the page has nothing open when they come back, except the tree itself. */
export const calmDown = () => view.setState(CALM);

export interface Shown {
  /** What the tree is made of. It can be a moment behind the workspace. */
  items: readonly Item[];
  tree: Tree;
  /** While somebody searches. */
  found: Found | null;
  /** The games that work on an entry or on something below it. */
  games: ReadonlyMap<string, readonly Game[]>;
}
const ShownContext = createContext<Shown | null>(null);
export const ShownProvider = ShownContext.Provider;
export function useShown(): Shown {
  const shown = useContext(ShownContext);
  if (!shown) throw new Error('useShown needs a ShownProvider above it.');
  return shown;
}

/* ---------- Open and closed ---------- */

/** The curricula are open, and in a search everything that leads to something. */
const isUsuallyOpen = (entry: Entry, found: Found | null) => (found ? found.way.has(entry.id) : !entry.parent);
const turnedIn = (state: View, found: Found | null) => (found ? state.turnedInSearch : state.turned);

export const useIsOpen = (entry: Entry) => {
  const { found } = useShown();
  return useView((state) => isUsuallyOpen(entry, found) !== turnedIn(state, found).has(entry.id));
};

export function turn(entries: readonly Entry[], isOpen: boolean, found: Found | null = null) {
  const turned = new Set(turnedIn(view.getState(), found));
  for (const entry of entries) {
    if (isUsuallyOpen(entry, found) === isOpen) turned.delete(entry.id);
    else turned.add(entry.id);
  }
  view.setState(found ? { turnedInSearch: turned } : { turned });
}

export const search = (words: string) => view.setState({ words, turnedInSearch: new Set() });

/** Leads to an entry, wherever it is. */
export function goTo(entry: Entry) {
  search('');
  turn(wayTo(entry), true);
  view.setState({ wanted: { id: entry.id, name: 'title' } });
}

/* ---------- One thing at a time ---------- */

/** Tells how the open form saves what is written in it. Null as long as there is nothing to save. */
export function useSettle(settle: View['settle']) {
  useEffect(() => view.setState({ settle }));
  // A form also goes when somebody else has deleted its entry. After that it must not hold up anything.
  useEffect(() => () => view.setState({ settle: null }), []);
}

/** Whoever goes on somewhere else has not lost what they were writing. False when it could not be saved. */
const settled = async () => (await view.getState().settle?.()) ?? true;

export async function openForm(kind: Form['kind'], entry: Entry | null) {
  if (!(await settled())) return;
  if (kind === 'add') {
    // Something new would not be seen among what was found.
    search('');
    if (entry) turn([...wayTo(entry), entry], true);
  }
  view.setState({ form: { kind, id: entry?.id ?? null }, wanted: null });
}
export function closeForm() {
  const { form } = view.getState();
  view.setState({ form: null, settle: null, wanted: form && { id: form.id, name: form.kind } });
}

export async function ask(question: Question) {
  if (await settled()) view.setState({ question, wanted: null });
}
export const closeQuestion = () => view.setState({ question: null });
