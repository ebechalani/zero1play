// The files on their way into the library. Each one goes by itself, so one bad file stops nobody.
import { newId, nowIso, prepareUpload, resourceFiles, zResource, type FileRef, type Lang, type LocalizedText, type Resource, type SaveInput } from '@zero1/core';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Workspace } from '../../../app/workspace.ts';
import { NO_CATEGORY, shelfOfKind, usualKind } from '../find.ts';
import { canTryAgain, explainFile, tryOut } from '../media.ts';
import { S } from '../strings.ts';
import { guessThing, nameFinder, type NameFinder } from './guess.ts';

export interface Upload {
  key: string;
  name: string;
  /** The folders it came in, such as "animals/farm". */
  folder: string;
  /**
   * `saved`: it is a draft now. `known`: the library has had this file already.
   * `loose`: a sound or an animation that is stored, but belongs to nothing yet.
   */
  state: 'coming' | 'saved' | 'known' | 'loose' | 'failed';
  /** Kept as long as it may be needed for another attempt. */
  source: File | null;
  file?: FileRef;
  /** What was taken out of a drawing, because it could run or load something. */
  removed: readonly string[];
  /** The thing it became, the one that has it, or the one that a loose file was given to. */
  thingId?: string;
  /** What somebody chose for a loose file, instead of the guess. */
  use?: Use;
  problem?: LocalizedText;
  /** The file itself is fine, so another attempt may work. */
  canRetry?: boolean;
}

/** What a sound can be for a thing: its name in a language, or a noise. Or it is a thing itself. */
export type Use = Lang | 'noise' | 'own' | 'animation';

interface Uploads extends StoreApi<{ list: readonly Upload[] }> {
  add(files: readonly { source: File; folder: string }[], lang: Lang): void;
  retry(): void;
  retry(key: string): void;
  /** Takes files out of the list. What is saved stays saved. */
  forget(keys: readonly string[]): void;
  change(key: string, change: Partial<Upload>): void;
}

const AT_ONCE = 4;
export const isComing = ({ state }: Upload) => state === 'coming';
/** Until somebody has said whose picture it is, nobody claims to own it. */
export const NO_RIGHTS: Resource['rights'] = { owner: '', license: '', embeddable: true };

