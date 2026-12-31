// The Windows, macOS and Linux app. Loaded only inside Tauri.
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { open, save } from '@tauri-apps/plugin-dialog';
import { BaseDirectory, mkdir, readDir, readFile, remove, rename, stat, writeFile } from '@tauri-apps/plugin-fs';
import { relaunch } from '@tauri-apps/plugin-process';
import Database from '@tauri-apps/plugin-sql';
import { check } from '@tauri-apps/plugin-updater';
import { createSqliteStorage, type FileDriver, type SqlDriver } from '@zero1/core';
import { online } from './browser-parts.ts';
import { createSignal } from './signal.ts';
import type { AppUpdate, OpenedFile, Platform, PlatformOptions } from './types.ts';

const FOLDER = 'files';
/** Ends the name of a file that is still being written. */
const DRAFT = '.part';
const baseDir = BaseDirectory.AppData;

const files: FileDriver = {
  async write(name, bytes) {
    // Written next to its final place first, so a power cut never leaves half a file
    // under a name that promises complete content.
    const draft = `${FOLDER}/${name}${DRAFT}`;
    await writeFile(draft, bytes, { baseDir });
    await rename(draft, `${FOLDER}/${name}`, { oldPathBaseDir: baseDir, newPathBaseDir: baseDir });
  },
  read: (name) => readFile(`${FOLDER}/${name}`, { baseDir }),
  remove: (name) => remove(`${FOLDER}/${name}`, { baseDir }),
  async list() {
    const entries = (await readDir(FOLDER, { baseDir })).filter((entry) => entry.isFile);
    const complete = entries.filter((entry) => !entry.name.endsWith(DRAFT));
    return Promise.all(complete.map(async ({ name }) => ({ name, bytes: (await stat(`${FOLDER}/${name}`, { baseDir })).size })));
  },
};

/** Deletes what a power cut has left of files that were being written. Nobody would ever ask for them again. */
async function removeDrafts(): Promise<void> {
  const drafts = (await readDir(FOLDER, { baseDir })).filter(({ name }) => name.endsWith(DRAFT));
  await Promise.all(drafts.map(({ name }) => files.remove(name)));
}

async function openSql(): Promise<SqlDriver> {
  const database = await Database.load('sqlite:zero1play.db');
  return {
    async execute(sql, params = []) {
      await database.execute(sql, params);
    },
    select: (sql, params = []) => database.select(sql, params),
  };
}

export function createDesktopPlatform(options: PlatformOptions = {}): Platform {
  const appUpdate = createSignal<AppUpdate | null>(null);
  const fullscreen = createSignal(false);
  const always = createSignal(true);
  const window = getCurrentWindow();
  const refresh = () => void window.isFullscreen().then(fullscreen.set);
  refresh();
  void window.onResized(refresh);

  return {
    kind: 'desktop',
    installed: true,
    async openStorage() {
      await mkdir(FOLDER, { baseDir, recursive: true });
      await removeDrafts().catch((error: unknown) => console.warn('Unfinished files could not be deleted.', error));
      return { storage: await createSqliteStorage({ db: await openSql(), files }), durable: true };
    },
    async saveFile({ name, bytes }) {
      const extension = name.split('.').pop() ?? '';
      const path = await save({ defaultPath: name, filters: extension ? [{ name: extension, extensions: [extension] }] : [] });
      if (!path) return 'cancelled';
      await writeFile(path, bytes);
      return 'saved';
    },
    async pickFiles({ extensions, multiple = false }) {
      const chosen = await open({ multiple, directory: false, filters: [{ name: extensions.map((extension) => `.${extension}`).join(' '), extensions }] });
      const paths = chosen === null ? [] : Array.isArray(chosen) ? chosen : [chosen];
      return Promise.all(paths.map(async (path) => ({ name: path.split(/[\\/]/).pop() ?? path, bytes: await readFile(path) })));
    },
    onFilesOpened(listener) {
      let active = true;
      const deliver = async () => {
        const opened: OpenedFile[] = [];
        while (active) {
          // The name, a zero byte, and the content. Nothing at all when no file is waiting.
          const answer = new Uint8Array(await invoke<ArrayBuffer>('take_opened_file'));
          if (answer.length === 0) break;
          const end = answer.indexOf(0);
          opened.push({ name: new TextDecoder().decode(answer.subarray(0, end)), bytes: answer.slice(end + 1) });
        }
        if (active && opened.length > 0) listener(opened);
      };
      const report = (error: unknown) => console.error('A file could not be opened.', error);
      const listening = listen('zero1://files-opened', () => void deliver().catch(report));
      void deliver().catch(report);
      return () => {
        active = false;
        void listening.then((stop) => stop());
      };
    },
    fullscreen: {
      ...fullscreen,
      supported: true,
      async set(on) {
        await window.setFullscreen(on);
        fullscreen.set(on);
      },
    },
    online,
    offlineReady: always,
    appInstall: createSignal(null),
    appUpdate: {
      ...appUpdate,
      supported: Boolean(options.appUpdates),
      async check() {
        const update = await check();
        appUpdate.set(
          update && {
            version: update.version,
            async install(onProgress) {
              let total = 0;
              let done = 0;
              await update.downloadAndInstall((event) => {
                if (event.event === 'Started') total = event.data.contentLength ?? 0;
                if (event.event === 'Progress') done += event.data.chunkLength;
                onProgress?.(total > 0 ? Math.min(1, done / total) : null);
              });
              await relaunch();
            },
          },
        );
      },
    },
  };
}
