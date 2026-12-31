// Texts that are being typed. They are saved by themselves, a moment after the last key, and every one can be taken back.
import { LANGS, type Lang, type LocalizedText, type SaveInput } from '@zero1/core';
import type { Phrase } from '@zero1/i18n';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Workspace } from '../../app/workspace.ts';
import { isLost } from '../../parts/two-writers.ts';
import { groupBy } from '../library/find.ts';
import { canBeSaved, isSame, tidy } from './check.ts';
import { ownText } from './texts.ts';

/** What stands in the place of a text. Nothing stands for the one that comes with the app. */
export interface Wording {
  phrase: Phrase;
  lang: Lang;
  text: string;
}
interface Typed extends Wording {
  /** What stood there when somebody began to type. */
  seen: string;
}
interface EditsState {
  /** What is not on the server yet, by its cell. */
  typed: ReadonlyMap<string, Typed>;
  /** What was there before each change, the last one at the end. */
  steps: readonly Wording[];
  isSaving: boolean;
  /** Why the last attempt failed. */
  problem: unknown;
}
export interface Edits extends StoreApi<EditsState> {
  /** Everything that is written into a cell until `close` is one step, and longer when the text lacks something by then. */
  write(phrase: Phrase, lang: Lang, text: string): void;
  close(): void;
  /** Takes the last step back, and tells what is there again. */
  undo(): Wording | undefined;
  /** Saves now. Never rejects: `problem` says what went wrong. */
  save(): Promise<void>;
  /** Forgets what cannot be saved the way it is. */
  dropIncomplete(): void;
  /** What stands in the place of a text right now, saved or not. */
  ownOf(id: string): LocalizedText;
  /** Tells people that saving failed, wherever they are by then. What it returns takes the message away again. */
  warn(problem: unknown): () => void;
  /** Tells people which texts of somebody else they have just written over without knowing it. */
  tellLost(wordings: readonly Wording[]): void;
}

const PAUSE_MS = 900;
export const cellOf = (id: string, lang: Lang) => `${id}:${lang}`;
export const isIncomplete = ({ phrase, lang, text }: Wording) => !canBeSaved(phrase, lang, text);

/** One save for every text that becomes different. Written on top of the newest version, language by language. */
function inputsFor(workspace: Workspace, wordings: readonly Typed[]): SaveInput[] {
  // Somebody who thought better of it has written nothing.
  const written = wordings.filter(({ text, seen }) => text !== seen);
  return [...groupBy(written, ({ phrase }) => phrase.id)].flatMap(([id, parts]): SaveInput[] => {
    const item = workspace.item('translation', id);
    const before = ownText(item);
    const text = { ...before };
    for (const part of parts) {
      if (part.text) text[part.lang] = part.text;
      else delete text[part.lang];
    }
    if (parts.every(({ lang }) => text[lang] === before[lang])) return [];
    const isOwn = Object.keys(text).length > 0;
    return [{ kind: 'translation', id, data: { id, text: isOwn ? text : before }, status: isOwn ? 'published' : 'hidden', inCore: true, baseVersion: item?.version ?? null }];
  });
}

export function createEdits(workspace: Workspace): Edits {
  const store = createStore<EditsState>(() => ({ typed: new Map(), steps: [], isSaving: false, problem: null }));
  const { getState, setState } = store;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;
  let open: string | null = null;
  let unwarn = () => {};

  const saved = (id: string, lang: Lang) => ownText(workspace.item('translation', id))[lang] ?? '';
  const now = (id: string, lang: Lang) => getState().typed.get(cellOf(id, lang))?.text ?? saved(id, lang);
  const put = (wording: Wording) => {
    const { typed } = getState();
    const { id } = wording.phrase;
    const cell = cellOf(id, wording.lang);
    setState({ typed: new Map(typed).set(cell, { ...wording, seen: typed.get(cell)?.seen ?? saved(id, wording.lang) }) });
    clearTimeout(timer);
    timer = setTimeout(() => void edits.save(), PAUSE_MS);
  };
  const complete = () => [...getState().typed].filter(([, wording]) => !isIncomplete(wording));
  /** Somebody who typed something and thought better of it has nothing to take back. */
  const forgetIdleSteps = () => {
    const steps = [...getState().steps];
    for (let last = steps.at(-1); last && now(last.phrase.id, last.lang) === last.text; last = steps.at(-1)) steps.pop();
    setState({ steps });
  };

  /** What somebody else has written there since `wordings` were begun. */
  const lostBy = (wordings: readonly Typed[]): Typed[] =>
    wordings.flatMap(({ phrase, lang, text, seen }) => {
      const theirs = saved(phrase.id, lang);
      return isLost(theirs, seen, text) ? [{ phrase, lang, text: theirs, seen }] : [];
    });
  /** Going back leads to what really stood there, and not past it. */
  const stepsWith = (lost: readonly Typed[]): readonly Wording[] => {
    const steps = [...getState().steps];
    for (const { seen, ...theirs } of lost) {
      const last = steps.findLastIndex(({ phrase, lang, text }) => cellOf(phrase.id, lang) === cellOf(theirs.phrase.id, theirs.lang) && text === seen);
      if (last >= 0) steps[last] = theirs;
    }
    return steps;
  };

  const saveAll = async () => {
    for (let cells = complete(); cells.length > 0; cells = complete()) {
      setState({ isSaving: true });
      const wordings = cells.map(([, wording]) => wording);
      let lost: Typed[] = [];
      try {
        await workspace.change(() => {
          lost = lostBy(wordings);
          return inputsFor(workspace, wordings);
        });
      } catch (problem) {
        setState({ isSaving: false, problem });
        unwarn();
        unwarn = edits.warn(problem);
        return;
      }
      // What was typed in the meantime stays for the next round, on top of what is saved now.
      const typed = new Map(getState().typed);
      for (const [cell, wording] of cells) {
        const latest = typed.get(cell);
        if (latest === wording) typed.delete(cell);
        else if (latest) typed.set(cell, { ...latest, seen: wording.text });
      }
      setState({ typed, steps: stepsWith(lost), isSaving: false, problem: null });
      unwarn();
      if (lost.length > 0) edits.tellLost(lost);
    }
  };

  const edits: Edits = {
    ...store,
    warn: () => () => {},
    tellLost: () => {},
    write(phrase, lang, written) {
      const cell = cellOf(phrase.id, lang);
      const before = { phrase, lang, text: now(phrase.id, lang) };
      // Nobody wants to go back to something half finished.
      if (open !== cell && !isIncomplete(before)) setState({ steps: [...getState().steps, before] });
      open = cell;
      const text = tidy(written, phrase[lang]);
      put({ phrase, lang, text: isSame(text, phrase[lang], lang) ? '' : text });
    },
    close() {
      open = null;
      forgetIdleSteps();
    },
    undo() {
      edits.close();
      const steps = [...getState().steps];
      const last = steps.pop();
      if (!last) return undefined;
      setState({ steps });
      put(last);
      forgetIdleSteps();
      void edits.save();
      return last;
    },
    save() {
      clearTimeout(timer);
      return (running ??= saveAll().finally(() => (running = null)));
    },
    dropIncomplete() {
      setState({ typed: new Map(complete()) });
      forgetIdleSteps();
    },
    ownOf: (id) => Object.fromEntries(LANGS.map((lang) => [lang, now(id, lang)]).filter(([, text]) => text)),
  };
  return edits;
}

const perWorkspace = new WeakMap<Workspace, Edits>();
/** The same texts wherever one asks: what could not be saved is still there on the next page. */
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
