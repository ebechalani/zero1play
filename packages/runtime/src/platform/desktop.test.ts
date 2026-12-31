// @vitest-environment happy-dom
import { createSilentEngine } from '@zero1/audio';
import { bytesOf, picture } from '@zero1/core/content/test-kit.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.ts';
import { game } from '../test-kit.ts';
import { detectPlatform } from './index.ts';
import type { OpenedFile } from './types.ts';

/** What the native side has: a folder of files, a database, dialogs, a window and an updater. */
const native = vi.hoisted(() => ({
  files: new Map<string, Uint8Array>(),
  folders: new Set<string>(),
  database: null as unknown,
  chosen: null as string | string[] | null,
  opened: [] as { name: string; bytes: number[] }[],
  events: new Map<string, () => void>(),
  resized: () => {},
  isFullscreen: false,
  update: null as null | { version: string; downloadAndInstall(report: (event: object) => void): Promise<void> },
  relaunched: 0,
}));
vi.mock('@tauri-apps/plugin-fs', () => {
  const at = (path: string, options?: { baseDir?: number }) => (options?.baseDir === 14 ? `data/${path}` : path);
  const read = (path: string) => {
    const bytes = native.files.get(path);
    if (!bytes) throw new Error(`No such file: ${path}`);
    return bytes;
  };
  return {
    BaseDirectory: { AppData: 14 },
    mkdir: async (path: string, options: { baseDir: number }) => void native.folders.add(at(path, options)),
    async readDir(path: string, options: { baseDir: number }) {
      const folder = at(path, options);
      if (!native.folders.has(folder)) throw new Error(`No such folder: ${folder}`);
      const names = [...native.files.keys()].filter((name) => name.startsWith(`${folder}/`)).map((name) => name.slice(folder.length + 1));
      return names.map((name) => ({ name, isFile: true }));
    },
    readFile: async (path: string, options?: { baseDir: number }) => new Uint8Array(read(at(path, options))),
    writeFile: async (path: string, bytes: Uint8Array, options?: { baseDir: number }) => void native.files.set(at(path, options), new Uint8Array(bytes)),
    remove: async (path: string, options: { baseDir: number }) => {
      if (!native.files.delete(at(path, options))) throw new Error(`No such file: ${path}`);
    },
    async rename(from: string, to: string, options: { oldPathBaseDir: number; newPathBaseDir: number }) {
      const old = at(from, { baseDir: options.oldPathBaseDir });
      native.files.set(at(to, { baseDir: options.newPathBaseDir }), read(old));
      native.files.delete(old);
    },
    stat: async (path: string, options: { baseDir: number }) => ({ size: read(at(path, options)).length }),
  };
});
vi.mock('@tauri-apps/plugin-sql', () => ({
  default: {
    async load() {
      const database = (native.database ??= new DatabaseSync(':memory:')) as DatabaseSync;
      return {
        execute: async (sql: string, params: string[]) => void database.prepare(sql).run(...params),
        select: async (sql: string, params: string[]) => database.prepare(sql).all(...params),
      };
    },
  },
}));
vi.mock('@tauri-apps/plugin-dialog', () => ({ open: async () => native.chosen, save: async () => native.chosen }));
vi.mock('@tauri-apps/plugin-process', () => ({ relaunch: async () => void (native.relaunched += 1) }));
vi.mock('@tauri-apps/plugin-updater', () => ({ check: async () => native.update }));
// Answers like `take_opened_file` in lib.rs: name, zero byte, content, or nothing.
vi.mock('@tauri-apps/api/core', () => ({
  invoke: async () => {
    const file = native.opened.shift();
    return file ? Uint8Array.from([...new TextEncoder().encode(file.name), 0, ...file.bytes]).buffer : new ArrayBuffer(0);
  },
}));
vi.mock('@tauri-apps/api/event', () => ({
  async listen(name: string, listener: () => void) {
    native.events.set(name, listener);
    return () => native.events.delete(name);
  },
}));
vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: () => ({
    isFullscreen: async () => native.isFullscreen,
    setFullscreen: async (on: boolean) => void (native.isFullscreen = on),
    onResized: async (listener: () => void) => void (native.resized = listener),
  }),
}));

vi.stubGlobal('__TAURI_INTERNALS__', {});
const text = (value: string) => new Uint8Array(new TextEncoder().encode(value));
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
beforeEach(() => {
  native.files.clear();
  native.folders.clear();
  native.database = null;
});

async function start() {
  vi.stubGlobal('fetch', async () => new Response('Not found', { status: 404 }));
  const platform = await detectPlatform();
  return createApp({ platform, appVersion: '1.0.0', engines: ENGINES, contentUrl: '', trustedKeys: {}, audio: createSilentEngine() });
}

