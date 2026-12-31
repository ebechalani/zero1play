import type { SpeechPlatform } from '@zero1/audio';
import type { ZeroStorage } from '@zero1/core';

/** A value that changes over time and can be read at any moment. */
export interface Signal<T> {
  now(): T;
  subscribe(listener: () => void): () => void;
}

export interface OpenedFile {
  name: string;
  bytes: Uint8Array<ArrayBuffer>;
}

export interface FileToSave extends OpenedFile {
  mime: string;
}

/**
 * How a file left the app. Browsers only tell us that a download was started, so
 * that is all we claim.
 */
export type SaveOutcome = 'saved' | 'downloading' | 'shared' | 'cancelled';

/** A newer version of the program itself. Content updates are something else. */
export interface AppUpdate {
  version: string | null;
  /** Finishes the update and restarts. `onProgress` gets 0 to 1, or null while the size is unknown. */
  install(onProgress?: (share: number | null) => void): Promise<void>;
}

export interface OpenedStorage {
  storage: ZeroStorage;
  /** False when everything is forgotten as soon as the app closes. */
  durable: boolean;
  /** Whether another window of the app uses the same storage right now. Missing where there is only one. */
  isShared?(): Promise<boolean>;
}

/** What only the build of the app can know. */
export interface PlatformOptions {
  /** The address of the service worker. Only a website needs one. */
  serviceWorker?: string;
  /** Whether the desktop app was built with an address where it finds newer versions of itself. */
  appUpdates?: boolean;
}

/** Everything that differs between a browser, a desktop app and a tablet app. */
export interface Platform {
  readonly kind: 'web' | 'desktop' | 'mobile';
  /** Installed apps ask before they change content; a website simply shows the newest. */
  readonly installed: boolean;
  openStorage(): Promise<OpenedStorage>;
  saveFile(file: FileToSave): Promise<SaveOutcome>;
  /** Lets somebody choose files. An empty list means they changed their mind. */
  pickFiles(options: { extensions: string[]; multiple?: boolean }): Promise<OpenedFile[]>;
  /** Files opened from outside: a double click, a share sheet. Delivers waiting files immediately. */
  onFilesOpened(listener: (files: OpenedFile[]) => void): () => void;
  readonly fullscreen: Signal<boolean> & { readonly supported: boolean; set(on: boolean): Promise<void> };
  readonly online: Signal<boolean>;
  /** True when the app would start without a network. */
  readonly offlineReady: Signal<boolean>;
  /** A newer version of the app itself. Not supported where nobody could tell the app about one. */
  readonly appUpdate: Signal<AppUpdate | null> & { readonly supported: boolean; check(): Promise<void> };
  /** Asks the browser to install the website as an app, and says whether it was. Null where that is not on offer. */
  readonly appInstall: Signal<(() => Promise<boolean>) | null>;
  /** What reads aloud where the web view cannot do it by itself. */
  readonly speech?: SpeechPlatform;
}
