// The Android and iPad app. Loaded only inside Capacitor.
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { fromBase64Url, openBestStorage } from '@zero1/core';
import { androidSpeech } from './android-speech.ts';
import { browserFullscreen, online, pickWithInput } from './browser-parts.ts';
import { createSignal } from './signal.ts';
import type { AppUpdate, OpenedFile, Platform } from './types.ts';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let start = 0; start < bytes.length; start += 0x8000) binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  return btoa(binary);
}

/** The name at the end of an address like `content://.../primary%3ADownload%2FFarm.zero1`. */
function nameIn(url: string): string {
  const last = url.split('/').pop() ?? '';
  try {
    return decodeURIComponent(last).split(/[/:]/).pop() || last;
  } catch {
    // A name with a percent sign that nobody has encoded.
    return last;
  }
}

async function readUrl(url: string): Promise<OpenedFile> {
  const { data } = await Filesystem.readFile({ path: url });
  // Reads the usual alphabet of Base64 as well.
  const bytes = typeof data === 'string' ? fromBase64Url(data) : new Uint8Array(await data.arrayBuffer());
  return { name: nameIn(url), bytes };
}

/** The last file that the system handed over. It names it again whenever the page is loaded anew, and that must not add the file twice. */
const LAST_OPENED = 'zero1-last-opened';

/**
 * Files on their way to another app. That app may still read one after the share sheet has closed,
 * so a copy stays until the next one, or until this app starts again.
 */
const OUTBOX = 'outbox';

async function emptyOutbox(): Promise<void> {
  try {
    // Looks first: a tablet writes an error into its log when it is asked to delete a folder that is not there.
    const { files } = await Filesystem.readdir({ path: '', directory: Directory.Cache });
    if (files.some(({ name }) => name === OUTBOX)) await Filesystem.rmdir({ path: OUTBOX, directory: Directory.Cache, recursive: true });
  } catch (error) {
    // Old copies are no reason to hold back a new file.
    console.warn('The copies for other apps could not be deleted.', error);
  }
}

export function createMobilePlatform(): Platform {
  void emptyOutbox();
  // A new version of the program comes from an app store, or as a file.
  const appUpdate = createSignal<AppUpdate | null>(null);
  return {
    kind: 'mobile',
    installed: true,
    openStorage: openBestStorage,
    async saveFile({ name, bytes }) {
      await emptyOutbox();
      const { uri } = await Filesystem.writeFile({ path: `${OUTBOX}/${name}`, data: toBase64(bytes), directory: Directory.Cache, recursive: true });
      try {
        await Share.share({ title: name, files: [uri] });
        return 'shared';
      } catch (error) {
        // Closing the share sheet is reported as an error with this wording.
        if (error instanceof Error && /cancel/i.test(error.message)) return 'cancelled';
        throw error;
      }
    },
    pickFiles: pickWithInput,
    onFilesOpened(listener) {
      const report = (error: unknown) => console.error('A file could not be opened.', error);
      const deliver = (url: string) => {
        if (!/^(file|content):/.test(url)) return;
        sessionStorage.setItem(LAST_OPENED, url);
        readUrl(url).then((file) => listener([file]), report);
      };
      const listening = App.addListener('appUrlOpen', ({ url }) => deliver(url));
      App.getLaunchUrl().then((launch) => {
        if (launch && launch.url !== sessionStorage.getItem(LAST_OPENED)) deliver(launch.url);
      }, report);
      return () => void listening.then((handle) => handle.remove());
    },
    fullscreen: browserFullscreen,
    online,
    offlineReady: createSignal(true),
    appInstall: createSignal(null),
    appUpdate: { ...appUpdate, supported: false, check: async () => undefined },
    // An iPad reads aloud like every browser.
    speech: Capacitor.getPlatform() === 'android' ? androidSpeech() : undefined,
  };
}
