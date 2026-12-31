import { openBestStorage } from '@zero1/core';
import { browserFullscreen, online, pickWithInput, readFile } from './browser-parts.ts';
import { createSignal } from './signal.ts';
import type { AppUpdate, OpenedFile, Platform, PlatformOptions } from './types.ts';
import { joinWindows } from './windows.ts';

/** The part of the File Handling API that installed web apps receive files through. */
interface LaunchQueue {
  setConsumer(consumer: (params: { files: readonly { getFile(): Promise<File> }[] }) => void): void;
}

/** Chrome and Edge offer to install a website with this event. It is not part of the types of the browser. */
interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function createWebPlatform(options: PlatformOptions = {}): Platform {
  const appUpdate = createSignal<AppUpdate | null>(null);
  const offlineReady = createSignal(false);
  const appInstall = createSignal<(() => Promise<boolean>) | null>(null);
  let registration: ServiceWorkerRegistration | undefined;

  addEventListener('beforeinstallprompt', (event) => {
    // The banner of the browser would appear in front of a child. Grown-ups find the offer in their settings.
    event.preventDefault();
    const offer = event as InstallPrompt;
    appInstall.set(async () => {
      // An offer can be used once. The browser makes a new one when it was turned down.
      appInstall.set(null);
      await offer.prompt();
      return (await offer.userChoice).outcome === 'accepted';
    });
  });
  addEventListener('appinstalled', () => appInstall.set(null));

  if (options.serviceWorker && 'serviceWorker' in navigator) {
    // Whoever answers now is the version that started this page. A change means the
    // new version took over after somebody agreed to it, so load its files.
    let accepted = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (accepted) location.reload();
    });
    const offer = (worker: ServiceWorker) =>
      appUpdate.set({
        version: null,
        async install() {
          accepted = true;
          worker.postMessage({ type: 'SKIP_WAITING' });
        },
      });
    const watch = (worker: ServiceWorker | null) =>
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
        if (worker.state === 'activated') offlineReady.set(true);
      });
    navigator.serviceWorker.register(options.serviceWorker).then(
      (result) => {
        registration = result;
        if (result.active) offlineReady.set(true);
        if (result.waiting && navigator.serviceWorker.controller) offer(result.waiting);
        watch(result.installing);
        result.addEventListener('updatefound', () => watch(result.installing));
      },
      // Private windows and some school policies refuse service workers. The app
      // still works, it is just not available without a network.
      (error: unknown) => console.warn('Offline start is not available here.', error),
    );
  }

  return {
    kind: 'web',
    installed: matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: window-controls-overlay)').matches,
    async openStorage() {
      const isShared = await joinWindows();
      return { ...(await openBestStorage()), isShared };
    },
    async saveFile({ name, bytes, mime }) {
      const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return 'downloading';
    },
    pickFiles: pickWithInput,
    onFilesOpened(listener) {
      const queue = (globalThis as { launchQueue?: LaunchQueue }).launchQueue;
      let active = true;
      queue?.setConsumer(({ files }) => {
        if (!active || files.length === 0) return;
        Promise.all(files.map(async (handle): Promise<OpenedFile> => readFile(await handle.getFile()))).then(listener, (error: unknown) =>
          console.error('A file could not be opened.', error),
        );
      });
      return () => {
        active = false;
      };
    },
    fullscreen: browserFullscreen,
    online,
    offlineReady,
    appUpdate: {
      ...appUpdate,
      supported: Boolean(options.serviceWorker),
      async check() {
        await registration?.update();
      },
    },
    appInstall,
  };
}
