/// <reference types="vite/client" />
declare const __APP_VERSION__: string;
interface ImportMetaEnv {
  readonly VITE_CONTENT_URL?: string;
  readonly VITE_CONTENT_KEYS?: string;
  /** Set by vite.packaged.config.ts for the apps that people install from a file or a store. */
  readonly VITE_PACKAGED?: boolean;
}
