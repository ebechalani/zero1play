// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Filesystem } from '@capacitor/filesystem';
import { detectPlatform } from './index.ts';
import type { OpenedFile } from './types.ts';

/** What the tablet has: files that other apps share, a share sheet, and the address the app was started with. */
const native = vi.hoisted(() => ({
  files: new Map<string, string | Blob>(),
  written: [] as { path: string; data: string; directory: string; recursive: boolean }[],
  /** What lies in the folder for other apps. */
  outbox: [] as string[],
  /** Folders that were to be deleted and were not there. A tablet writes each of them into its log. */
  missed: [] as string[],
  share: (async () => {}) as (options: { title: string; files: string[] }) => Promise<void>,
  launchedWith: undefined as { url: string } | undefined,
  system: 'ios',
  open: (() => {}) as (event: { url: string }) => void,
}));
vi.mock('@capacitor/app', () => ({
  App: {
    async addListener(_: string, listener: typeof native.open) {
      native.open = listener;
      return { remove: async () => void (native.open = () => {}) };
    },
    getLaunchUrl: async () => native.launchedWith,
  },
}));
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Filesystem: {
    async readFile({ path }: { path: string }) {
      const data = native.files.get(path);
      if (data === undefined) throw new Error('File does not exist');
      return { data };
    },
    async writeFile(file: (typeof native.written)[number]) {
      native.written.push(file);
      native.outbox.push(file.path);
      return { uri: `file:///cache/${file.path}` };
    },
    async readdir() {
      return { files: [{ name: 'WebView' }, ...native.outbox.map((file) => ({ name: file.split('/')[0] }))] };
    },
    async rmdir({ path }: { path: string }) {
      if (native.outbox.length === 0) {
        native.missed.push(path);
        throw new Error('Folder does not exist');
      }
      native.outbox = native.outbox.filter((file) => !file.startsWith(`${path}/`));
    },
  },
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => native.system },
  registerPlugin: () => ({ addListener: async () => ({}), voices: async () => ({ voices: [] }) }),
}));
vi.mock('@capacitor/share', () => ({ Share: { share: (options: { title: string; files: string[] }) => native.share(options) } }));

vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
const FARM = 'content://downloads/document/primary%3ADownload%2FFarm.zero1';
const bytes = Uint8Array.from({ length: 70_000 }, (_, i) => i % 256);
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
beforeEach(() => {
  native.files = new Map([[FARM, Buffer.from(bytes).toString('base64')]]);
  native.launchedWith = undefined;
  sessionStorage.clear();
});

describe('the tablet app', () => {
  async function receive() {
    const platform = await detectPlatform();
    const received: OpenedFile[] = [];
    platform.onFilesOpened((files) => received.push(...files));
    await settle();
    return received;
  }

  it('hands files to the share sheet, and knows when somebody closes it', async () => {
    const platform = await detectPlatform();
    expect([platform.kind, platform.installed, platform.offlineReady.now()]).toEqual(['mobile', true, true]);
    const shared = vi.spyOn(native, 'share');
    const file = { name: 'Farm.zero1', bytes, mime: 'application/zip' };
    expect(await platform.saveFile(file)).toBe('shared');
    expect(native.written).toEqual([{ path: 'outbox/Farm.zero1', data: Buffer.from(bytes).toString('base64'), directory: 'CACHE', recursive: true }]);
    expect(shared).toHaveBeenCalledWith({ title: 'Farm.zero1', files: ['file:///cache/outbox/Farm.zero1'] });
    shared.mockRejectedValueOnce(new Error('Share canceled'));
    expect(await platform.saveFile(file)).toBe('cancelled');
    shared.mockRejectedValueOnce(new Error('Nothing here can share'));
    await expect(platform.saveFile(file)).rejects.toThrow('Nothing here');
  });

  it('keeps a copy for other apps no longer than until the next one, or until it starts again', async () => {
    const platform = await detectPlatform();
    await platform.saveFile({ name: 'Sun.png', bytes, mime: 'image/png' });
    await platform.saveFile({ name: 'Moon.png', bytes, mime: 'image/png' });
    expect(native.outbox).toEqual(['outbox/Moon.png']);
    await detectPlatform();
    await settle();
    expect(native.outbox).toEqual([]);
    // Nothing is there now, and nothing is asked for.
    await detectPlatform();
    await settle();
    expect(native.missed).toEqual([]);
  });

  it('hands a file over even if the old copies cannot be deleted', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const listing = vi.spyOn(Filesystem, 'readdir').mockRejectedValue(new Error('No access'));
    const platform = await detectPlatform();
    expect(await platform.saveFile({ name: 'Sun.png', bytes, mime: 'image/png' })).toBe('shared');
    expect(warned).toHaveBeenCalledTimes(2);
    listing.mockRestore();
    warned.mockRestore();
  });

  it('opens the file it was started with, but only once', async () => {
    native.launchedWith = { url: FARM };
    expect(await receive()).toEqual([{ name: 'Farm.zero1', bytes }]);
    // The page was loaded again, for example after everything was erased.
    const received = await receive();
    expect(received).toEqual([]);
    // Now somebody really opens it again.
    native.open({ url: FARM });
    await settle();
    expect(received).toHaveLength(1);
  });

  it('opens files that other apps share, whatever they are called', async () => {
    native.files.set('file:///inbox/100%.zero1', new Blob([bytes]));
    const received = await receive();
    native.open({ url: 'zero1play://hello' });
    native.open({ url: 'file:///inbox/100%.zero1' });
    await vi.waitFor(() => expect(received).toEqual([{ name: '100%.zero1', bytes }]));
  });

  it('lends its voices to the page on Android, because the web view has none there', async () => {
    expect((await detectPlatform()).speech).toBeUndefined();
    native.system = 'android';
    expect((await detectPlatform()).speech?.voices()).toEqual([]);
    native.system = 'ios';
  });

  it('survives a file that is gone', async () => {
    const complaint = vi.spyOn(console, 'error').mockImplementation(() => {});
    const received = await receive();
    native.open({ url: 'file:///inbox/gone.zero1' });
    await settle();
    expect(received).toEqual([]);
    expect(complaint).toHaveBeenCalledOnce();
  });
});
