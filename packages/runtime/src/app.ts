import {
  CORE_PACK_ID,
  createContentClient,
  createContentManager,
  createMemoryStorage,
  type ContentManager,
  type EngineLogic,
  type InstalledPack,
  type LostDocument,
  type PackFileResult,
  type PackSummary,
  type TrustedKeys,
  type ZeroStorage,
} from '@zero1/core';
import { createAudioEngine, type AudioEngine } from '@zero1/audio';
import { createHeldFiles } from './held-files.ts';
import { createAppLibrary, type AppLibrary } from './library.ts';
import { createNotes, hasOtherFacts, type NotesStore } from './notes.ts';
import { createPictures, type PicturesStore } from './pictures.ts';
import { createPinGuard, type PinGuard } from './pin.ts';
import type { OpenedStorage, Platform } from './platform/index.ts';
import { createProfiles, type ProfilesStore } from './profiles.ts';
import { createProgress, type ProgressStore } from './progress.ts';
import { withGate, withRepair } from './safe-storage.ts';
import { applyToDocument, createSettings, type Settings, type SettingsStore } from './settings.ts';
import { loadStarter } from './starter.ts';
import { readForeignFile } from './worker/index.ts';
import { createWorkshop, type ImportOutcome, type WorkshopStore } from './workshop.ts';

/** How often a running app looks for new content. */
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
/** How often files are deleted that nothing uses any more, such as recordings of activities that are gone. */
const CLEAN_EVERY_MS = 7 * 24 * 60 * 60 * 1000;
const CLEANED_KEY = 'cleaned-at';

export interface AppOptions {
  platform: Platform;
  appVersion: string;
  engines: Readonly<Record<string, EngineLogic>>;
  /** Where content is published. Empty in an app that only uses what it was shipped with. */
  contentUrl: string;
  trustedKeys: TrustedKeys;
  /** Folder with the collection that ships inside the app, and sometimes with packs. */
  starterUrl?: string;
  /** Shows an unpublished channel in a separate, temporary space. Used by the admin portal. */
  preview?: string | null;
  /** Plays sounds and voices. Left out, the app makes its own. */
  audio?: AudioEngine;
}

/** What was inside a file that somebody opened. */
export type OpenedContent = ({ kind: 'activities' } & ImportOutcome) | { kind: 'pack'; pack: PackSummary; result: PackFileResult };

export interface Zero1App {
  platform: Platform;
  version: string;
  preview: boolean;
  /** False when the browser does not let us keep anything, for example in a private window. */
  durable: boolean;
  /** How new packs get here: from the library on the internet or from files, from files alone, or only with a new version of the app. */
  newPacks: 'library' | 'files' | 'new-version';
  /** Documents this device could no longer read. They were removed so that the app could start. */
  lost: LostDocument[];
  storage: ZeroStorage;
  engines: Readonly<Record<string, EngineLogic>>;
  audio: AudioEngine;
  library: AppLibrary;
  content: ContentManager;
  settings: SettingsStore;
  profiles: ProfilesStore;
  progress: ProgressStore;
  /** What the active child has painted. */
  pictures: PicturesStore;
  workshop: WorkshopStore;
  notes: NotesStore;
  pin: PinGuard;
  /**
   * Adds the content of a .zero1 or .zero1pack file, whatever its name is. Rejects
   * with a Zero1FileError or a ContentError when it cannot be used.
   */
  openFile(bytes: Uint8Array): Promise<OpenedContent>;
  /** Looks for new content now, and installs it when the settings say so. */
  checkContent(): Promise<void>;
  /**
   * Call it once the first screen is there. Until then an update can still be rolled
   * back. Everything that can wait happens now: tidying up, and looking for new content
   * and for a new version of the app.
   */
  started(): Promise<void>;
  /** Deletes everything this app stored on the device and starts it again. */
  eraseEverything(): Promise<void>;
}