function createUploads(workspace: Workspace): Uploads {
  const store = createStore<{ list: readonly Upload[] }>(() => ({ list: [] }));
  const { getState, setState } = store;
  const change = (key: string, part: Partial<Upload>) => setState(({ list }) => ({ list: list.map((upload) => (upload.key === key ? { ...upload, ...part } : upload)) }));
  const get = (key: string) => getState().list.find((upload) => upload.key === key);

  /** Files that are being saved right now, by their content. The same picture dropped twice becomes one thing. */
  const arriving = new Map<string, Promise<string | undefined>>();
  /** The keys of those that wait for their turn. */
  const queue: string[] = [];
  let language: Lang = 'en';
  let count = 0;
  let working = 0;

  /** Drafts that are ready while others are being saved go together, so that a hundred files do not mean a hundred new lists. */
  let ready: { input: SaveInput; resolve(): void; reject(error: unknown): void }[] = [];
  let isSaving = false;
  const save = (input: SaveInput) =>
    new Promise<void>((resolve, reject) => {
      ready.push({ input, resolve, reject });
      if (!isSaving) void saveReady();
    });
  async function saveReady() {
    isSaving = true;
    while (ready.length > 0) {
      const batch = ready;
      ready = [];
      try {
        await workspace.saveMany(batch.map(({ input }) => input));
        batch.forEach(({ resolve }) => resolve());
      } catch {
        // One that the server does not accept must not stop the others.
        for (const { input, resolve, reject } of batch) await workspace.saveMany([input]).then(resolve, reject);
      }
    }
    isSaving = false;
  }

  /** The names that the library knew when the files came. */
  let names: NameFinder | null = null;
  const ownerOf = (hash: string) => workspace.library.resources().find((resource) => resourceFiles(resource).some((file) => file.hash === hash))?.id;

  async function saveDraft(upload: Upload, file: FileRef): Promise<string> {
    const resources = workspace.library.resources();
    names ??= nameFinder(resources);
    const guess = guessThing(upload, language, names, workspace.library.catalog.categories, (category) => usualKind(resources, category));
    const id = newId('pic');
    const isFilm = file.mime.startsWith('video/');
    const now = nowIso();
    const data = zResource.parse({
      id, version: 1, name: guess.name, category: guess.category ?? shelfOfKind(resources, guess.kind) ?? NO_CATEGORY, subcategory: guess.subcategory,
      kind: isFilm ? 'video' : guess.kind,
      ...(isFilm ? { video: file } : { image: file }),
      rights: NO_RIGHTS, createdAt: now, updatedAt: now,
    });
    await save({ kind: 'resource', id, data, status: 'draft', inCore: true, baseVersion: null });
    return id;
  }

  async function bring(upload: Upload): Promise<Partial<Upload>> {
    if (upload.source!.size === 0) return { state: 'failed', problem: S.fileEmpty, source: null };
    const prepared = await prepareUpload(new Uint8Array(await upload.source!.arrayBuffer()), upload.name);
    const { removed } = prepared;
    const { hash, mime } = prepared.file;
    const before = arriving.get(hash);
    const twin = ownerOf(hash) ?? (before && (await before));
    if (twin) return { state: 'known', thingId: twin, file: prepared.file, source: null };

    let done: (id: string | undefined) => void = () => {};
    arriving.set(hash, new Promise((resolve) => (done = resolve)));
    let thingId: string | undefined;
    try {
      const measured = await tryOut(prepared.bytes, prepared.file);
      const file: FileRef = { ...(await workspace.upload(prepared.bytes, upload.name)).file, ...(measured.durationMs && { durationMs: measured.durationMs }) };
      if (mime.startsWith('audio/') || mime === 'application/json') return { state: 'loose', file, removed, source: null };
      thingId = await saveDraft(upload, file);
      return { state: 'saved', file, removed, thingId, source: null };
    } finally {
      done(thingId);
      arriving.delete(hash);
    }
  }

  const next = () => {
    while (working < AT_ONCE && queue.length > 0) {
      const upload = get(queue.shift()!);
      if (!upload) continue;
      working++;
      void bring(upload)
        .catch((error: unknown): Partial<Upload> => {
          console.warn(`"${upload.name}" could not be added.`, error);
          return { state: 'failed', problem: explainFile(error, upload.name), canRetry: canTryAgain(error) };
        })
        .then((result) => {
          change(upload.key, result);
          working--;
          next();
        });
    }
  };

  return {
    ...store,
    change,
    add(files, lang) {
      language = lang;
      names = null;
      const natural = new Intl.Collator(undefined, { numeric: true });
      const list = files
        .map(({ source, folder }): Upload => ({ key: `file-${++count}`, name: source.name, folder, state: 'coming', source, removed: [] }))
        .sort((a, b) => natural.compare(`${a.folder}/${a.name}`, `${b.folder}/${b.name}`));
      setState({ list: [...getState().list, ...list] });
      queue.push(...list.map(({ key }) => key));
      next();
    },
    retry(key?: string) {
      const again = getState().list.filter((upload) => upload.canRetry && (key === undefined || upload.key === key)).map((upload) => upload.key);
      setState({ list: getState().list.map((upload) => (again.includes(upload.key) ? { ...upload, state: 'coming', problem: undefined, canRetry: false } : upload)) });
      queue.push(...again);
      next();
    },
    forget: (keys) => setState({ list: getState().list.filter((upload) => !keys.includes(upload.key)) }),
  };
}

const perWorkspace = new WeakMap<Workspace, Uploads>();
/** The same list wherever one asks. Files go on arriving while somebody works on another page. */
export function uploadsOf(workspace: Workspace): Uploads {
  let uploads = perWorkspace.get(workspace);
  if (!uploads) {
    const made = (uploads = createUploads(workspace));
    perWorkspace.set(workspace, made);
    window.addEventListener('beforeunload', (event) => {
      if (made.getState().list.some((upload) => isComing(upload) || upload.state === 'loose')) event.preventDefault();
    });
  }
  return uploads;
}
