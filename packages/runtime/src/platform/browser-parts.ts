// Pieces that every platform shares, because all of them run in a web view.
import type { OpenedFile, Platform, Signal } from './types.ts';

export const online: Signal<boolean> = {
  now: () => navigator.onLine,
  subscribe(listener) {
    addEventListener('online', listener);
    addEventListener('offline', listener);
    return () => {
      removeEventListener('online', listener);
      removeEventListener('offline', listener);
    };
  },
};

export const browserFullscreen: Platform['fullscreen'] = {
  supported: typeof document !== 'undefined' && document.fullscreenEnabled === true,
  now: () => document.fullscreenElement !== null,
  async set(on) {
    if (on === (document.fullscreenElement !== null)) return;
    if (on) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    else await document.exitFullscreen();
  },
  subscribe(listener) {
    document.addEventListener('fullscreenchange', listener);
    return () => document.removeEventListener('fullscreenchange', listener);
  },
};

export async function readFile(file: File): Promise<OpenedFile> {
  return { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
}

/** The browser's own file dialog. */
export function pickWithInput({ extensions, multiple = false }: { extensions: string[]; multiple?: boolean }): Promise<OpenedFile[]> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = multiple;
    // iOS greys out files whose extension it does not know, so there we check afterwards.
    const isApple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!isApple) input.accept = extensions.map((extension) => `.${extension}`).join(',');
    input.style.display = 'none';
    input.dataset.testid = 'file-input';
    const finish = () => input.remove();
    input.addEventListener('cancel', () => {
      finish();
      resolve([]);
    });
    input.addEventListener('change', () => {
      finish();
      Promise.all([...(input.files ?? [])].map(readFile)).then(resolve, reject);
    });
    document.body.append(input);
    input.click();
  });
}