export async function createApp(options: AppOptions): Promise<Zero1App> {
  const { platform, appVersion, engines, contentUrl, trustedKeys, starterUrl = './starter/', audio = createAudioEngine({ speech: platform.speech }) } = options;
  // An address that ends in "?preview=" names no channel, so it opens the normal app.
  const preview = options.preview || null;
  const opening: OpenedStorage | Promise<OpenedStorage> = preview ? { storage: createMemoryStorage(), durable: true } : platform.openStorage();
  const [opened, starter] = await Promise.all([opening, loadStarter(starterUrl)]);
  const lost: LostDocument[] = [];
  const gated = withGate(opened.storage);
  const storage = withRepair(gated, (documents) => lost.push(...documents));

  const settings = await createSettings(storage, { contentUpdates: platform.installed ? 'ask' : 'automatic' }, gated);
  applyToDocument(settings.getState());
  settings.subscribe((state) => applyToDocument(state));

  const tuneAudio = ({ muted, effects, music, voice, voiceRate }: Settings) => audio.update({ muted, effects, music, voice, voiceRate });
  tuneAudio(settings.getState());
  settings.subscribe(tuneAudio);

  const held = createHeldFiles();
  const library = createAppLibrary(storage, starter?.files ?? null);
  const content = createContentManager({
    // It knows how to make a lost pack again, so nothing is repaired behind its back.
    storage: gated,
    client: contentUrl ? createContentClient({ baseUrl: contentUrl }) : null,
    trustedKeys,
    appVersion,
    engineVersions: Object.fromEntries(Object.values(engines).map((engine) => [engine.id, engine.version])),
    starter: starter && {
      release: starter.release,
      summary: starter.summary,
      manifest: starter.manifest,
      packs: starter.packs,
      hasFile: starter.files.has,
      readFile: starter.files.read,
    },
    protectedFiles: held.all,
    isShared: opened.isShared,
    ...(preview ? { channel: preview } : {}),
  });
  await content.load();
  const notes = await createNotes(storage);

  let shown: InstalledPack[] | null = null;
  const showContent = () => {
    const { installed } = content.getState();
    if (installed === shown) return;
    shown = installed;
    library.setContent(installed, notes.getState().notes);
  };
  showContent();
  content.subscribe(showContent);
  notes.subscribe((state, before) => {
    if (hasOtherFacts(state.notes, before.notes)) library.setContent(content.getState().installed, state.notes);
  });

  /** Deletes those of these files that nobody needs any more. */
  const forget = async (hashes: string[]) => {
    await content.forget(hashes);
    await library.letGo(hashes);
  };
  const profiles = await createProfiles(storage, forget);
  const progress = createProgress(storage, profiles, library);
  const workshop = await createWorkshop({ storage, library, content, held, engines, appVersion, lang: () => settings.getState().lang });
  await progress.reload();
  const pictures = await createPictures({ storage, profiles, held, forget });

  /** A browser can have the app open in several windows. Whoever comes back to this one finds what was done in another. */
  const catchUp = () => {
    if (document.hidden) return;
    Promise.all([settings.refresh(), profiles.inTurn(async () => {}), workshop.refresh(), notes.refresh()]).catch((error: unknown) => {
      console.error('It could not be read what another window has changed.', error);
    });
  };
  document.addEventListener('visibilitychange', catchUp);
  addEventListener('focus', catchUp);

  const checkContent = async () => {
    await content.check();
    const { offer, job } = content.getState();
    if (!offer || job?.status === 'downloading') return;
    const policy = preview ? 'automatic' : settings.getState().contentUpdates;
    const wanted = [
      ...(policy === 'automatic' ? offer.updates : []),
      // Without the core collection there is nothing to play, so nobody has to be asked.
      ...offer.available.filter(({ summary }) => summary.id === CORE_PACK_ID),
    ].filter(({ compatible }) => compatible);
    if (wanted.length > 0) await content.install(wanted.map(({ summary }) => summary.id));
  };

  /** Goes on with a download that was interrupted. One that somebody has paused waits for them. */
  const continueDownload = async (isFirstLook: boolean) => {
    const { job, error } = content.getState();
    if (job?.status !== 'paused' || (!isFirstLook && error?.code !== 'offline')) return;
    // What went wrong is part of the state and shown where the download is.
    await content.resume().catch(() => {});
  };
  /** Looks for new content and for a new version of the app itself, unless somebody wants the app to leave the internet alone. */
  const look = async (isFirstLook = false) => {
    if (!platform.online.now() || settings.getState().contentUpdates === 'off') return;
    const report = (error: unknown) => console.warn('Looking for something new failed.', error);
    await Promise.all([
      platform.appUpdate.supported && platform.appUpdate.check().catch(report),
      contentUrl && continueDownload(isFirstLook).then(checkContent).catch(report),
    ]);
  };

  const cleanUp = async () => {
    const cleanedAt = Number(await storage.kv.get(CLEANED_KEY)) || 0;
    // In both directions, because the clock of a device can be wrong and corrected.
    if (Math.abs(Date.now() - cleanedAt) < CLEAN_EVERY_MS) return;
    const { isShared } = await content.cleanUp();
    // With another window open nothing was done, so the next start tries again.
    if (!isShared) await storage.kv.set(CLEANED_KEY, Date.now());
  };
  const forgetHistory = async () => {
    const { keepHistoryDays } = settings.getState();
    if (keepHistoryDays) await progress.forgetOlderThan(keepHistoryDays);
  };
  /** Never fails, and no part depends on another. On a full device the first one makes the room that the others need. */
  const tidyUp = async () => {
    for (const work of [cleanUp, forgetHistory, workshop.mend]) {
      await work().catch((error: unknown) => console.error('Tidying up did not work. It is tried again at the next start.', error));
    }
  };

  let start: Promise<void> | null = null;
  return {
    platform,
    version: appVersion,
    preview: preview !== null,
    durable: opened.durable,
    // Without a key, no pack from a file can be checked.
    newPacks: contentUrl ? 'library' : Object.keys(trustedKeys).length > 0 ? 'files' : 'new-version',
    lost,
    storage,
    engines,
    audio,
    library,
    content,
    settings,
    profiles,
    progress,
    pictures,
    workshop,
    notes,
    pin: createPinGuard(storage),
    async openFile(bytes) {
      const file = await readForeignFile(bytes, { trustedKeys, engines });
      if (file.format === 'zero1.activity') return { kind: 'activities', ...(await workshop.addFromFile(file)) };
      return { kind: 'pack', pack: file.summary, result: await content.installFromFile(file) };
    },
    checkContent,
    started: () =>
      (start ??= (async () => {
        await content.confirmHealthy();
        await tidyUp();
        void look(true);
        setInterval(look, CHECK_EVERY_MS);
        platform.online.subscribe(() => void look());
      })()),
    async eraseEverything() {
      await storage.erase();
      location.reload();
    },
  };
}