describe('the desktop app', () => {
  it('keeps work in a folder and a database, and clears away what a power cut has left', async () => {
    const app = await start();
    expect([app.platform.kind, app.platform.installed, app.durable]).toEqual(['desktop', true, true]);
    const cow = await picture('cow');
    const thumbnail = await app.workshop.storeFile(bytesOf(cow), cow.mime);
    const saved = await app.workshop.save(game('mine', [], { thumbnail }));
    expect([...native.files.keys()]).toEqual([`data/files/${cow.hash}.webp`]);

    const halfWritten = `data/files/${(await picture('pig')).hash}.webp.part`;
    native.files.set(halfWritten, new Uint8Array(3));
    const again = await start();
    expect([...native.files.keys()]).toEqual([`data/files/${cow.hash}.webp`]);
    expect(again.workshop.activity('mine')).toEqual(saved);
    expect((await again.library.fileBytes(thumbnail))!.bytes).toEqual(bytesOf(cow));
  });

  it('writes files where somebody wants them, and says when nobody does', async () => {
    const platform = await detectPlatform();
    native.chosen = 'E:/USB/Farm.zero1';
    expect(await platform.saveFile({ name: 'Farm.zero1', bytes: text('farm'), mime: 'application/zip' })).toBe('saved');
    expect(native.files.get('E:/USB/Farm.zero1')).toEqual(text('farm'));
    native.chosen = null;
    expect(await platform.saveFile({ name: 'Farm.zero1', bytes: text('farm'), mime: 'application/zip' })).toBe('cancelled');
    expect(await platform.pickFiles({ extensions: ['zero1'] })).toEqual([]);
    native.files.set('C:\\Users\\a\\Sea.zero1', text('sea'));
    native.chosen = ['E:/USB/Farm.zero1', 'C:\\Users\\a\\Sea.zero1'];
    expect(await platform.pickFiles({ extensions: ['zero1'], multiple: true })).toEqual([{ name: 'Farm.zero1', bytes: text('farm') }, { name: 'Sea.zero1', bytes: text('sea') }]);
  });

  it('receives files that are opened by a double click, before and after it has started', async () => {
    const platform = await detectPlatform();
    native.opened = [{ name: 'Farm.zero1', bytes: [1, 0, 3] }];
    const received: OpenedFile[][] = [];
    const stop = platform.onFilesOpened((files) => received.push(files));
    await settle();
    expect(received).toEqual([[{ name: 'Farm.zero1', bytes: new Uint8Array([1, 0, 3]) }]]);
    native.opened = [{ name: 'Mer été.zero1', bytes: [4] }, { name: 'بحر.zero1pack', bytes: [5] }];
    native.events.get('zero1://files-opened')!();
    await settle();
    expect(received[1]).toEqual([
      { name: 'Mer été.zero1', bytes: new Uint8Array([4]) },
      { name: 'بحر.zero1pack', bytes: new Uint8Array([5]) },
    ]);
    stop();
    await settle();
    expect(native.events.size).toBe(0);
  });

  it('follows the size of its window', async () => {
    const { fullscreen } = await detectPlatform();
    await settle();
    expect([fullscreen.supported, fullscreen.now()]).toEqual([true, false]);
    await fullscreen.set(true);
    expect([native.isFullscreen, fullscreen.now()]).toEqual([true, true]);
    // Somebody pressed Escape or used the button of the window.
    native.isFullscreen = false;
    native.resized();
    await settle();
    expect(fullscreen.now()).toBe(false);
  });

  it('finds, loads and starts a newer version', async () => {
    expect((await detectPlatform()).appUpdate.supported).toBe(false);
    const { appUpdate } = await detectPlatform({ appUpdates: true });
    expect(appUpdate.supported).toBe(true);
    await appUpdate.check();
    expect(appUpdate.now()).toBeNull();
    native.update = {
      version: '2.0.0',
      async downloadAndInstall(report) {
        report({ event: 'Started', data: { contentLength: 200 } });
        report({ event: 'Progress', data: { chunkLength: 50 } });
        report({ event: 'Progress', data: { chunkLength: 150 } });
        report({ event: 'Finished' });
      },
    };
    await appUpdate.check();
    expect(appUpdate.now()!.version).toBe('2.0.0');
    const shares: (number | null)[] = [];
    await appUpdate.now()!.install((share) => shares.push(share));
    expect(shares).toEqual([0, 0.25, 1, 1]);
    expect(native.relaunched).toBe(1);
  });
});
